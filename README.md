# Emberfall Vale — gather, craft, outlast the night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/targammm/emberfall-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/targammm/emberfall-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original 2D survival game that plays offline in a desktop browser from
its own static files. No build step, no network, no image or audio assets:
the world, the art and the sound are all procedural.

## The game

You are alone in a pine vale with a pond, berry bushes and more stone than
anyone needs. By day you chop, mine and pick to fill a four-slot pack —
**wood, stone, berries, meat**. Before dusk you spend it: a **campfire**
that heals and holds the dark back, a **shelter** that stops the hunger, a
**torch**, and a **stone spear**. Every night a wolf pack hunts you, and it
grows by one wolf for every day you survive. Hunger drains around the
clock, faster at night. Kill a wolf and it feeds you; starve and the vale
takes you.

## Systems

- Full day/night cycle with dawn, dusk warnings, a night countdown and a vale map with live threat dots
- Health and hunger simulation: starvation, campfire healing, shelter protection
- Gathering with progress timing from three node kinds, each yielding a different resource
- Four build recipes with visible costs, paid from the inventory
- Night wolf AI: firelight avoidance, bite cooldowns, knockback, meat drops
- Synthesized WebAudio effects — chops, pickups, bites, howls — with no audio files

## Controls

| Keys | Action |
|---|---|
| WASD / arrows | Move |
| E (hold) | Gather from the nearest tree, rock or bush |
| Space / mouse | Attack |
| F | Eat the best food carried |
| 1–4 | Build campfire, shelter, torch, stone spear |
| Enter | Start / restart |

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

## Layout

- `game/index.html` — the page; `game/src/` — one module per job:
  `config` (tuning), `random` (seeded RNG), `world` (state, clock, nodes),
  `player` (movement, gathering, hunger), `enemies` (the wolf pack),
  `craft` (recipes and building), `input`, `audio` (synth effects),
  `render` (world and HUD drawing), `shots` (staged screenshot scenes),
  `main` (boot and game loop)
- `main.ts` — copies the game and screenshots out and writes `dossier.json`
- `screenshots/` — four staged scenes: night cover, gathering, crafting, title

MIT licensed. Built for the make.fun "Make the best survival game" bounty.

---

<sub>Entered on [make.fun](https://make.fun/?ref=c5ppnbr2&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
