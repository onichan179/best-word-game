// WORDWEAVE — configuration: one small, original word game.
// A 90-second anagram blitz. Rack of 7 letters, type or click to build a word,
// Enter to submit. The twist is the WEAVE: a word that shares a letter with the
// previous word keeps the weave streak alive and raises the multiplier; a word one
// letter longer than the previous one earns a LADDER bonus; one rack letter is GOLD
// (triple value); using all 7 letters is a BINGO worth +50 and +10 seconds.

export const GAME_NAME = 'WORDWEAVE';
export const ROUND_MS = 90_000;
export const RACK_SIZE = 7;
export const MIN_WORD_LEN = 3;
export const MAX_WORD_LEN = 7;
export const BINGO_BONUS = 50;
export const BINGO_TIME_BONUS_MS = 10_000;
export const LADDER_BONUS = 15;
export const THREAD_BONUS = 10;
export const WEAVE_STEP = 0.5;
export const WEAVE_MAX_MULT = 4;
export const MIN_FORMABLE_WORDS = 8;

// Scrabble-style letter values.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// Scrabble-style tile bag counts (98 tiles).
export const LETTER_BAG = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4,
  M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1,
  Y: 2, Z: 1,
};

// Extra points for a word of a given length (on top of its letter values).
export function lengthBonus(len) {
  if (len <= 3) return 0;
  if (len === 4) return 5;
  if (len === 5) return 10;
  if (len === 6) return 15;
  return 25;
}
