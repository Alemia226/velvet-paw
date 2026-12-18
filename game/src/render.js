// Canvas rendering: moonlit museum, flashlight vision cones clipped by
// cover, readable characters and alert states at thumbnail size.
import { TILE, COLS, ROWS } from "./levels.js";
import { VIEW_W, VIEW_H, TUNING } from "./engine.js";

// Gems own cyan, the exit owns warm gold: nothing else on the floor
// competes with those two signals.
const GEM_COLOR = "#4df0ff";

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
      ctx.fillStyle = (tx + ty) % 2 ? "#222a45" : "#262f4e";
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

// Patrol routes dotted on the floor: the plannable AI, readable at a
// glance. Drawn under walls/cases so cover clips the line naturally.
function drawPatrolRoutes(ctx, level) {
  ctx.save();
  ctx.lineCap = "round";
  for (const g of level.guards) {
    if (g.path.length < 2) continue;
    ctx.strokeStyle = "rgba(255,224,160,0.30)";
    ctx.lineWidth = 3.4;
    ctx.setLineDash([0.1, 11]);
    ctx.beginPath();
    g.path.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    for (const pt of g.path) {
      ctx.fillStyle = "rgba(20,26,48,0.85)";
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,224,160,0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(255,224,160,0.9)";
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWalls(ctx, level) {
  for (const s of level.solids) {
    if (s.kind === "wall") {
      ctx.fillStyle = "#141b36";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#5a71bd";
      ctx.fillRect(s.x, s.y, s.w, 7);
      ctx.fillStyle = "rgba(90,113,189,0.35)";
      ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4);
      ctx.strokeStyle = "rgba(165,188,245,0.65)";
      ctx.lineWidth = 1.6;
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
    ctx.fillStyle = "#a87f45";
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

function drawExit(ctx, level, time) {
  const e = level.exit;
  const open = level.gemsGot >= level.def.quota;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
  // Warm-gold light spill + chevron trail on the floor leading in, so the
  // goal reads from across the room whether locked or open.
  ctx.save();
  ctx.translate(e.x, e.y);
  const spill = ctx.createRadialGradient(0, 0, 4, 0, 0, 78);
  spill.addColorStop(0, open ? "rgba(255,205,80,0.55)" : "rgba(255,170,60,0.34)");
  spill.addColorStop(1, "rgba(255,170,60,0)");
  ctx.fillStyle = spill;
  ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const cx = -38 - i * 26;
    ctx.strokeStyle = `rgba(255,205,80,${0.85 - i * 0.24 + pulse * 0.1})`;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 7, -11); ctx.lineTo(cx + 5, 0); ctx.lineTo(cx - 7, 11);
    ctx.stroke();
  }
  // Glowing gold door frame; the door itself is green when open, deep red
  // with a big gold padlock when locked.
  ctx.shadowColor = open ? "rgba(255,215,106,0.95)" : "rgba(255,170,60,0.8)";
  ctx.shadowBlur = 16 + pulse * 8;
  ctx.strokeStyle = "#ffd76a";
  ctx.lineWidth = 4.5;
  roundRect(ctx, -19, -23, 38, 46, 6); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = open ? "#1e7a44" : "#6e2233";
  roundRect(ctx, -16, -20, 32, 40, 5); ctx.fill();
  ctx.strokeStyle = open ? "#8dffb4" : "#ff9a9a";
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -20, 32, 40, 5); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(-13, -17, 6, 34);
  if (open) {
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath(); ctx.arc(9, 0, 3.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -3, 7.5, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#ffd76a";
    roundRect(ctx, -9, -3, 18, 15, 3.5); ctx.fill();
    ctx.fillStyle = "#6e2233";
    ctx.beginPath(); ctx.arc(0, 3, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.4, 3, 2.8, 5);
  }
  // Label on a dark pill so it survives thumbnail scaling.
  ctx.font = "bold 12px system-ui, sans-serif";
  const label = open ? "EXIT ▸" : "🔒 LOCKED";
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = "rgba(8,11,26,0.88)";
  roundRect(ctx, -tw / 2, -44, tw, 18, 9); ctx.fill();
  ctx.strokeStyle = open ? "#8dffb4" : "#ffd76a";
  ctx.lineWidth = 1.6;
  roundRect(ctx, -tw / 2, -44, tw, 18, 9); ctx.stroke();
  ctx.fillStyle = open ? "#8dffb4" : "#ffd76a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, -34.5);
  ctx.textBaseline = "alphabetic";
  ctx.restore();
}

function drawGems(ctx, level) {
  level.gems.forEach((gem) => {
    if (gem.taken) return;
    const bob = Math.sin(level.time * 2.6 + gem.phase) * 3;
    ctx.save();
    ctx.translate(gem.x, gem.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, "rgba(77,240,255,0.55)");
    glow.addColorStop(1, "rgba(77,240,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    // One exclusive cyan, dark outline, white crown facet: loot at a glance.
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.lineTo(10.5, -3.5); ctx.lineTo(0, 15); ctx.lineTo(-10.5, -3.5);
    ctx.closePath();
    ctx.fillStyle = GEM_COLOR;
    ctx.fill();
    ctx.strokeStyle = "rgba(6,40,52,0.9)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.lineTo(10.5, -3.5); ctx.lineTo(-10.5, -3.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath(); ctx.arc(-3.5, -8, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

// Vision cone polygon, ray-marched so walls and cases cut the light.
function conePath(ctx, level, watcher, range, fov) {
  const rays = 48;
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
  // Interior stays in the 15-25% band with a near-bright/far-faint falloff;
  // a sharp rim carries the exact danger boundary.
  const coneFill = (watcher, range, stops, rim) => {
    const grad = ctx.createRadialGradient(watcher.x, watcher.y, 6, watcher.x, watcher.y, range);
    for (const [at, color] of stops) grad.addColorStop(at, color);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.stroke();
  };
  for (const cam of level.cameras) {
    conePath(ctx, level, cam, TUNING.CAMERA_RANGE, TUNING.CAMERA_FOV);
    if (cam.detect > 0.05) {
      coneFill(cam, TUNING.CAMERA_RANGE,
        [[0, "rgba(255,80,70,0.34)"], [0.55, "rgba(255,80,70,0.20)"], [1, "rgba(255,80,70,0.04)"]],
        "rgba(255,110,100,0.95)");
    } else {
      coneFill(cam, TUNING.CAMERA_RANGE,
        [[0, "rgba(255,130,130,0.25)"], [0.55, "rgba(255,130,130,0.15)"], [1, "rgba(255,130,130,0.03)"]],
        "rgba(255,150,150,0.8)");
    }
  }
  for (const g of level.guards) {
    conePath(ctx, level, g, TUNING.VISION_RANGE, TUNING.VISION_FOV);
    if (g.state === "chase") {
      coneFill(g, TUNING.VISION_RANGE,
        [[0, "rgba(255,70,55,0.38)"], [0.55, "rgba(255,70,55,0.23)"], [1, "rgba(255,70,55,0.05)"]],
        "rgba(255,95,80,1)");
    } else if (g.detect > 0.05) {
      coneFill(g, TUNING.VISION_RANGE,
        [[0, "rgba(255,160,50,0.38)"], [0.55, "rgba(255,160,50,0.24)"], [1, "rgba(255,160,50,0.05)"]],
        "rgba(255,180,80,0.98)");
    } else {
      coneFill(g, TUNING.VISION_RANGE,
        [[0, "rgba(255,214,95,0.32)"], [0.55, "rgba(255,214,95,0.20)"], [1, "rgba(255,214,95,0.04)"]],
        "rgba(255,226,150,0.9)");
    }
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

  // Alert meter + symbol: the core stealth readout, sized for thumbnails.
  if (g.detect > 0.03 || g.state === "chase") {
    const w = 46;
    const hot = g.state === "chase" ? "#ff4040" : g.detect > 0.6 ? "#ff8a3d" : "#ffd76a";
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    roundRect(ctx, g.x - w / 2, g.y - 40, w, 9, 4.5); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    roundRect(ctx, g.x - w / 2, g.y - 40, w, 9, 4.5); ctx.stroke();
    ctx.fillStyle = hot;
    roundRect(ctx, g.x - w / 2 + 1.5, g.y - 38.5, (w - 3) * Math.min(1, g.detect), 6, 3); ctx.fill();
    // ?/! badge: dark disc, thick colored ring, heavy glyph.
    const bx = g.x, by = Math.max(17, g.y - 58);
    ctx.fillStyle = "rgba(8,11,26,0.92)";
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hot;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.font = "900 21px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    const mark = g.state === "chase" ? "!" : "?";
    ctx.strokeText(mark, bx, by + 1);
    ctx.fillStyle = hot;
    ctx.fillText(mark, bx, by + 1);
    ctx.textBaseline = "alphabetic";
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

function nearCover(level, p) {
  if (level.plants.some((pl) => Math.hypot(pl.x - p.x, pl.y - p.y) < 30)) return true;
  return level.solids.some((s) => {
    const nx = Math.max(s.x, Math.min(p.x, s.x + s.w));
    const ny = Math.max(s.y, Math.min(p.y, s.y + s.h));
    return Math.hypot(p.x - nx, p.y - ny) < 20;
  });
}

function drawPlayer(ctx, level, time) {
  const p = level.player;
  // Soft teal pool under the hero: top of the brightness hierarchy.
  const pool = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
  pool.addColorStop(0, "rgba(95,242,208,0.30)");
  pool.addColorStop(1, "rgba(95,242,208,0)");
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.fill();
  shadow(ctx, p.x, p.y, 15);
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

  // Sneak ring; hugging cover or foliage turns it into a solid "hidden"
  // ring with a crossed-eye tag, so concealment reads in a still frame.
  const hidden = nearCover(level, p);
  if (p.sneaking || hidden) {
    ctx.strokeStyle = hidden ? "rgba(95,242,208,0.95)" : "rgba(95,242,208,0.7)";
    ctx.lineWidth = hidden ? 2.8 : 2;
    ctx.setLineDash(hidden ? [] : [5, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 20, time * 1.5, time * 1.5 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (hidden) {
    ctx.font = "bold 10.5px system-ui, sans-serif";
    const tw = ctx.measureText("HIDDEN").width + 14;
    ctx.fillStyle = "rgba(8,11,26,0.88)";
    roundRect(ctx, p.x - tw / 2, p.y - 42, tw, 16, 8); ctx.fill();
    ctx.strokeStyle = "rgba(95,242,208,0.9)";
    ctx.lineWidth = 1.4;
    roundRect(ctx, p.x - tw / 2, p.y - 42, tw, 16, 8); ctx.stroke();
    ctx.fillStyle = "#5ff2d0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HIDDEN", p.x, p.y - 33.5);
    ctx.textBaseline = "alphabetic";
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
  drawPatrolRoutes(ctx, level);
  drawCases(ctx, level);
  drawGems(ctx, level);
  drawCones(ctx, level);
  drawWalls(ctx, level);
  drawExit(ctx, level, time); // after walls: label/chevrons never clipped
  for (const r of level.ripples) {
    ctx.strokeStyle = `rgba(255,230,160,${0.95 * (1 - r.age / 1.1)})`;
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
