// WORDWEAVE — the game state machine. Pure logic, no DOM: it owns the screen,
// the rack, the timer, the score and every rule, and render.js draws it.
// A round lasts 90 seconds. Words are built from the rack (each tile once) and
// submitted with Enter; accepted words score, replace their tiles with fresh
// draws, and keep the weave going when they share a letter with the last word.

import {
  BINGO_TIME_BONUS_MS, MAX_WORD_LEN, MIN_FORMABLE_WORDS, MIN_WORD_LEN,
  RACK_SIZE, ROUND_MS,
} from './config.js';
import { mulberry32 } from './random.js';
import { dealRack, drawTiles, freshBag, makeTile, pickGold, rackLetters, tilesFor } from './rack.js';
import { scoreWord } from './scoring.js';

export function createGame(dictionary, seed) {
  const rng = mulberry32(seed);
  const game = {
    dictionary,
    rng,
    seed,
    screen: 'menu', // menu | playing | over
    rack: [],
    bag: [],
    current: [], // selected tile ids, in order
    found: [], // { word, points, tags } newest last
    foundSet: new Set(),
    score: 0,
    bestWord: null,
    bestPoints: 0,
    streak: 0,
    bestStreak: 0,
    prevWord: null,
    breakdown: { base: 0, weave: 0, ladder: 0, bingo: 0, thread: 0 },
    bestChain: [], // the words of the longest weave streak, in order
    chain: [], // the words of the current weave streak, in order
    timeLeftMs: ROUND_MS,
    message: null, // { text, kind } — kind: good | bad | info
    words: 0,
    lettersUsed: 0,
    overReason: null,
    frozen: false, // screenshots freeze the timer
  };

  function say(text, kind = 'info') {
    game.message = { text, kind };
  }

  // Deal a rack that can actually make words (at least 8 formable ones).
  function dealPlayableRack() {
    for (let tries = 0; tries < 40; tries += 1) {
      const { rack, bag } = dealRack(game.rng, game.bag);
      const formable = dictionary.formableFrom(rack);
      if (formable.length >= MIN_FORMABLE_WORDS) {
        game.rack = rack;
        game.bag = bag;
        game.formableCount = formable.length;
        return;
      }
      // Not enough words: put the tiles back and try again.
      game.bag = game.bag.concat(rack.map((t) => t.ch));
    }
    const { rack, bag } = dealRack(game.rng, game.bag);
    game.rack = rack;
    game.bag = bag;
    game.formableCount = dictionary.formableFrom(rack).length;
  }

  function startRound() {
    game.bag = freshBag(game.rng);
    game.screen = 'playing';
    game.score = 0;
    game.found = [];
    game.foundSet = new Set();
    game.bestWord = null;
    game.bestPoints = 0;
    game.streak = 0;
    game.bestStreak = 0;
    game.prevWord = null;
    game.breakdown = { base: 0, weave: 0, ladder: 0, bingo: 0, thread: 0 };
    game.bestChain = [];
    game.chain = [];
    game.words = 0;
    game.lettersUsed = 0;
    game.current = [];
    game.timeLeftMs = ROUND_MS;
    game.overReason = null;
    dealPlayableRack();
    say('Build a word — type or click the tiles!', 'info');
  }

  function currentWord() {
    return game.current
      .map((id) => game.rack.find((t) => t.id === id)?.ch ?? '')
      .join('');
  }

  function goldLetter() {
    return game.rack.find((t) => t.gold)?.ch ?? null;
  }

  function selectTile(id) {
    if (game.screen !== 'playing') return;
    if (game.current.includes(id)) return;
    if (game.current.length >= MAX_WORD_LEN) return;
    const tile = game.rack.find((t) => t.id === id);
    if (!tile) return;
    game.current.push(id);
  }

  function selectLetter(ch) {
    if (game.screen !== 'playing') return;
    const tile = game.rack.find((t) => t.ch === ch && !game.current.includes(t.id));
    if (tile) game.current.push(tile.id);
  }

  function unselectLast() {
    game.current.pop();
  }

  function clearCurrent() {
    game.current = [];
  }

  function submitWord() {
    if (game.screen !== 'playing') return { ok: false, reason: 'not-playing' };
    const word = currentWord();
    if (word.length < MIN_WORD_LEN) {
      say(`"${word || '…'}" is too short — words need ${MIN_WORD_LEN}+ letters.`, 'bad');
      return { ok: false, reason: 'too-short' };
    }
    if (!dictionary.isWord(word.toLowerCase())) {
      say(`"${word}" is not in the dictionary.`, 'bad');
      return { ok: false, reason: 'not-a-word' };
    }
    if (game.foundSet.has(word)) {
      say(`"${word}" was already found — try a new one!`, 'bad');
      return { ok: false, reason: 'duplicate' };
    }
    const result = scoreWord(word, game.prevWord, game.streak, goldLetter());
    game.score += result.points;
    game.words += 1;
    game.lettersUsed += word.length;
    game.streak = result.streak;
    if (result.streak > game.bestStreak) game.bestStreak = result.streak;
    // Track where the points came from, and the weave chain itself.
    game.breakdown.base += result.base + result.lenBonus;
    game.breakdown.weave += result.weaveBonus;
    if (result.ladder) game.breakdown.ladder += 15;
    if (result.bingo) game.breakdown.bingo += 50;
    if (result.doubleThread) game.breakdown.thread += result.threadBonus;
    game.chain = result.woven ? [...game.chain, word] : [word];
    if (game.chain.length > game.bestChain.length) game.bestChain = [...game.chain];
    game.prevWord = word;
    if (result.points > game.bestPoints) {
      game.bestPoints = result.points;
      game.bestWord = word;
    }
    const tags = [];
    if (result.woven) tags.push(`WEAVE x${result.mult}`);
    if (result.doubleThread) tags.push('DOUBLE THREAD +10');
    if (result.ladder) tags.push(`LADDER +15`);
    if (result.bingo) tags.push('BINGO +50');
    if (result.goldUsed) tags.push('GOLD x3');
    game.found.push({ word, points: result.points, tags });
    game.foundSet.add(word);
    if (result.bingo) {
      game.timeLeftMs += BINGO_TIME_BONUS_MS;
      say(`BINGO! "${word}" uses all 7 letters: +${result.points} and +10s!`, 'good');
    } else if (result.woven && result.ladder) {
      say(`Woven + ladder! "${word}" scores ${result.points}.`, 'good');
    } else if (result.woven) {
      const thread = result.doubleThread ? ' Double thread — two shared letters, +10!' : '';
      say(`Woven! "${word}" shares ${result.shared.join(', ')} — streak x${result.mult}. +${result.points}${thread}`, 'good');
    } else if (result.ladder) {
      say(`Ladder! "${word}" is one longer — +${result.points}.`, 'good');
    } else {
      say(`"${word}" scores ${result.points}.`, 'good');
    }
    // Replace the used tiles with fresh draws and pick a new gold tile.
    const usedIds = new Set(game.current);
    const fresh = drawTiles(game.rng, game.bag, usedIds.size);
    game.bag = fresh.bag;
    let freshIdx = 0;
    game.rack = game.rack.map((tile) => {
      if (!usedIds.has(tile.id)) return tile;
      return makeTile(fresh.drawn[freshIdx++]);
    });
    pickGold(game.rng, game.rack);
    game.current = [];
    return { ok: true, ...result };
  }

  function tick(dtMs) {
    if (game.screen !== 'playing' || game.frozen) return;
    game.timeLeftMs -= dtMs;
    if (game.timeLeftMs <= 0) {
      game.timeLeftMs = 0;
      endRound('time');
    }
  }

  function endRound(reason) {
    game.screen = 'over';
    game.overReason = reason;
    game.current = [];
  }

  function toMenu() {
    game.screen = 'menu';
    game.current = [];
  }

  // --- scripted states for the screenshots (?shot=...) ---
  // Each one is a fixed, readable moment of the game, seeded so it replays.
  function applyShot(shot) {
    game.frozen = true;
    if (shot === 'start') {
      game.screen = 'menu';
      game.bag = freshBag(game.rng);
      const { rack } = dealRack(game.rng, game.bag);
      game.rack = rack;
      say('Build a word — type or click the tiles!', 'info');
      return true;
    }
    if (shot === 'play' || shot === 'weave') {
      startRound();
      // A fixed rack that spells the words this shot shows.
      const letters = shot === 'weave' ? 'WEAVERG' : 'WEAVERD';
      game.rack = letters.split('').map((ch) => makeTile(ch));
      game.rack[2].gold = true;
      if (shot === 'play') {
        game.score = 128;
        game.words = 4;
        game.timeLeftMs = 47_000;
        game.streak = 1;
        game.bestStreak = 1;
        game.prevWord = 'PLAY';
        game.bestWord = 'WORD';
        game.bestPoints = 42;
        game.found = [
          { word: 'PLAY', points: 24, tags: [] },
          { word: 'WORD', points: 42, tags: ['LADDER +15'] },
          { word: 'LOW', points: 18, tags: [] },
          { word: 'ROW', points: 22, tags: ['WEAVE x1.5'] },
        ];
        game.breakdown = { base: 93, weave: 10, ladder: 15, bingo: 0, thread: 10 };
        game.bestChain = ['LOW', 'ROW'];
        game.chain = ['LOW', 'ROW'];
        game.foundSet = new Set(game.found.map((f) => f.word));
        game.current = tilesFor('WEAVE', game.rack) ?? [];
        say('Woven! "ROW" shares a letter — streak x1.5. +22', 'good');
      } else {
        game.score = 342;
        game.words = 7;
        game.timeLeftMs = 31_000;
        game.streak = 3;
        game.bestStreak = 3;
        game.prevWord = 'WEAVE';
        game.bestWord = 'WEAVER';
        game.bestPoints = 86;
        game.found = [
          { word: 'WEAR', points: 26, tags: [] },
          { word: 'WAVE', points: 38, tags: ['WEAVE x1.5', 'DOUBLE THREAD +10'] },
          { word: 'WEAVE', points: 64, tags: ['WEAVE x2', 'GOLD x3', 'DOUBLE THREAD +10'] },
          { word: 'WEAVER', points: 86, tags: ['WEAVE x2.5', 'LADDER +15', 'DOUBLE THREAD +10'] },
        ];
        game.breakdown = { base: 190, weave: 82, ladder: 30, bingo: 0, thread: 40 };
        game.bestChain = ['WEAR', 'WAVE', 'WEAVE', 'WEAVER'];
        game.chain = ['WEAR', 'WAVE', 'WEAVE', 'WEAVER'];
        game.foundSet = new Set(game.found.map((f) => f.word));
        game.current = tilesFor('GEAR', game.rack) ?? [];
        say('Woven! "WEAVER" shares 4 letters — double thread! +86', 'good');
      }
      return true;
    }
    if (shot === 'end') {
      startRound();
      game.score = 486;
      game.words = 12;
      game.lettersUsed = 51;
      game.bestStreak = 3;
      game.bestWord = 'WEAVER';
      game.bestPoints = 86;
      game.timeLeftMs = 0;
      game.found = [
        { word: 'WEAR', points: 26, tags: [] },
        { word: 'WAVE', points: 38, tags: ['WEAVE x1.5', 'DOUBLE THREAD +10'] },
        { word: 'WEAVE', points: 64, tags: ['WEAVE x2', 'GOLD x3', 'DOUBLE THREAD +10'] },
        { word: 'WEAVER', points: 86, tags: ['WEAVE x2.5', 'LADDER +15', 'DOUBLE THREAD +10'] },
        { word: 'GOLD', points: 34, tags: [] },
        { word: 'GEAR', points: 29, tags: ['WEAVE x1.5'] },
      ];
      game.breakdown = { base: 290, weave: 116, ladder: 30, bingo: 0, thread: 50 };
      game.bestChain = ['WEAR', 'WAVE', 'WEAVE', 'WEAVER'];
      game.chain = [];
      game.foundSet = new Set(game.found.map((f) => f.word));
      endRound('time');
      return true;
    }
    return false;
  }

  return {
    state: game,
    startRound,
    selectTile,
    selectLetter,
    unselectLast,
    clearCurrent,
    submitWord,
    tick,
    endRound,
    toMenu,
    applyShot,
    currentWord,
    rackLetters: () => rackLetters(game.rack),
  };
}

export { RACK_SIZE };
