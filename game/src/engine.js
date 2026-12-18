// Core stealth simulation: movement, patrol AI, vision cones with
// line-of-sight occlusion, detection meters, cameras and pebble lures.
import { LEVELS, TILE, COLS, ROWS } from "./levels.js";
import { sfx } from "./audio.js";

export const VIEW_W = COLS * TILE;
export const VIEW_H = ROWS * TILE;

const PLAYER_R = 13;
const GUARD_R = 14;
const WALK_SPEED = 168;
const SNEAK_SPEED = 92;
const GUARD_CHASE_SPEED = 148;
const VISION_RANGE = 205;
const VISION_FOV = 1.22; // radians, about 70 degrees
const CAMERA_RANGE = 185;
const CAMERA_FOV = 0.92;

const center = (tx, ty) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const turnToward = (angle, target, maxStep) => {
  const d = angleDiff(target, angle);
  return angle + Math.max(-maxStep, Math.min(maxStep, d));
};

export function createGame() {
  return {
    screen: "title", // title | playing | paused | levelComplete | gameOver | victory
    levelIndex: 0,
    score: 0,
    hearts: 3,
    totalTime: 0,
    totalGems: 0,
    timesSpotted: 0,
    level: null,
    banner: "",
    bannerTime: 0,
    shake: 0,
    flash: 0,
  };
}

export function loadLevel(game, index, keepScore = true) {
  const def = LEVELS[index];
  const solids = [];
  const plants = [];
  const gems = [];
  let start = center(1, 1);
  let exit = center(COLS - 2, ROWS - 2);
  def.map.forEach((row, ty) => {
    [...row].forEach((ch, tx) => {
      if (ch === "#" || ch === "C") {
        solids.push({ tx, ty, kind: ch === "#" ? "wall" : "case",
          x: tx * TILE, y: ty * TILE, w: TILE, h: TILE });
      } else if (ch === "T") plants.push({ tx, ty, ...center(tx, ty) });
      else if (ch === "*") gems.push({ ...center(tx, ty), taken: false, phase: (tx * 7 + ty * 13) % 6 });
      else if (ch === "P") start = center(tx, ty);
      else if (ch === "E") exit = center(tx, ty);
    });
  });
  game.levelIndex = index;
  if (!keepScore) { game.score = 0; game.hearts = 3; game.totalTime = 0; game.totalGems = 0; game.timesSpotted = 0; }
  game.level = {
    def, solids, plants, gems, exit,
    player: { ...start, startX: start.x, startY: start.y, angle: 0, sneaking: false,
      moving: false, stepTimer: 0, pebbles: 6, throwCooldown: 0, grace: 0 },
    guards: def.guards.map((g) => {
      const p = center(g.path[0][0], g.path[0][1]);
      return { ...p, angle: 0, path: g.path.map(([x, y]) => center(x, y)),
        waypoint: 1 % g.path.length, speed: g.speed, pauseTime: g.pause,
        wait: 0, detect: 0, state: "patrol", investigate: null, lastSeen: null,
        loseTimer: 0, stepPhase: Math.random() * 6 };
    }),
    cameras: def.cameras.map((c) => ({ ...center(c.x, c.y), base: c.base,
      sweep: c.sweep, speed: c.speed, angle: c.base, detect: 0, phase: Math.random() * 6 })),
    pebble: null,
    ripples: [],
    particles: [],
    floaters: [],
    time: 0,
    gemsGot: 0,
    spottedThisLevel: false,
    alarm: 0,
  };
  game.banner = `Level ${index + 1} — ${def.name}`;
  game.bannerTime = 2.6;
  game.screen = "playing";
}

function collides(level, x, y, r) {
  for (const s of level.solids) {
    const nx = Math.max(s.x, Math.min(x, s.x + s.w));
    const ny = Math.max(s.y, Math.min(y, s.y + s.h));
    if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return true;
  }
  return false;
}

