// shots.js — deterministic scenes for screenshots: ?shot=howto|play|steal|end
// with &seed=N. Every scene is built by playing the real game with a seeded
// RNG, so the screenshots are true renders of the app, reproducible from the
// URL alone.
import { mulberry32 } from './rng.js';
import { newGame, startRound, submitWord, pickLetter, currentWord } from './thief.js';
import { WORDS } from './words.js';

// A word the current rack can spell, honoring the thief's demanded letter.
function findSpellableWord(state, rng) {
  const counts = {};
  for (const t of state.rack) counts[t.letter] = (counts[t.letter] ?? 0) + 1;
  const canSpell = (word) => {
    const need = {};
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) return false;
    }
    if (state.required && !word.toUpperCase().includes(state.required)) return false;
    return true;
  };
  const candidates = WORDS.filter((w) => w.length >= 4 && w.length <= 6 && canSpell(w));
  if (!candidates.length) return null;
  return candidates[Math.floor(rng() * candidates.length)];
}

// Play one round for real: pick a spellable word, submit it.
function playOneRound(state, rng) {
  const word = findSpellableWord(state, rng);
  if (!word) return false;
  for (const ch of word.toUpperCase()) pickLetter(state, ch);
  if (currentWord(state).toUpperCase() !== word.toUpperCase()) return false;
  return submitWord(state);
}

// Move past the steal banner: next round, or the results screen.
function advanceRound(state) {
  if (state.phase !== 'steal') return false;
  if (state.round >= 7) {
    state.phase = 'end';
    state.steal = null;
  } else {
    state.round += 1;
    startRound(state);
  }
  return true;
}

export function applyShot(shot, seed) {
  const rng = mulberry32(seed);
  const state = newGame(rng);

  if (shot === 'howto') {
    state.phase = 'howto';
    return state;
  }

  // Every other scene plays the first two rounds for real.
  state.phase = 'play';
  for (let r = 0; r < 2; r++) {
    if (!playOneRound(state, rng)) break;
    advanceRound(state);
  }

  if (shot === 'play') {
    // Round 3 in progress: a word half-built, so the display shows a word
    // being formed, with feedback to match. Prefer a 5-6 letter word so the
    // partial word is genuinely unfinished.
    let word = null;
    for (let i = 0; i < 10 && !word; i++) {
      const cand = findSpellableWord(state, rng);
      if (cand && cand.length >= 5) word = cand;
    }
    if (!word) word = findSpellableWord(state, rng);
    if (word) {
      const partial = word.toUpperCase().slice(0, 4);
      for (const ch of partial) pickLetter(state, ch);
      state.feedback = {
        kind: 'info',
        text: `${partial} — ${partial.length} letters so far. Finish it for a bigger score!`,
      };
    }
    state.phase = 'play';
    return state;
  }

  if (shot === 'steal') {
    // Round 3: submit a word and freeze on the steal banner.
    const word = findSpellableWord(state, rng);
    if (word) {
      for (const ch of word.toUpperCase()) pickLetter(state, ch);
      submitWord(state);
    }
    return state;
  }

  if (shot === 'end') {
    // Play the game out to the results screen.
    let guard = 0;
    while (state.phase !== 'end' && guard < 20) {
      guard += 1;
      if (state.phase === 'play') {
        if (!playOneRound(state, rng)) break;
      } else if (state.phase === 'steal') {
        advanceRound(state);
      } else {
        break;
      }
    }
    return state;
  }

  state.phase = 'howto';
  return state;
}
