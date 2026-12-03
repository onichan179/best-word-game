// WORDWEAVE — bootstrap. Loads the dictionary, builds the game, wires input and
// rendering, and runs the 90-second clock. With ?shot=start|play|weave|end in the
// URL it shows one fixed, seeded moment of the game instead (frozen timer), which
// is how the entry's screenshots are taken: scripts/take-shots.mjs opens those
// URLs and waits for window.__shotReady.

import { Dictionary } from './dictionary.js';
import { bindInput } from './input.js';
import { randomSeed } from './random.js';
import { createRenderer } from './render.js';
import { createGame } from './world.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '') || randomSeed();

const dictionary = await Dictionary.load();
const game = createGame(dictionary, seed);
const { render } = createRenderer();
bindInput(game, render);

if (shot && game.applyShot(shot)) {
  render(game);
} else {
  render(game);
}

// The clock: 100 ms ticks while a round is playing.
let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  if (game.state.screen === 'playing' && !game.state.frozen) {
    game.tick(dt);
    render(game);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks the screenshot script reads: the live state, and a flag that the first
// render (including the scripted shot state) has finished.
window.__wordWeave = { game, state: game.state };
window.__shotReady = true;
