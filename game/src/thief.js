// thief.js — the rules of LETTER THIEF: the state, the rack, the scoring,
// and the thief himself. One file, one job: what the game IS, not how it looks.
//
// The twist, in one line: every word you spell feeds the thief — he steals
// your best letter, and your next word must win it back.
//   - 7 rounds, one word per round, a rack of 9 tiles each round.
//   - Round 1 is free. From round 2 the word MUST contain the stolen letter.
//   - The rack is always built around a real word, so a word is always possible.
import { WORDS, LETTER_VALUES, isWord, wordScore, bestLetter } from './words.js';
import { pickFrom, shuffled } from './rng.js';

export const TOTAL_ROUNDS = 7;
export const RACK_SIZE = 9;
export const MIN_WORD = 3;

// Letters the filler draws from, weighted like a Scrabble bag: vowels are common.
const FILLER_POOL = 'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export function newGame(rng) {
  const state = {
    rng,
    phase: 'howto', // howto | play | steal | end
    round: 1,
    score: 0,
    rack: [], // [{ letter, value, picked }]
    picked: [], // rack indexes, in the order the player picked them
    required: null, // the letter the thief demands this round (null in round 1)
    pouch: [], // letters the thief has stolen so far
    history: [], // [{ round, word, points }]
    bestWord: null, // { word, points }
    feedback: { kind: 'info', text: 'Spell a word from the tiles — then press ENTER.' },
    steal: null, // { letter, word, points } while the steal banner shows
  };
  startRound(state);
  return state;
}

// The word the player has built so far, as a string.
export function currentWord(state) {
  return state.picked.map((i) => state.rack[i].letter).join('');
}

// Build a rack of 9 tiles. It is always built around real words from the
// dictionary, and from round 2 it always contains the demanded letter, so the
// player can always answer the thief.
export function buildRack(rng, required) {
  const seedWords = WORDS.filter((w) => w.length >= 3 && w.length <= 5);
  let first;
  if (required) {
    const holding = seedWords.filter((w) => w.includes(required.toLowerCase()));
    first = pickFrom(rng, holding.length ? holding : seedWords);
  } else {
    first = pickFrom(rng, seedWords);
  }
  const second = pickFrom(rng, seedWords.filter((w) => w !== first));
  let letters = shuffled(rng, (first + second).split('')).slice(0, RACK_SIZE);
  while (letters.length < RACK_SIZE) {
    letters.push(FILLER_POOL[Math.floor(rng() * FILLER_POOL.length)]);
  }
  // The dictionary keeps words lowercase; the rack plays in uppercase, so
  // letter values and typed keys match the tiles exactly.
  letters = shuffled(rng, letters.map((l) => l.toUpperCase()));
  // Guarantee the demanded letter is on the rack, even if the seeds missed it.
  if (required && !letters.includes(required)) {
    const swapAt = Math.floor(rng() * letters.length);
    letters[swapAt] = required;
  }
  return letters.map((letter) => ({ letter, value: LETTER_VALUES[letter] ?? 1, picked: false }));
}

export function startRound(state) {
  state.rack = buildRack(state.rng, state.required);
  state.picked = [];
  state.phase = 'play';
  state.steal = null;
  if (state.round === 1) {
    state.feedback = { kind: 'info', text: 'Round 1 is free — spell any word of 3 or more letters.' };
  } else {
    state.feedback = {
      kind: 'info',
      text: `The thief demands the letter ${state.required} — your word MUST use it.`,
    };
  }
}

export function pickTile(state, index) {
  const tile = state.rack[index];
  if (!tile || tile.picked || state.phase !== 'play') return false;
  tile.picked = true;
  state.picked.push(index);
  return true;
}

export function pickLetter(state, letter) {
  const upper = letter.toUpperCase();
  const index = state.rack.findIndex((t) => !t.picked && t.letter === upper);
  if (index === -1) return false;
  return pickTile(state, index);
}

export function unpickTile(state, index) {
  const at = state.picked.indexOf(index);
  if (at === -1) return false;
  state.picked.splice(at, 1);
  state.rack[index].picked = false;
  return true;
}

export function unpickLast(state) {
  const last = state.picked[state.picked.length - 1];
  if (last === undefined) return false;
  return unpickTile(state, last);
}

export function clearPick(state) {
  for (const index of state.picked) state.rack[index].picked = false;
  state.picked = [];
}

export function shuffleRack(state) {
  if (state.phase !== 'play') return;
  const letters = state.rack.map((t) => t.letter);
  clearPick(state);
  state.rack = shuffled(state.rng, letters).map((letter) => ({
    letter,
    value: LETTER_VALUES[letter] ?? 1,
    picked: false,
  }));
  state.feedback = { kind: 'info', text: 'Tiles shuffled — same letters, new order.' };
}

// Submit the word the player built. Returns true when the word was accepted.
export function submitWord(state) {
  if (state.phase !== 'play') return false;
  const word = currentWord(state);
  if (word.length < MIN_WORD) {
    state.feedback = { kind: 'bad', text: 'Too short — words need 3 or more letters.' };
    return false;
  }
  if (state.required && !word.includes(state.required)) {
    state.feedback = {
      kind: 'bad',
      text: `The thief demands the letter ${state.required} — use it in your word!`,
    };
    return false;
  }
  if (!isWord(word)) {
    state.feedback = { kind: 'bad', text: `"${word}" is not in the dictionary — try again.` };
    return false;
  }
  const points = wordScore(word);
  const stolen = bestLetter(word);
  state.score += points;
  state.history.push({ round: state.round, word, points });
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = { word, points };
  state.pouch.push(stolen);
  state.required = stolen;
  state.steal = { letter: stolen, word, points };
  state.phase = 'steal';
  state.feedback = {
    kind: 'good',
    text: `+${points}! The thief stole your ${stolen}.`,
  };
  return true;
}

// After the steal banner, move on: next round, or the results screen.
export function advance(state) {
  if (state.phase !== 'steal') return;
  if (state.round >= TOTAL_ROUNDS) {
    state.phase = 'end';
    state.steal = null;
    return;
  }
  state.round += 1;
  startRound(state);
}

// The rank the player earns from their final score.
export function rankFor(score) {
  if (score >= 140) return { title: 'MASTER THIEF-TAMER', note: 'The thief fears YOU now.' };
  if (score >= 110) return { title: 'WORD SHERIFF', note: 'The thief is in your pocket.' };
  if (score >= 80) return { title: 'CLEVER FOX', note: 'Quick paws, quicker words.' };
  if (score >= 50) return { title: 'APPRENTICE', note: 'The thief let you win this one.' };
  return { title: "THE THIEF'S SNACK", note: 'He ate your letters and your lunch.' };
}
