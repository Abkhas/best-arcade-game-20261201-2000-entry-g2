# LAST OASIS

[![best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/handg/best-arcade-game-20261201-2000-entry-g2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/handg/best-arcade-game-20261201-2000-entry-g2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An arcade game about the last water in the desert, built with the canvas and
nothing else. One verb: **guard**.

**WATER IS SCORE — SPEND IT TO SAVE IT.**

The pool is the scoreboard and the ammunition. Every litre the sun fails to
take is a litre banked, and the oasis level turns banked water into a
multiplier (LV 3 pays x5). Spend that water's shards on two things only, both
safety, never score: a deep well and a canopy repair. The Dust Devil drinks on
a 12-second telegraph; if the canopy is over the pool when its spiral reaches
down, the drink is repelled and the Devil loses a segment instead.

## Play

```
cd game && python3 -m http.server 8000    # or any static server
```

Open `http://localhost:8000/` in desktop Chrome. No network request, no build
step, no dependency: `game/index.html` loads plain ES modules from `game/src/`.

| Key | Does |
| --- | --- |
| **G** / ← → / A D | GUARD — walk the shade canopy across the pool |
| **W** | DEEP WELL — 20 shards, +500 litres |
| **C** | CANOPY REPAIR — 15 shards, the canopy holds 8s longer |
| **1 2 3** | pick a card on the between-wave screen |
| Enter | start, and restart the instant the oasis dries |

The HUD carries the decision clock (**DRY IN 8s**) and the Devil's telegraph
(**DRINKS IN 12s**) on every frame, so no death is a surprise.

## The repository

```
game/            the whole game: index.html + src/*.js (canvas 2D, no framework)
  src/sim.js       the simulation: water, canopy coverage, the boss state machine
  src/art.js       the painted world: sand, palms, pool, canopy, Dust Devil
  src/render.js    the frame: draw order and the camera
  src/hud.js       score, lives, shards, water, level, boss health, both clocks
  src/screens.js   title, card pick, game over with the seven-line ledger
  src/shots.js     the four frozen save states the screenshots are rendered from
screenshots/     four live-canvas renders, 1280x720
test/sim.test.mjs headless logic test: ledger, guard economy, boss, 600 frames
tools/checks.mjs  the consistency checks, written to checks.json
tools/shots.mjs   the headless-Chrome capture that produced screenshots/
main.ts          hands the entry in: copies game/ and screenshots/, writes dossier.json
```

`npm test` runs the simulation test, `npm run checks` the eight checks, and
`MAKEFUN_OUTPUT_DIR=out node main.ts` builds the entry by hand.

## Licence

MIT. See [LICENSE](LICENSE).
