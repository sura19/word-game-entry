# LETTER THIEF — make.fun entry

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sura19/word-game-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sura19/word-game-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Spell a word. Lose a letter. Steal it back.**

LETTER THIEF is a small, complete word game with one twist: every word you
spell feeds the thief. He steals your highest-value letter, and your next
word must win it back. 7 rounds, a rack of 9 tiles each round, 2,788 words in
the dictionary — and a thief who never forgets.

## How to play

1. Click tiles (or type letters) to spell a word of 3 or more letters.
2. Press ENTER to submit. Real words only — the dictionary decides.
3. The thief steals your best letter. It goes in his pouch.
4. Your next word MUST use the stolen letter. 7 rounds — outsmart him!

Long words score more: letter values plus a length bonus. The rack is always
built around real words, so a word is always possible — even the one the thief
demands.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network, no build step. Keyboard: type letters, ENTER submits,
BACKSPACE undoes, S shuffles, ESC clears.

Deterministic screenshot scenes: `?shot=howto|play|steal|end&seed=N`.

## Files

- `game/` — the game: `index.html`, `style.css`, `src/` (one file, one job:
  `rng.js`, `words.js`, `thief.js`, `render.js`, `input.js`, `shots.js`,
  `main.js`)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  dossier library (`vendor/makefun-game.ts`, unchanged)
- `screenshots/` — 4 real renders of the game in a browser
