# GLOWTIDE: Lantern Run

An original arcade game — steer a paper-lantern boat down a glowing night river, gather fireflies, dodge rocks, whirlpools and mines. Near misses pay. Eight named tides, from Firefly Bend to The Last Light. Reach 5,000 points and become Tide Master; lose all 3 lanterns and the river goes dark.

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zynthlabsio/best-arcade-game-20261201-2000-entry-codex/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zynthlabsio/best-arcade-game-20261201-2000-entry-codex/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

[make.fun — best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000)

## How to play

- **← → ↑ ↓ or WASD** — steer the lantern boat. **Mouse** — guide it by pointing.
- **SPACE / CLICK** — dash (3s cooldown, brief invulnerability, leaves a glowing trail).
- **Firefly +10 · Golden Koi +50 · Moon Pearl +100** — chain pickups within 2.5s to build a combo up to x8.
- **Near miss +25** — threading past a rock or mine pays for the risk.
- **Tides** — every 25 seconds the river turns: a new named reach, faster water, denser hazards. Each tide pays a +150 bonus.
- **3 lanterns** — a hit costs one and tells you exactly why ("Smashed on the rocks", "Swallowed by the whirlpool"). **R** restarts instantly.
- **P** pause · **M** mute · **Esc** pause.

## Tonight's goals (shown live in the game)

Gather 30 fireflies · Reach Tide 3 · Chain a x8 combo · Score 2,500. Win at 5,000 — Tide Master.

## Run it locally

Any static file server over `game/`, e.g. `node serve.ts` then open http://localhost:8080. No build step, no network requests, everything is a local file. Screenshots are staged with `?shot=start|play|surge|end&seed=1` — each is a real moment played by the game's own autopilot through the same update and render code.

## Tech

Vanilla JavaScript ES modules split by job under `game/src/` (config, random, audio, input, entities, render, shots, main), canvas 2D art drawn entirely in code, WebAudio synthesized sound, deterministic seeded runs. `main.ts` at the root packages `game/` + `screenshots/` into the make.fun dossier format.
