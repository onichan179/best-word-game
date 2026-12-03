// WORDWEAVE — the dictionary. The full word list lives in words.txt beside this
// file (11,950 common English words, 3-7 letters, one per line) and is fetched
// when the game is served; a small built-in list below is only a fallback so the
// game still plays when opened straight from disk (file://), where fetch is blocked.

import { MAX_WORD_LEN, MIN_WORD_LEN } from './config.js';
import { canForm } from './rack.js';

// A small fallback list (common words I wrote for this game) for file:// opens.
export const FALLBACK_WORDS = [
  'cat', 'dog', 'sun', 'run', 'fun', 'top', 'hat', 'red', 'big', 'car',
  'bus', 'cup', 'egg', 'fox', 'hen', 'ice', 'jam', 'key', 'lip', 'map',
  'net', 'owl', 'pen', 'rat', 'sea', 'tea', 'van', 'web', 'yak', 'zip',
  'game', 'word', 'play', 'love', 'time', 'fire', 'wind', 'star', 'moon',
  'gold', 'fast', 'slow', 'jump', 'fish', 'bird', 'tree', 'rock', 'sand',
  'wave', 'song', 'book', 'door', 'king', 'queen', 'happy', 'light', 'dream',
  'music', 'water', 'earth', 'heart', 'smile', 'dance', 'brave', 'quiet',
  'weave', 'woven', 'weaver', 'thread', 'letter', 'puzzle', 'golden', 'silver',
  'planet', 'garden', 'market', 'travel', 'friend', 'family', 'summer', 'winter',
  'spring', 'autumn', 'morning', 'evening', 'rainbow', 'thunder', 'journey',
];

export class Dictionary {
  constructor(words) {
    this.words = new Set(words);
  }

  static async load() {
    try {
      const res = await fetch('./src/words.txt');
      if (!res.ok) throw new Error(`words.txt: HTTP ${res.status}`);
      const text = await res.text();
      const words = text.split('\n').map((w) => w.trim()).filter(Boolean);
      if (words.length < 1000) throw new Error('words.txt too short');
      return new Dictionary(words);
    } catch {
      return new Dictionary(FALLBACK_WORDS);
    }
  }

  get size() {
    return this.words.size;
  }

  isWord(word) {
    if (word.length < MIN_WORD_LEN || word.length > MAX_WORD_LEN) return false;
    return this.words.has(word.toLowerCase());
  }

  // Every dictionary word buildable from this rack (each tile once).
  formableFrom(rack) {
    const out = [];
    for (const word of this.words) {
      if (word.length >= MIN_WORD_LEN && canForm(word.toUpperCase(), rack)) out.push(word);
    }
    return out.sort((a, b) => b.length - a.length || a.localeCompare(b));
  }
}
