// WORDWEAVE — pure scoring. No DOM, no I/O, so the tests can import this file
// in Node and check every bonus by hand.
//
// A submitted word scores:
//   base    = sum of its letter values (the GOLD rack letter counts triple)
//   + length bonus (longer words pay more)
//   x weave multiplier: 1 + 0.5 per weave-streak step, when the word shares a
//     letter with the previous accepted word (the "thread" that weaves words
//     together). A word with no shared letter breaks the streak.
//   + LADDER +15 when the word is exactly one letter longer than the previous.
//   + BINGO +50 (and +10 seconds, handled by world.js) when all 7 rack letters
//     are used in one word.

import { BINGO_BONUS, LADDER_BONUS, LETTER_VALUES, WEAVE_MAX_MULT, WEAVE_STEP, lengthBonus } from './config.js';

export function letterValue(ch) {
  return LETTER_VALUES[ch] ?? 0;
}

// The letter values of a word, with the gold letter tripled when it is used.
export function wordBase(word, goldLetter) {
  let base = 0;
  for (const ch of word) {
    base += ch === goldLetter ? letterValue(ch) * 3 : letterValue(ch);
  }
  return base;
}

// True when the two words share at least one letter (the weave thread).
export function sharesLetter(a, b) {
  const letters = new Set(b);
  for (const ch of a) {
    if (letters.has(ch)) return true;
  }
  return false;
}

// The weave multiplier for a streak of `streak` woven words in a row.
export function weaveMultiplier(streak) {
  return Math.min(1 + streak * WEAVE_STEP, WEAVE_MAX_MULT);
}

// Score one accepted word. `prev` is the previous accepted word (or null).
// Returns the points plus a breakdown the UI shows as feedback tags.
export function scoreWord(word, prev, streak, goldLetter) {
  const woven = prev !== null && sharesLetter(word, prev);
  const nextStreak = woven ? streak + 1 : 0;
  const base = wordBase(word, goldLetter);
  const lenBonus = lengthBonus(word.length);
  const ladder = prev !== null && word.length === prev.length + 1;
  const bingo = word.length >= 7;
  const mult = weaveMultiplier(nextStreak);
  const subtotal = base + lenBonus;
  const points = Math.round(subtotal * mult)
    + (ladder ? LADDER_BONUS : 0)
    + (bingo ? BINGO_BONUS : 0);
  return {
    points,
    base,
    lenBonus,
    mult,
    streak: nextStreak,
    woven,
    ladder,
    bingo,
    goldUsed: goldLetter !== null && word.includes(goldLetter),
  };
}