function moveActor(level, actor, dx, dy, r) {
  if (!collides(level, actor.x + dx, actor.y, r)) actor.x += dx;
  if (!collides(level, actor.x, actor.y + dy, r)) actor.y += dy;
  actor.x = Math.max(r, Math.min(VIEW_W - r, actor.x));
  actor.y = Math.max(r, Math.min(VIEW_H - r, actor.y));
}

// Segment vs solid tiles, sampled finely enough for tile-sized blockers.
export function hasLineOfSight(level, a, b) {
  const steps = Math.ceil(dist(a, b) / 8);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    const ch = level.def.map[ty]?.[tx];
    if (ch === "#" || ch === "C") return false;
  }
  return true;
}

function inPlant(level, p) {
  return level.plants.some((pl) => dist(pl, p) < 26);
}

// How strongly a watcher sees the player right now: 0 = unseen.
function visibility(level, watcher, range, fov) {
  const p = level.player;
  const d = dist(watcher, p);
  const effectiveRange = range * (p.sneaking ? 0.78 : 1);
  if (d > effectiveRange) return 0;
  const toPlayer = Math.atan2(p.y - watcher.y, p.x - watcher.x);
  if (Math.abs(angleDiff(toPlayer, watcher.angle)) > fov / 2 && d > 34) return 0;
  if (!hasLineOfSight(level, watcher, p)) return 0;
  let v = 1.15 - d / effectiveRange; // closer fills the meter faster
  if (p.sneaking) v *= 0.45;
  if (!p.moving) v *= 0.8;
  if (inPlant(level, p)) v *= 0.4;
  return Math.max(0.12, v);
}

function burst(level, x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 90;
    level.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.55 + Math.random() * 0.4, age: 0, color, size: 2 + Math.random() * 3 });
  }
}

function floater(level, x, y, text, color = "#ffd76a") {
  level.floaters.push({ x, y, text, color, age: 0 });
}

export function throwPebble(game, target) {
  const level = game.level;
  const p = level.player;
  if (!level || level.pebble || p.pebbles <= 0 || p.throwCooldown > 0) return false;
  const d = dist(p, target);
  const maxThrow = 280;
  const t = d > maxThrow ? maxThrow / d : 1;
  const dest = { x: p.x + (target.x - p.x) * t, y: p.y + (target.y - p.y) * t };
  p.pebbles -= 1;
  p.throwCooldown = 0.5;
  p.angle = Math.atan2(dest.y - p.y, dest.x - p.x);
  level.pebble = { x: p.x, y: p.y, sx: p.x, sy: p.y, tx: dest.x, ty: dest.y, age: 0, flight: 0.45 };
  sfx.pebbleThrow();
  return true;
}

function landPebble(game) {
  const level = game.level;
  const spot = { x: level.pebble.tx, y: level.pebble.ty };
  level.pebble = null;
  level.ripples.push({ ...spot, age: 0 });
  sfx.pebbleLand();
  for (const g of level.guards) {
    if (g.state !== "chase" && dist(g, spot) < 230) {
      g.state = "investigate";
      g.investigate = { ...spot, lookTime: 2.2 };
      g.detect = Math.max(g.detect, 0.35);
    }
  }
}

function caughtPlayer(game) {
  const level = game.level;
  game.hearts -= 1;
  game.shake = 0.45;
  game.flash = 0.5;
  sfx.caught();
  burst(level, level.player.x, level.player.y, "#ff5a5a", 22);
  if (game.hearts <= 0) {
    game.screen = "gameOver";
    sfx.lose();
    return;
  }
  const p = level.player;
  p.x = p.startX; p.y = p.startY; p.grace = 2;
  for (const g of level.guards) { g.detect = 0; g.state = "patrol"; g.investigate = null; }
  for (const c of level.cameras) c.detect = 0;
  level.alarm = 0;
  game.banner = "Caught! Back to the shadows…";
  game.bannerTime = 2;
}

