// Canvas rendering: moonlit museum, flashlight vision cones clipped by
// cover, readable characters and alert states at thumbnail size.
import { TILE, COLS, ROWS } from "./levels.js";
import { VIEW_W, VIEW_H, TUNING } from "./engine.js";

const GEM_COLORS = ["#6ee7ff", "#ff7ad9", "#ffd76a", "#8dff9a", "#b79aff"];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFloor(ctx, level) {
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const ch = level.def.map[ty][tx];
      if (ch === "#") continue;
      ctx.fillStyle = (tx + ty) % 2 ? "#2b355c" : "#313d68";
      ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    }
  }
  // Moonlight pools from unseen windows.
  for (const [x, y, r] of [[220, 130, 150], [760, 110, 170], [500, 480, 190]]) {
    const grad = ctx.createRadialGradient(x, y, 10, x, y, r);
    grad.addColorStop(0, "rgba(150,180,255,0.13)");
    grad.addColorStop(1, "rgba(150,180,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWalls(ctx, level) {
  for (const s of level.solids) {
    if (s.kind === "wall") {
      ctx.fillStyle = "#1a2242";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#4a5fa8";
      ctx.fillRect(s.x, s.y, s.w, 7);
      ctx.strokeStyle = "rgba(140,165,230,0.4)";
      ctx.lineWidth = 1;
      ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
    }
  }
  // Gilded paintings on the top wall.
  const art = [["#7a4a8c", "#ffd76a"], ["#2a6a8c", "#aef"], ["#8c3a4a", "#ffb0a0"],
    ["#3a7a52", "#d8ffb0"], ["#8c6a2a", "#ffe9a8"]];
  art.forEach(([bg, fg], i) => {
    const x = 120 + i * 175;
    ctx.fillStyle = "#c9a24d";
    ctx.fillRect(x, 5, 74, 30);
    ctx.fillStyle = bg;
    ctx.fillRect(x + 4, 9, 66, 22);
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x + 24 + (i % 3) * 12, 20, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 6, 31); ctx.lineTo(x + 30, 16); ctx.lineTo(x + 48, 31); ctx.closePath();
    ctx.fill();
  });
}

