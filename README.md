[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ardanfthllh/build-a-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ardanfthllh/build-a-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Wordbrew — Brew Potions from Letters

A 90-second word game with a twist: **every word you brew becomes a potion**.
Spell words from seven letter tiles, brew them in the cauldron, and chain brews
into a combo multiplier. Brew with **all 7 tiles at once** and you cook a
**Golden Elixir** — +50 points and a fresh rack.

## How to play

1. Click tiles or type letters to spell a word (3 letters or more).
2. Press **ENTER** or **BREW** to brew it. Real words score; made-up words
   **FIZZLE** and break your combo.
3. Brew word after word to grow your combo multiplier.
4. Press **R** to swap your rack for fresh letters (−5 pts).
5. The round lasts 90 seconds — brew as many potions as you can.

## Controls

| Key | Action |
| --- | --- |
| A–Z | Type letters |
| ENTER | Brew the word |
| BACKSPACE | Take the last letter back |
| R | Refill the rack (−5 pts) |
| P / Esc | Pause |
| SPACE / click | Start, restart |

## Scoring

- Each letter is worth its tile value (rare letters like Q, Z, J, X are worth more).
- Longer words earn a length bonus (4 letters +3, 5 letters +6, 6 letters +12,
  7 letters +20).
- Each brew in a row adds +10% to the next brew's points.
- A Golden Elixir (all 7 tiles in one word) is worth +50 points on top.

## Play it

No install, no network — just static files under `game/`:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged with `?shot=start|play|end&seed=7` (see `shots.json`).

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot and the game loop
- `game/src/world.js` — the rules: rack, brewing, scoring, the clock
- `game/src/words.js` — the dictionary the cauldron knows
- `game/src/render.js` — everything drawn on the canvas
- `game/src/layout.js` — where everything sits on the screen
- `game/src/input.js` — keyboard and mouse
- `game/src/random.js` — the seeded random number generator
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/config.js` — the tuning numbers
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library

## License

MIT — see [LICENSE](LICENSE).