function completeLevel(game) {
  const level = game.level;
  const timeBonus = Math.max(0, 300 - Math.floor(level.time) * 2);
  const ghostBonus = level.spottedThisLevel ? 0 : 250;
  level.result = {
    gems: level.gemsGot, totalGems: level.gems.length,
    time: level.time, timeBonus, ghostBonus,
    gained: level.gemsGot * 100 + timeBonus + ghostBonus,
  };
  game.score += timeBonus + ghostBonus;
  game.totalTime += level.time;
  burst(level, level.exit.x, level.exit.y, "#7dffb0", 30);
  sfx.win();
  game.screen = game.levelIndex >= LEVELS.length - 1 ? "victory" : "levelComplete";
}

function updateGuard(game, g, dt) {
  const level = game.level;
  const p = level.player;
  const seen = p.grace > 0 ? 0 : visibility(level, g, VISION_RANGE, VISION_FOV);
  if (seen > 0) {
    const before = g.detect;
    g.detect = Math.min(1, g.detect + seen * dt * 0.85);
    g.lastSeen = { x: p.x, y: p.y };
    if (before < 0.35 && g.detect >= 0.35 && g.state === "patrol") sfx.suspicious();
    if (g.detect >= 1 && g.state !== "chase") {
      g.state = "chase";
      level.spottedThisLevel = true;
      game.timesSpotted += 1;
      game.banner = "SPOTTED!";
      game.bannerTime = 1.2;
      sfx.spotted();
    }
  } else {
    g.detect = Math.max(0, g.detect - dt * (g.state === "chase" ? 0.12 : 0.3));
  }

  let target = null;
  let speed = g.speed;
  if (g.state === "chase") {
    target = seen > 0 ? p : g.lastSeen;
    speed = GUARD_CHASE_SPEED;
    if (seen > 0) g.loseTimer = 0;
    else {
      g.loseTimer += dt;
      if (g.loseTimer > 2.6 || (target && dist(g, target) < 16)) {
        g.state = "investigate";
        g.investigate = { ...(g.lastSeen || g), lookTime: 2.4 };
        g.detect = 0.55;
      }
    }
  } else if (g.state === "investigate" && g.investigate) {
    target = g.investigate;
    speed = g.speed * 1.35;
    if (dist(g, target) < 14) {
      g.investigate.lookTime -= dt;
      g.angle += Math.sin(level.time * 2.4 + g.stepPhase) * dt * 1.6;
      if (g.investigate.lookTime <= 0) { g.state = "patrol"; g.investigate = null; }
      target = null;
    }
  } else if (g.detect > 0.35 && g.lastSeen) {
    // Suspicious: stop and stare toward the glimpse.
    g.angle = turnToward(g.angle, Math.atan2(g.lastSeen.y - g.y, g.lastSeen.x - g.x), dt * 3.2);
  } else {
    target = g.path[g.waypoint];
    if (g.wait > 0) {
      g.wait -= dt;
      g.angle += Math.sin(level.time * 0.9 + g.stepPhase) * dt * 0.55;
      target = null;
    } else if (dist(g, target) < 8) {
      g.waypoint = (g.waypoint + 1) % g.path.length;
      g.wait = g.pauseTime;
      target = null;
    }
  }

  if (target) {
    const want = Math.atan2(target.y - g.y, target.x - g.x);
    g.angle = turnToward(g.angle, want, dt * 3.4);
    const step = speed * dt;
    moveActor(level, g, Math.cos(want) * step, Math.sin(want) * step, GUARD_R);
    g.stepPhase += dt * (speed / 14);
  }

  if (p.grace <= 0 && dist(g, p) < GUARD_R + PLAYER_R + 2) caughtPlayer(game);
}

function updateCamera(game, cam, dt) {
  const level = game.level;
  cam.angle = cam.base + Math.sin(level.time * cam.speed + cam.phase) * cam.sweep;
  const seen = level.player.grace > 0 ? 0 : visibility(level, cam, CAMERA_RANGE, CAMERA_FOV);
  if (seen > 0) {
    cam.detect = Math.min(1, cam.detect + seen * dt * 0.6);
    if (cam.detect >= 1) {
      cam.detect = 0.55;
      level.spottedThisLevel = true;
      game.timesSpotted += 1;
      game.banner = "CAMERA ALARM!";
      game.bannerTime = 1.4;
      sfx.spotted();
      for (const g of level.guards) {
        g.state = "chase";
        g.detect = 1;
        g.lastSeen = { x: level.player.x, y: level.player.y };
      }
    }
  } else cam.detect = Math.max(0, cam.detect - dt * 0.35);
}

