# Lantern Row — a night-market tycoon

[![make.fun](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/sontv01034/best-tycoon-game-20261203-0400/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/sontv01034/best-tycoon-game-20261203-0400/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

Build a night market from one empty street. **Lantern Row** is a complete
tycoon game that runs offline in a desktop browser from static files —
no network, no build step.

## How to play

Open `game/index.html` (or serve `game/` with any static server) and click
**OPEN THE MARKET**.

- **Build:** pick a building from the bar (keys 1–4) and click an empty plot.
  Four building types, each with its own cost and price per guest:
  Noodle Stall ($120), Lantern Shop ($200), Ring Toss Booth ($180),
  Tea House ($350).
- **Grow:** click a building to inspect it, upgrade it (up to level 3,
  guests pay more) or sell it back for half.
- **Staff:** hire a Hawker ($60/day) to hurry every queue along.
- **Days:** each day lasts 45 seconds; press Space or END DAY to close the
  books early. Weather rolls every morning — a Lantern Festival packs the
  row, rain empties it. Wages are charged each morning.
- **Season:** 30 days. When it ends, the profit screen shows the ledger,
  day by day, and your season title.

## What is in this repo

- `game/` — the game: `index.html` plus ES modules under `game/src/`
  (config, state, economy, customers, render, input, audio, shots).
- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — real renders of the game's own code.

## Run it

```sh
# play it locally
python3 -m http.server 8080 --directory game
# then open http://localhost:8080

# build the hand-in output
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Made for the [best tycoon game bounty](https://make.fun/bounty/best-tycoon-game-20261203-0400)
on make.fun. Original game, art, names and sounds — nothing copied.
