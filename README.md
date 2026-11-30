# Emberfall Wilds — survival game

[![make.fun](https://img.shields.io/badge/make.fun-best--survival--game--20261130--2200-orange)](https://make.fun/c/best-survival-game-20261130-2200)
[![GitHub](https://img.shields.io/badge/GitHub-airdropgodx24%2Fbest--survival--game--20261130--2200-blue)](https://github.com/airdropgodx24/best-survival-game-20261130-2200)
[![Referral](https://img.shields.io/badge/referral-ty7xpzdw-green)](https://make.fun/r/ty7xpzdw)

A top-down 2D survival game on a procedurally seeded island. Gather by day, build before dark, and survive the wolves at night.

## The loop

- **Gather** wood and fiber from trees, stone from rocks, and berries from bushes.
- **Craft** a campfire (3 wood + 2 stone), a torch (1 wood + 1 fiber), and wooden walls (2 wood).
- **Eat** berries raw, or cook two at a campfire into a meal worth far more hunger.
- **Survive** a full day/night cycle of about four minutes: hunger drains all day, rain slows you down, and wolves come out at dusk. Fight them with your axe or stay inside campfire light — wolves will not cross the glow.
- **Score** is 100 per day survived plus everything you gather.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| Click or E | Gather / swing axe |
| Space | Swing axe |
| Shift | Sprint (uses stamina) |
| C | Craft campfire kit |
| F | Place campfire |
| T | Craft torch |
| G | Light torch |
| B | Build wall at mouse |
| Q | Eat berries |
| V | Cook meal at campfire |
| R | Eat cooked meal |
| H | Help panel |

## Run it

Serve the game folder and open it in a desktop browser:

```
node serve.ts
```

then visit http://localhost:8080. Or open `game/index.html` through any static file server. The game loads no network resources; every file it needs is under `game/`.

Hand the entry in with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit dossier library, unchanged
- `game/index.html` — the page (1280×720 canvas)
- `game/src/config.js` — world size, timing, speeds, costs
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — island generation and built objects
- `game/src/input.js` — keyboard and mouse state
- `game/src/entities.js` — player, wolves, gathering, combat
- `game/src/crafting.js` — inventory, recipes, cooking
- `game/src/render.js` — all drawing, HUD, minimap, night light
- `game/src/audio.js` — WebAudio sound effects (no audio files)
- `game/src/shots.js` — deterministic screenshot scenes via `?shot=`
- `game/src/main.js` — game loop and state machine
- `screenshots/` — four renders of the game itself
- `serve.ts` — tiny static server for local play

MIT licensed. Original code, art and sounds; no external assets.