export function updateGame(game, input, dt) {
  if (game.bannerTime > 0) game.bannerTime -= dt;
  game.shake = Math.max(0, game.shake - dt);
  game.flash = Math.max(0, game.flash - dt);
  const level = game.level;
  if (!level) return;
  // Ambient animation keeps the title backdrop alive.
  for (const pt of level.particles) { pt.age += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.92; pt.vy *= 0.92; }
  level.particles = level.particles.filter((pt) => pt.age < pt.life);
  for (const f of level.floaters) f.age += dt;
  level.floaters = level.floaters.filter((f) => f.age < 1.3);
  for (const r of level.ripples) r.age += dt;
  level.ripples = level.ripples.filter((r) => r.age < 1.1);

  if (game.screen === "title") {
    level.time += dt;
    for (const g of level.guards) {
      const target = g.path[g.waypoint];
      if (g.wait > 0) { g.wait -= dt; g.angle += Math.sin(level.time + g.stepPhase) * dt * 0.5; }
      else if (dist(g, target) < 8) { g.waypoint = (g.waypoint + 1) % g.path.length; g.wait = g.pauseTime; }
      else {
        const want = Math.atan2(target.y - g.y, target.x - g.x);
        g.angle = turnToward(g.angle, want, dt * 3);
        moveActor(level, g, Math.cos(want) * g.speed * dt, Math.sin(want) * g.speed * dt, GUARD_R);
        g.stepPhase += dt * 4;
      }
    }
    for (const c of level.cameras) c.angle = c.base + Math.sin(level.time * c.speed + c.phase) * c.sweep;
    return;
  }
  if (game.screen !== "playing") return;

  level.time += dt;
  const p = level.player;
  p.grace = Math.max(0, p.grace - dt);
  p.throwCooldown = Math.max(0, p.throwCooldown - dt);
  p.sneaking = input.sneak;
  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my);
    const speed = p.sneaking ? SNEAK_SPEED : WALK_SPEED;
    moveActor(level, p, (mx / len) * speed * dt, (my / len) * speed * dt, PLAYER_R);
    p.angle = turnToward(p.angle, Math.atan2(my, mx), dt * 14);
    p.stepTimer -= dt;
    if (p.stepTimer <= 0) { sfx.step(p.sneaking); p.stepTimer = p.sneaking ? 0.42 : 0.27; }
  }

  if (level.pebble) {
    level.pebble.age += dt;
    const t = Math.min(1, level.pebble.age / level.pebble.flight);
    level.pebble.x = level.pebble.sx + (level.pebble.tx - level.pebble.sx) * t;
    level.pebble.y = level.pebble.sy + (level.pebble.ty - level.pebble.sy) * t;
    if (t >= 1) landPebble(game);
  }

  for (const g of level.guards) { updateGuard(game, g, dt); if (game.screen !== "playing") return; }
  for (const c of level.cameras) updateCamera(game, c, dt);
  level.alarm = Math.max(0, ...level.guards.map((g) => g.detect), ...level.cameras.map((c) => c.detect));

  for (const gem of level.gems) {
    if (!gem.taken && dist(gem, p) < 24) {
      gem.taken = true;
      level.gemsGot += 1;
      game.totalGems += 1;
      game.score += 100;
      burst(level, gem.x, gem.y, "#6ee7ff", 16);
      floater(level, gem.x, gem.y - 18, "+100");
      sfx.gem();
      if (level.gemsGot === level.def.quota) {
        game.banner = "Exit unlocked!";
        game.bannerTime = 1.8;
        sfx.unlock();
      }
    }
  }

  if (level.gemsGot >= level.def.quota && dist(level.exit, p) < 26) completeLevel(game);
}

export const TUNING = { VISION_RANGE, VISION_FOV, CAMERA_RANGE, CAMERA_FOV, PLAYER_R, GUARD_R };
