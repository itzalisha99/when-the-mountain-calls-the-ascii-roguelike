# when-the-mountain-calls-the-ascii-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/itzalisha99/when-the-mountain-calls-the-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/itzalisha99/when-the-mountain-calls-the-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original browser ASCII roguelike: nine seeded regions, one @ adventurer, a relic, a curse or a beast to settle, gear that opens the way, and a pass that changes behind you. A judge ranks entries on the best tactical choice in an ordinary encounter.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network. `?seed=N` fixes the pass; `?shot=cover|quest|return|end&seed=5` stages the screenshot scenes.

## The game

One adventurer, `@`, crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets exactly one quest — recover the Sunken Relic, break the Mountain Curse, or drive out the Grey Beast — in the region the true clue names (the traveller's rumour lies). Gear found in the pass gates the danger: a torch for the pitch-dark hollow and chasm, a rope for the drop, a warm cloak for the biting cold, a dawn charm for the curse, and the Huntsman's Spear — the only edge that wounds the Beast. After the quest the mountain wakes: an avalanche collapses corridors into rubble, new wolves move in, the wind rises, and a crack opens a shortcut home. Death ends the run, and the run reports its outcome.

Ordinary encounters are the game: wolves hunt in packs, so a corridor is a friend and open ground is a trap; crows flee torchlight; golems hit hard but move every other turn, so you kite them; wraiths drink warmth in the cold. When to spend your herbs, which way around the cold, and whether to fight where you stand or fall back to a doorway — those choices decide the run.

## Files

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` is the game, one job per file:
  - `config.js` — every tuning number, region, quest, gear and colour.
  - `random.js` — the seeded RNG (mulberry32); the same seed is the same pass.
  - `world.js` — generation, quests, combat, foes, the avalanche, pathfinding.
  - `render.js` — canvas ASCII map with field-of-view memory, and the side panel.
  - `input.js` — keyboard: one keypress, one turn.
  - `bot.js` — a greedy autopilot that plays the real rules (screenshots, tests).
  - `shots.js` — the four screenshot scenes, played forward, never faked.
  - `main.js` — boot, screens, the one loop.
- `screenshots/` — four real renders of the game (seed 5): the cover encounter, the quest in sight, the changed pass on the way home, and the run's end.
- `vendor/makefun-game.ts` — make.fun's game library, unchanged.

All art is original ASCII drawn in code; no borrowed art, no external assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=itz-alisha&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
