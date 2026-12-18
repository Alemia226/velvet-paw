// Entry point: input, game loop, HUD and overlay screens.
import { createGame, loadLevel, updateGame, throwPebble, VIEW_W, VIEW_H } from "./engine.js";
import { renderGame } from "./render.js";
import { LEVELS } from "./levels.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const game = createGame();
loadLevel(game, 0, false);
game.screen = "title";

const input = { up: false, down: false, left: false, right: false, sneak: false };
const KEYMAP = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  ShiftLeft: "sneak", ShiftRight: "sneak",
};

function showOverlay(id) {
  for (const name of ["titleOverlay", "pauseOverlay", "endOverlay"]) {
    $(name).classList.toggle("hidden", name !== id);
  }
}

function startRun(levelIndex) {
  loadLevel(game, levelIndex, false);
  showOverlay(null);
  sfx.click();
}

function toTitle() {
  loadLevel(game, game.levelIndex, false);
  game.screen = "title";
  showOverlay("titleOverlay");
}

function togglePause() {
  if (game.screen === "playing") { game.screen = "paused"; showOverlay("pauseOverlay"); }
  else if (game.screen === "paused") { game.screen = "playing"; showOverlay(null); }
}

function restartLevel() {
  if (!game.level) return;
  const scoreBefore = game.score - game.level.gemsGot * 100;
  loadLevel(game, game.levelIndex, true);
  game.score = Math.max(0, scoreBefore);
  showOverlay(null);
}

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function statCells(cells) {
  return cells.map(([label, value]) =>
    `<div class="cell"><div class="label">${label}</div><div class="value">${value}</div></div>`).join("");
}

let lastScreen = "";
function syncScreens() {
  if (game.screen === lastScreen) return;
  lastScreen = game.screen;
  if (game.screen === "levelComplete" || game.screen === "victory" || game.screen === "gameOver") {
    const r = game.level.result || { gems: game.level.gemsGot, totalGems: game.level.gems.length, time: game.level.time, ghostBonus: 0 };
    if (game.screen === "victory") {
      $("endTitle").textContent = "🏆 The Sunken Crown Is Yours!";
      $("endTag").textContent = "Three wings, every gem quota met, and the museum never knew your name.";
      $("endStats").innerHTML = statCells([
        ["Final Score", game.score], ["Gems Pocketed", game.totalGems],
        ["Total Time", fmtTime(game.totalTime)], ["Times Spotted", game.timesSpotted],
      ]);
      $("endPrimaryBtn").textContent = "▶ Play Again";
    } else if (game.screen === "levelComplete") {
      $("endTitle").textContent = "✨ Clean Getaway!";
      $("endTag").textContent = r.ghostBonus
        ? `Nobody saw a thing. Ghost bonus +${r.ghostBonus}.`
        : `${LEVELS[game.levelIndex].name} cleared — the next wing is watching harder.`;
      $("endStats").innerHTML = statCells([
        ["Gems", `${r.gems} / ${r.totalGems}`], ["Time", fmtTime(r.time)],
        ["Time Bonus", `+${r.timeBonus}`], ["Score", game.score],
      ]);
      $("endPrimaryBtn").textContent = `Next: ${LEVELS[game.levelIndex + 1].name} ▶`;
    } else {
      $("endTitle").textContent = "🚨 Caught in the Light!";
      $("endTag").textContent = "The guards finally cornered the Velvet Paw. The museum keeps its gems… this time.";
      $("endStats").innerHTML = statCells([
        ["Score", game.score], ["Gems Pocketed", game.totalGems],
        ["Reached", `Level ${game.levelIndex + 1}`], ["Times Spotted", game.timesSpotted],
      ]);
      $("endPrimaryBtn").textContent = "▶ Try the Heist Again";
    }
    $("endRetryBtn").style.display = game.screen === "levelComplete" ? "" : "none";
    showOverlay("endOverlay");
  } else if (game.screen === "playing") showOverlay(null);
}

function syncHud() {
  const level = game.level;
  if (!level) return;
  $("levelStat").textContent = `${game.levelIndex + 1} / ${LEVELS.length}`;
  $("gemValue").textContent = `◆ ${level.gemsGot}/${level.def.quota}`;
  $("scoreStat").textContent = game.score;
  $("timeStat").textContent = fmtTime(level.time);
  $("pebbleStat").textContent = `● ${level.player.pebbles}`;
  $("hearts").textContent = "♥".repeat(Math.max(0, game.hearts)) + "♡".repeat(Math.max(0, 3 - game.hearts));
  $("alertFill").style.width = `${Math.round(level.alarm * 100)}%`;
  const banner = $("banner");
  if (game.bannerTime > 0 && game.screen === "playing") {
    banner.textContent = game.banner;
    banner.style.opacity = Math.min(1, game.bannerTime);
    banner.style.color = game.banner.includes("SPOTTED") || game.banner.includes("ALARM") ? "#ff6060" : "#ffd76a";
  } else banner.style.opacity = 0;
}

window.addEventListener("keydown", (e) => {
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === "KeyP" || e.code === "Escape") togglePause();
  if (e.code === "KeyR" && (game.screen === "playing" || game.screen === "paused")) restartLevel();
  if (e.code === "KeyM") toggleMute();
  if (e.code === "Enter" && game.screen === "title") startRun(0);
});
window.addEventListener("keyup", (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
});
window.addEventListener("blur", () => { for (const k in input) input[k] = false; });

canvas.addEventListener("pointerdown", (e) => {
  if (game.screen !== "playing") return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
  const y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  throwPebble(game, { x, y });
});

function toggleMute() {
  setMuted(!isMuted());
  $("muteBtn").textContent = isMuted() ? "🔇" : "🔊";
}

$("startBtn").addEventListener("click", () => startRun(0));
document.querySelectorAll("[data-level]").forEach((btn) =>
  btn.addEventListener("click", () => startRun(Number(btn.dataset.level))));
$("resumeBtn").addEventListener("click", togglePause);
$("pauseBtn").addEventListener("click", togglePause);
$("restartBtn").addEventListener("click", () => { if (game.screen !== "title") restartLevel(); });
$("pauseRestartBtn").addEventListener("click", restartLevel);
$("pauseTitleBtn").addEventListener("click", toTitle);
$("muteBtn").addEventListener("click", toggleMute);
$("endPrimaryBtn").addEventListener("click", () => {
  if (game.screen === "levelComplete") { loadLevel(game, game.levelIndex + 1, true); showOverlay(null); }
  else startRun(0);
});
$("endRetryBtn").addEventListener("click", () => startRun(game.levelIndex));
$("endTitleBtn").addEventListener("click", toTitle);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateGame(game, input, dt);
  renderGame(ctx, game, now / 1000);
  syncScreens();
  syncHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated play-testing and screenshot staging.
window.__velvetPaw = { game, input, startRun, loadLevel, throwPebble };
