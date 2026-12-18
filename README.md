# Velvet Paw — Museum of Night

[![make.fun bounty](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Alemia226/velvet-paw/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Alemia226/velvet-paw/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)

Entered in the [make.fun best stealth game bounty](https://make.fun/bounty/best-stealth-game-20261216-1200).

An original, fully offline stealth game for the desktop browser. You are the
Velvet Paw, a fox thief in a moonlit museum. Slip past patrolling guards and
their flashlight vision cones, pocket the gem quota, and vanish through the
exit unseen.

## How to play

Serve the `game/` folder with any static file server (or open
`game/index.html` in desktop Chrome) — no network requests, no external
assets; every sprite is drawn procedurally on canvas and every sound is
synthesized with WebAudio.

- **Move**: `WASD` or arrow keys.
- **Sneak**: hold `Shift` — slower, but vision cones notice you far less.
- **Throw a pebble**: click anywhere; guards investigate the noise.
  Six pebbles per level.
- **Vision cones**: the meter above a guard fills while you are seen.
  Break line of sight behind display cases and plants to cool it down.
  A full meter means a chase; being caught costs one of three lives.
- **Cameras** (levels 2–3) sweep red cones; a full camera meter raises
  the alarm and sends every guard after you.
- **Gems & exit**: collect the level's gem quota to unlock the green EXIT,
  then escape. Finish a level never spotted for a +250 Ghost bonus.
- `P` pause, `R` restart level, `M` mute.

Three levels: the Gallery of First Light, the Sapphire Wing, and the Vault
of the Sunken Crown — more guards, faster patrols, tighter routes.

## Source layout

- `game/index.html` — page, HUD and overlay screens
- `game/src/levels.js` — tile maps, patrol routes, cameras
- `game/src/engine.js` — simulation: movement, patrol AI, vision and
  line-of-sight, detection, pebble lures
- `game/src/render.js` — canvas rendering, cone lighting clipped by cover
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — input, game loop, HUD wiring
- `main.ts` — hand-in program that stages `game/` and `screenshots/` and
  writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see `LICENSE`.
