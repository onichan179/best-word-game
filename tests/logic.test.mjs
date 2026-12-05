// WORDWEAVE logic tests (Node's built-in test runner, no install):
//   node --test tests/logic.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Dictionary } from '../game/src/dictionary.js';
import { dealRack, freshBag, canForm, rackLetters, tilesFor } from '../game/src/rack.js';
import { mulberry32 } from '../game/src/random.js';
import { scoreWord, sharesLetter, weaveMultiplier, wordBase } from '../game/src/scoring.js';
import { createGame } from '../game/src/world.js';

const SMALL_DICT = new Dictionary([
  'cat', 'dog', 'word', 'play', 'weave', 'woven', 'weaver', 'weavers', 'wear', 'wave',
  'gear', 'gold', 'low', 'row', 'arc', 'car', 'card', 'care', 'cared',
]);

test('letter values: Q and Z are worth 10, vowels 1', async () => {
  assert.equal(wordBase('QUIZ', null), 10 + 1 + 1 + 10);
  assert.equal(wordBase('CAT', null), 3 + 1 + 1);
});

test('gold letter triples its value', async () => {
  assert.equal(wordBase('CAT', 'C'), 9 + 1 + 1);
  assert.equal(wordBase('CAT', 'A'), 3 + 3 + 1);
});

test('a word sharing a letter weaves the streak and raises the multiplier', async () => {
  assert.equal(sharesLetter('WEAVE', 'PLAY'), true);
  assert.equal(sharesLetter('DOG', 'PLAY'), false);
  assert.equal(weaveMultiplier(0), 1);
  assert.equal(weaveMultiplier(1), 1.5);
  assert.equal(weaveMultiplier(2), 2);
  assert.equal(weaveMultiplier(6), 4); // capped
});

test('scoring: base + length bonus, weave multiplies, ladder adds 15', async () => {
  // PLAY after CAT: no shared letter, streak resets, no ladder (4 vs 3 is +1... wait: 4 == 3+1, ladder!).
  const first = scoreWord('CAT', null, 0, null);
  assert.equal(first.points, 5); // C3+A1+T1, no bonus
  // DOG after CAT: no shared letter, same length — plain 5 (D2+O1+G2).
  const second = scoreWord('DOG', 'CAT', 0, null);
  assert.equal(second.woven, false);
  assert.equal(second.ladder, false);
  assert.equal(second.points, 5);
  // PLAY after DOG: no shared letter, but 4 letters is exactly one longer than
  // 3, so the ladder pays: base 9 (P3+L1+A1+Y4) + 5 + 15 = 29.
  const third = scoreWord('PLAY', 'DOG', 0, null);
  assert.equal(third.ladder, true);
  assert.equal(third.woven, false);
  assert.equal(third.points, 29);
});

test('scoring: a woven word multiplies base+length, bingo adds 50', async () => {
  const woven = scoreWord('WEAVE', 'WAVE', 1, null);
  assert.equal(woven.woven, true);
  assert.equal(woven.streak, 2);
  assert.equal(woven.mult, 2);
  const bingo = scoreWord('WEAVER', 'WEAVE', 0, null);
  assert.equal(bingo.bingo, false); // 6 letters, not a bingo
  const seven = scoreWord('WEAVERS', 'WEAVE', 0, null);
  assert.equal(seven.bingo, true);
});

test('scoring: sharing two or more letters pays DOUBLE THREAD +10', async () => {
  // WAVE after WEAR shares W, A and E: double thread.
  const thread = scoreWord('WAVE', 'WEAR', 0, null);
  assert.equal(thread.woven, true);
  assert.deepEqual(thread.shared, ['W', 'A', 'E']);
  assert.equal(thread.doubleThread, true);
  assert.equal(thread.threadBonus, 10);
  // base 10 + length 5 = 15, x1.5 -> 23 (weave +8), +10 thread = 33.
  assert.equal(thread.points, 33);
  // GOLD after PLAY shares only L: woven, but no double thread.
  const single = scoreWord('GOLD', 'PLAY', 0, null);
  assert.equal(single.woven, true);
  assert.deepEqual(single.shared, ['L']);
  assert.equal(single.doubleThread, false);
  assert.equal(single.threadBonus, 0);
  assert.equal(single.points, 17);
});

test('game: score breakdown and best chain accumulate as words are found', async () => {
  const game = createGame(SMALL_DICT, 7);
  game.startRound();
  game.state.rack = ['W', 'E', 'A', 'R', 'X', 'X', 'X'].map((ch, i) => ({ id: 400 + i, ch, gold: false }));
  for (const ch of 'WEAR') game.selectLetter(ch);
  assert.equal(game.submitWord().ok, true);
  assert.deepEqual(game.state.breakdown, { base: 12, weave: 0, ladder: 0, bingo: 0, thread: 0 });
  game.state.rack = ['W', 'A', 'V', 'E', 'X', 'X', 'X'].map((ch, i) => ({ id: 500 + i, ch, gold: false }));
  for (const ch of 'WAVE') game.selectLetter(ch);
  const res = game.submitWord();
  assert.equal(res.ok, true);
  assert.equal(res.doubleThread, true);
  assert.deepEqual(game.state.breakdown, { base: 27, weave: 8, ladder: 0, bingo: 0, thread: 10 });
  assert.equal(game.state.score, 45);
  assert.deepEqual(game.state.bestChain, ['WEAR', 'WAVE']);
});

