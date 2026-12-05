# best-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/onichan179/best-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/onichan179/best-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

WORDWEAVE — a 90-second anagram blitz with a twist: weave your words together. Build words from a 7-letter rack by typing or clicking tiles; a word that shares a letter with your last word keeps the weave streak alive and raises the multiplier (x1.5, x2, x2.5…), a word sharing TWO letters earns DOUBLE THREAD +10, a word one letter longer than the last earns LADDER +15, the gold tile is worth triple, and using all 7 tiles is a BINGO worth +50 and +10 seconds. The live WEAVE CHAIN strip shows your chain with the shared letters lit up, the menu shows the weave worked out as tiles, and the end screen breaks down exactly where the points came from. Used tiles are replaced with fresh letters, so the rack never runs dry. Runs offline in a desktop browser from static files — no install, no network.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and press START WEAVING. Keyboard: type letters, Enter to submit, Backspace to undo, Esc to clear, R to restart. Mouse: click the tiles.

## Test it

```sh
node --test tests/logic.test.mjs
node scripts/take-shots.mjs   # retakes the 4 screenshots in screenshots/
```

## Files

- `game/` — the game itself (static files, no build step): `index.html`, `src/style.css`, and the modules `config.js`, `dictionary.js` (+ `words.txt`, 1,581 common English words), `input.js`, `main.js`, `random.js`, `rack.js`, `render.js`, `scoring.js`, `world.js`.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders of the game: how-to-play, a round in progress, a weave streak, and the end of a round.
- `tests/logic.test.mjs` — scoring, rack, dictionary and full-round tests.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6d7rxyjh&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
