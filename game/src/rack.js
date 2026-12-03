// WORDWEAVE — the letter rack. A rack is 7 tiles drawn from a shuffled tile bag.
// After a word is accepted its tiles are replaced with fresh draws, so the rack
// always holds 7 letters. One tile is GOLD (triple value) and is re-picked after
// every accepted word.

import { LETTER_BAG, RACK_SIZE } from './config.js';
import { intBelow, shuffle } from './random.js';

// A fresh shuffled bag of tiles, as an array of letters.
export function freshBag(rng) {
  const bag = [];
  for (const [ch, count] of Object.entries(LETTER_BAG)) {
    for (let i = 0; i < count; i += 1) bag.push(ch);
  }
  return shuffle(rng, bag);
}

// Draw `n` tiles from the bag; reshuffle a fresh bag when it runs out.
export function drawTiles(rng, bag, n) {
  const drawn = [];
  let currentBag = bag;
  for (let i = 0; i < n; i += 1) {
    if (currentBag.length === 0) currentBag = freshBag(rng);
    drawn.push(currentBag.pop());
  }
  return { drawn, bag: currentBag };
}

let nextTileId = 1;

// A tile is one rack slot: a letter, a stable id, and whether it is gold.
export function makeTile(ch) {
  return { id: nextTileId++, ch, gold: false };
}

export function resetTileIds() {
  nextTileId = 1;
}

// Deal a fresh rack of 7 tiles and pick one slot to be gold.
export function dealRack(rng, bag) {
  const { drawn, bag: rest } = drawTiles(rng, bag, RACK_SIZE);
  const rack = drawn.map(makeTile);
  pickGold(rng, rack);
  return { rack, bag: rest };
}

// Pick a random rack slot to be the gold tile (exactly one gold tile).
export function pickGold(rng, rack) {
  for (const tile of rack) tile.gold = false;
  rack[intBelow(rng, rack.length)].gold = true;
  return rack;
}

// The rack's letters as a plain string, in slot order.
export function rackLetters(rack) {
  return rack.map((t) => t.ch).join('');
}

// True when `word` can be built from the rack's letters (each tile once).
export function canForm(word, rack) {
  const counts = new Map();
  for (const tile of rack) counts.set(tile.ch, (counts.get(tile.ch) ?? 0) + 1);
  for (const ch of word) {
    const left = counts.get(ch) ?? 0;
    if (left === 0) return false;
    counts.set(ch, left - 1);
  }
  return true;
}

// The tile ids that spell `word` from this rack, in order (first match wins).
export function tilesFor(word, rack) {
  const used = new Set();
  const ids = [];
  for (const ch of word) {
    const tile = rack.find((t) => t.ch === ch && !used.has(t.id));
    if (!tile) return null;
    used.add(tile.id);
    ids.push(tile.id);
  }
  return ids;
}