test('rack: 7 tiles, one gold, letters can form words', async () => {
  const rng = mulberry32(42);
  const { rack } = dealRack(rng, freshBag(rng));
  assert.equal(rack.length, 7);
  assert.equal(rack.filter((t) => t.gold).length, 1);
  assert.equal(rackLetters(rack).length, 7);
});

test('canForm respects each tile used once', async () => {
  const rack = [{ id: 1, ch: 'C' }, { id: 2, ch: 'A' }, { id: 3, ch: 'T' }];
  assert.equal(canForm('CAT', rack), true);
  assert.equal(canForm('CATT', rack), false);
  assert.equal(canForm('DOG', rack), false);
  assert.deepEqual(tilesFor('CAT', rack), [1, 2, 3]);
  assert.equal(tilesFor('DOG', rack), null);
});

test('dictionary: lookup, length limits, formable words from a rack', async () => {
  assert.equal(SMALL_DICT.isWord('weave'), true);
  assert.equal(SMALL_DICT.isWord('WEAVE'), true);
  assert.equal(SMALL_DICT.isWord('xyz'), false);
  assert.equal(SMALL_DICT.isWord('ab'), false); // too short
  assert.equal(SMALL_DICT.isWord('weavers'), true); // 7 letters, listed
  assert.equal(SMALL_DICT.isWord('weaves'), false); // not listed
  const rack = ['W', 'E', 'A', 'V', 'E', 'R', 'G'].map((ch, i) => ({ id: i + 1, ch }));
  const formable = SMALL_DICT.formableFrom(rack);
  for (const w of ['weave', 'weaver', 'wear', 'wave', 'gear']) {
    assert.ok(formable.includes(w), `expected ${w} formable`);
  }
});

test('game: a full round — start, submit, score, replace tiles, time out', async () => {
  const game = createGame(SMALL_DICT, 7);
  game.startRound();
  assert.equal(game.state.screen, 'playing');
  assert.equal(game.state.rack.length, 7);
  // Force a rack that spells CAT so the round is deterministic (no gold tile,
  // so CAT scores its plain 5: C3+A1+T1).
  game.state.rack = ['C', 'A', 'T', 'D', 'O', 'G', 'X'].map((ch, i) => ({ id: 100 + i, ch, gold: false }));
  game.selectLetter('C');
  game.selectLetter('A');
  game.selectLetter('T');
  assert.equal(game.currentWord(), 'CAT');
  const res = game.submitWord();
  assert.equal(res.ok, true);
  assert.equal(game.state.score, 5);
  assert.equal(game.state.words, 1);
  assert.equal(game.state.rack.length, 7); // tiles replaced
  assert.equal(game.state.current.length, 0);
  // Duplicate is refused.
  game.state.rack = ['C', 'A', 'T', 'D', 'O', 'G', 'X'].map((ch, i) => ({ id: 200 + i, ch, gold: false }));
  game.selectLetter('C');
  game.selectLetter('A');
  game.selectLetter('T');
  assert.equal(game.submitWord().ok, false);
  // Not-a-word is refused.
  game.clearCurrent();
  game.selectLetter('X');
  game.selectLetter('D');
  game.selectLetter('G');
  assert.equal(game.submitWord().ok, false);
  // Time out ends the round.
  game.tick(90_000);
  assert.equal(game.state.screen, 'over');
  assert.equal(game.state.timeLeftMs, 0);
});

test('game: bingo uses all 7 letters, adds 50 and +10 seconds', async () => {
  const game = createGame(SMALL_DICT, 7);
  game.startRound();
  game.state.rack = ['W', 'E', 'A', 'V', 'E', 'R', 'S'].map((ch, i) => ({ id: 300 + i, ch, gold: false }));
  for (const ch of 'WEAVERS') game.selectLetter(ch);
  assert.equal(game.currentWord(), 'WEAVERS');
  const before = game.state.timeLeftMs;
  const res = game.submitWord();
  assert.equal(res.ok, true);
  assert.equal(res.bingo, true);
  assert.equal(game.state.timeLeftMs, before + 10_000);
});

test('game: scripted shot states are deterministic and readable', async () => {
  for (const shot of ['start', 'play', 'weave', 'end']) {
    const game = createGame(SMALL_DICT, 7);
    assert.equal(game.applyShot(shot), true);
    assert.equal(game.state.frozen, true);
  }
  const play = createGame(SMALL_DICT, 7);
  play.applyShot('play');
  assert.equal(play.currentWord(), 'WEAVE');
  assert.equal(play.state.score, 128);
  const weave = createGame(SMALL_DICT, 7);
  weave.applyShot('weave');
  assert.equal(weave.currentWord(), 'GEAR');
  assert.equal(weave.state.streak, 3);
  const end = createGame(SMALL_DICT, 7);
  end.applyShot('end');
  assert.equal(end.state.screen, 'over');
  assert.equal(end.state.score, 486);
});
