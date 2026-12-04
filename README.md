# Vela Drift — Survey the Kestrel Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/errnex/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/errnex/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Vela Drift is a complete space exploration game that runs offline in a desktop
browser from static files. Pilot the survey skiff SSV Halcyon through the
Kestrel Reach: scan 7 worlds, chart the Shattered Belt, collect salvage, and
mind your fuel — 12 missions, 1000 survey data, one ship.

## Play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and open
http://localhost:8080.

- WASD / arrow keys — thrust (the ship keeps its momentum; a route is a decision)
- Mouse — aim the ship; click a world to scan it from range
- Space — boost (burns fuel faster)
- E — scan a nearby world
- M — full system map
- R — restart

Fuel drains on thrust and refills by docking at Relay K-7. Scanning a world
banks its survey data and logs the discovery; drifting salvage shards are
worth credits. Run out of fuel and a rescue tug comes to get you.

## What is in the game

- 7 named worlds with their own look and resource: lava Theros, ocean Mirell,
  desert Karst, ice Vey, ringed gas giant Ostrum, jungle Pell, cratered Hald
- 2 sites: home base Relay K-7 (refuel) and the Shattered Belt (anomaly wreck)
- 12 missions on the mission card, a discovery log, a system minimap, fuel and
  speed gauges, and a full system map overlay
- Seeded system (`?seed=N`); deterministic screenshot setups (`?shot=cover`,
  `?shot=survey`, `?shot=map`, `?shot=belt`) used for the screenshots in
  `screenshots/`

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with the kit's `buildDossier`
- `game/index.html` — the page; `game/src/` holds one file per job:
  `config.js` (worlds, missions, tuning), `random.js` (seeded RNG),
  `world.js` (system generation), `ship.js` (flight physics),
  `input.js` (keyboard and mouse), `render.js` (space, planets, ship),
  `hud.js` (mission card, log, minimap, gauges, system map),
  `audio.js` (synthesized sounds), `shots.js` (screenshot setups),
  `main.js` (game loop, scanning, salvage, docking, missions)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four renders of the game's own code (see `shots.json`)

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
