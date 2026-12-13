# Duskline Ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/brendley224der/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/brendley224der/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game for the make.fun "best fishing game" bounty.
Static files under `game/` — open `game/index.html` in desktop Chrome, or run
`node serve.ts` and visit http://localhost:8080. No network requests, no libraries.

## How to play
- **Cast**: hold mouse or SPACE to charge, release to cast. Farther water holds bigger, rarer fish.
- **Spots**: keys 1/2/3 or click the tabs — Reed Shallows, Sunken Chapel, Moonlit Deep.
- **Bait**: Q cycles Garden Worm / Silver Spoon / Glow Grub. Match bait to species and hour.
- **Strike**: nibbles are lies; when the bobber plunges and `!` shows, press SPACE fast.
- **Reel**: hold to reel and keep line tension in the green. Red snaps the line, slack frees the fish.
  Fish telegraph their runs (◀ ▶) — lean A/D against the run to shed tension.
- **Ledger & shop**: L opens the catch log and tackle shop. S sells the creel; 1/2/3 buy rod, line, tackle box.
- **The day**: 06:00–22:00. Dawn, day, dusk and night each bring different fish (12 original species).
  Meet the coin quota, upgrade gear, and chase the legendary Old Bell Sturgeon.

H for help, P pause, R restart. Sound is synthesized in-browser (WebAudio).

## Layout
- `game/src/config.js` — species, spots, baits, gear
- `game/src/world.js` — state and rules (cast, bite, tension reel, creel, shop, day) + self-test
- `game/src/fishart.js` — per-species fish drawing
- `game/src/render.js` — sky/water by time of day, dock and angler, HUD, ledger panel
- `game/src/shots.js` — staged screenshot states (`?shot=cover|bite|ledger|caught`)
- `game/src/main.js` — input and frame loop
- `main.ts` — hands `game/` + `screenshots/` to `/output` with the dossier (vendored make.fun library)

Screenshots in `screenshots/` are real renders of the game's own code in headless Chromium
at 1280×800, taken from the `?shot=` states listed in `shots.json`.