function drawCases(ctx, level) {
  for (const s of level.solids) {
    if (s.kind !== "case") continue;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    roundRect(ctx, s.x + 3, s.y + 6, s.w - 4, s.h - 4, 6); ctx.fill();
    ctx.fillStyle = "#5a3d28";
    roundRect(ctx, s.x + 2, s.y + 2, s.w - 4, s.h - 4, 6); ctx.fill();
    ctx.fillStyle = "rgba(140,220,255,0.28)";
    roundRect(ctx, s.x + 6, s.y + 5, s.w - 12, s.h - 14, 4); ctx.fill();
    ctx.strokeStyle = "#c9a24d";
    ctx.lineWidth = 2;
    roundRect(ctx, s.x + 2, s.y + 2, s.w - 4, s.h - 4, 6); ctx.stroke();
    // A tiny treasure silhouette inside the glass.
    ctx.fillStyle = "#ffd76a";
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 6, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(s.x + 9, s.y + 7, 4, s.h - 18);
  }
  for (const pl of level.plants) {
    ctx.fillStyle = "#7a4a2e";
    ctx.beginPath(); ctx.arc(pl.x, pl.y + 6, 10, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? "#2e7a4a" : "#3a9a5c";
      ctx.beginPath();
      ctx.ellipse(pl.x + Math.cos(a) * 10, pl.y - 2 + Math.sin(a) * 8, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#57c47e";
    ctx.beginPath(); ctx.arc(pl.x, pl.y - 4, 8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawExit(ctx, level) {
  const e = level.exit;
  const open = level.gemsGot >= level.def.quota;
  ctx.save();
  ctx.translate(e.x, e.y);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  glow.addColorStop(0, open ? "rgba(90,255,150,0.5)" : "rgba(255,90,90,0.35)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = open ? "#1d5c38" : "#5c2430";
  roundRect(ctx, -17, -20, 34, 40, 5); ctx.fill();
  ctx.strokeStyle = open ? "#7dffb0" : "#ff8a8a";
  ctx.lineWidth = 3;
  roundRect(ctx, -17, -20, 34, 40, 5); ctx.stroke();
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath(); ctx.arc(9, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(open ? "EXIT" : "LOCKED", 0, -26);
  if (!open) {
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -2, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#ffd76a";
    roundRect(ctx, -7, -2, 14, 12, 3); ctx.fill();
  }
  ctx.restore();
}

function drawGems(ctx, level) {
  level.gems.forEach((gem, i) => {
    if (gem.taken) return;
    const bob = Math.sin(level.time * 2.6 + gem.phase) * 3;
    const color = GEM_COLORS[i % GEM_COLORS.length];
    ctx.save();
    ctx.translate(gem.x, gem.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    glow.addColorStop(0, color + "88");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(9, -3); ctx.lineTo(0, 13); ctx.lineTo(-9, -3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(9, -3); ctx.lineTo(-9, -3);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
}

// Vision cone polygon, ray-marched so walls and cases cut the light.
function conePath(ctx, level, watcher, range, fov) {
  const rays = 26;
  ctx.beginPath();
  ctx.moveTo(watcher.x, watcher.y);
  for (let i = 0; i <= rays; i++) {
    const a = watcher.angle - fov / 2 + (fov * i) / rays;
    let d = range;
    for (let step = 10; step <= range; step += 10) {
      const x = watcher.x + Math.cos(a) * step;
      const y = watcher.y + Math.sin(a) * step;
      const ch = level.def.map[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
      if (ch === "#" || ch === "C") { d = step; break; }
    }
    ctx.lineTo(watcher.x + Math.cos(a) * d, watcher.y + Math.sin(a) * d);
  }
  ctx.closePath();
}

function drawCones(ctx, level) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const cam of level.cameras) {
    conePath(ctx, level, cam, TUNING.CAMERA_RANGE, TUNING.CAMERA_FOV);
    ctx.fillStyle = cam.detect > 0.05 ? "rgba(255,70,70,0.45)" : "rgba(255,120,120,0.26)";
    ctx.fill();
  }
  for (const g of level.guards) {
    conePath(ctx, level, g, TUNING.VISION_RANGE, TUNING.VISION_FOV);
    const grad = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, TUNING.VISION_RANGE);
    if (g.state === "chase") {
      grad.addColorStop(0, "rgba(255,70,60,0.75)");
      grad.addColorStop(1, "rgba(255,70,60,0.12)");
    } else if (g.detect > 0.05) {
      grad.addColorStop(0, "rgba(255,175,55,0.75)");
      grad.addColorStop(1, "rgba(255,175,55,0.12)");
    } else {
      grad.addColorStop(0, "rgba(255,214,95,0.62)");
      grad.addColorStop(1, "rgba(255,214,95,0.10)");
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = g.state === "chase" ? "rgba(255,90,80,0.65)" : "rgba(255,220,130,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function shadow(ctx, x, y, r) {
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.85, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
}

function drawGuard(ctx, g, time) {
  shadow(ctx, g.x, g.y, 15);
  ctx.save();
  ctx.translate(g.x, g.y);
  const bob = Math.sin(g.stepPhase * 2) * 1.6;
  ctx.translate(0, bob * 0.4);
  // Legs
  ctx.fillStyle = "#1c2440";
  const swing = Math.sin(g.stepPhase * 2) * 6;
  ctx.beginPath(); ctx.arc(Math.cos(g.angle + 1.2) * 7 + Math.cos(g.angle) * swing * 0.4,
    Math.sin(g.angle + 1.2) * 7 + Math.sin(g.angle) * swing * 0.4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(Math.cos(g.angle - 1.2) * 7 - Math.cos(g.angle) * swing * 0.4,
    Math.sin(g.angle - 1.2) * 7 - Math.sin(g.angle) * swing * 0.4, 5, 0, Math.PI * 2); ctx.fill();
  // Uniform body, readable against the floor.
  ctx.rotate(g.angle);
  ctx.fillStyle = g.state === "chase" ? "#8c2a3a" : "#2a4a8c";
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#d8e4ff";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffd76a"; // belt buckle + badge
  ctx.fillRect(-3, -3, 6, 6);
  // Flashlight arm pointing along facing.
  ctx.strokeStyle = "#f2c79b";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(6, 9); ctx.lineTo(17, 5); ctx.stroke();
  ctx.fillStyle = "#222";
  roundRect(ctx, 15, 1, 9, 8, 2); ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(24, 5, 3.4, 0, Math.PI * 2); ctx.fill();
  // Head + cap brim toward facing.
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(2, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = g.state === "chase" ? "#a83246" : "#1d3568";
  ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.fillRect(4, -8.5, 9, 17);
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath(); ctx.arc(8, 0, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Alert meter + symbol: the core stealth readout.
  if (g.detect > 0.03 || g.state === "chase") {
    const w = 40;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    roundRect(ctx, g.x - w / 2, g.y - 38, w, 8, 4); ctx.fill();
    ctx.fillStyle = g.state === "chase" ? "#ff4040" : g.detect > 0.6 ? "#ff8a3d" : "#ffd76a";
    roundRect(ctx, g.x - w / 2 + 1.5, g.y - 36.5, (w - 3) * Math.min(1, g.detect), 5, 2.5); ctx.fill();
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    const mark = g.state === "chase" ? "!" : "?";
    ctx.strokeText(mark, g.x, g.y - 44);
    ctx.fillStyle = g.state === "chase" ? "#ff5050" : "#ffd76a";
    ctx.fillText(mark, g.x, g.y - 44);
  }
}

function drawCamera(ctx, cam) {
  ctx.save();
  ctx.translate(cam.x, cam.y);
  ctx.fillStyle = "#39415e";
  roundRect(ctx, -11, -11, 22, 22, 5); ctx.fill();
  ctx.strokeStyle = "#9fb4e8";
  ctx.lineWidth = 2;
  roundRect(ctx, -11, -11, 22, 22, 5); ctx.stroke();
  ctx.rotate(cam.angle);
  ctx.fillStyle = "#141a30";
  roundRect(ctx, 2, -6, 16, 12, 4); ctx.fill();
  ctx.fillStyle = cam.detect > 0.05 ? "#ff4040" : "#ff8a8a";
  ctx.beginPath(); ctx.arc(15, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (cam.detect > 0.03) {
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    roundRect(ctx, cam.x - 20, cam.y - 30, 40, 8, 4); ctx.fill();
    ctx.fillStyle = "#ff5050";
    roundRect(ctx, cam.x - 18.5, cam.y - 28.5, 37 * Math.min(1, cam.detect), 5, 2.5); ctx.fill();
  }
}

function drawPlayer(ctx, level, time) {
  const p = level.player;
  shadow(ctx, p.x, p.y, 14);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.grace > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  const crouch = p.sneaking ? 0.82 : 1;
  ctx.scale(1, crouch);
  ctx.rotate(p.angle);
  // Tail sweeping behind.
  const wag = Math.sin(time * (p.moving ? 9 : 3)) * 0.25;
  ctx.save();
  ctx.rotate(Math.PI + wag);
  ctx.fillStyle = "#e8763a";
  ctx.beginPath(); ctx.ellipse(15, 0, 13, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3e0";
  ctx.beginPath(); ctx.ellipse(24, 0, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Cloak body in deep teal, bright rim so the hero pops at a glance.
  ctx.fillStyle = "#14655c";
  ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5ff2d0";
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.stroke();
  // Satchel with a glinting gem.
  ctx.fillStyle = "#7a4a2e";
  roundRect(ctx, -12, 5, 11, 9, 3); ctx.fill();
  ctx.fillStyle = "#6ee7ff";
  ctx.beginPath(); ctx.arc(-6.5, 9.5, 2.6, 0, Math.PI * 2); ctx.fill();
  // Fox head: ears, mask band, muzzle.
  ctx.fillStyle = "#f08a44";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-3, side * 6);
    ctx.lineTo(-11, side * 13);
    ctx.lineTo(3, side * 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7a3a1e";
    ctx.beginPath();
    ctx.moveTo(-4, side * 7.5);
    ctx.lineTo(-9, side * 11.5);
    ctx.lineTo(1, side * 9.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f08a44";
  }
  ctx.beginPath(); ctx.arc(3, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3e0";
  ctx.beginPath(); ctx.ellipse(9, 0, 5.5, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#26304e"; // burglar mask
  roundRect(ctx, 1, -8, 8, 16, 4); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(6, -4, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, 4, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#26304e";
  ctx.beginPath(); ctx.arc(13.5, 0, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Sneak indicator ring.
  if (p.sneaking) {
    ctx.strokeStyle = "rgba(95,242,208,0.75)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 19, time * 1.5, time * 1.5 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function renderGame(ctx, game, time) {
  const level = game.level;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (!level) return;
  ctx.save();
  if (game.shake > 0) {
    const m = game.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawFloor(ctx, level);
  drawExit(ctx, level);
  drawCases(ctx, level);
  drawGems(ctx, level);
  drawCones(ctx, level);
  drawWalls(ctx, level);
  for (const r of level.ripples) {
    ctx.strokeStyle = `rgba(255,230,160,${0.8 * (1 - r.age / 1.1)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.age * 55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(r.x, r.y, 4 + r.age * 30, 0, Math.PI * 2); ctx.stroke();
  }
  if (level.pebble) {
    const t = level.pebble.age / level.pebble.flight;
    const lift = Math.sin(Math.min(1, t) * Math.PI) * 26;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(level.pebble.x, level.pebble.y + 4, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#cfd8ea";
    ctx.beginPath(); ctx.arc(level.pebble.x, level.pebble.y - lift, 5, 0, Math.PI * 2); ctx.fill();
  }
  for (const cam of level.cameras) drawCamera(ctx, cam);
  for (const g of level.guards) drawGuard(ctx, g, time);
  drawPlayer(ctx, level, time);
  for (const pt of level.particles) {
    ctx.globalAlpha = 1 - pt.age / pt.life;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const f of level.floaters) {
    ctx.globalAlpha = 1 - f.age / 1.3;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.strokeText(f.text, f.x, f.y - f.age * 34);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.age * 34);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Night vignette + caught flash.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, "rgba(4,6,18,0)");
  vig.addColorStop(1, "rgba(4,6,18,0.5)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,40,40,${game.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (level.alarm > 0.65 && game.screen === "playing") {
    ctx.strokeStyle = `rgba(255,60,60,${0.35 + 0.3 * Math.sin(time * 8)})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, VIEW_W - 6, VIEW_H - 6);
  }
}
