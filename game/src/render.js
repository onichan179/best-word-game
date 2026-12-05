// WORDWEAVE — draws the game state into the DOM. render() is called after every
// move; it never owns rules, it only shows what world.js decided.

import { ROUND_MS } from './config.js';
import { letterValue } from './scoring.js';
import { sharedLetters, weaveMultiplier } from './scoring.js';

const $ = (id) => document.getElementById(id);

function fmtTime(ms) {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function foundItemHTML(entry) {
  const tags = (entry.tags ?? []).map((t) => `<span class="tag">${t}</span>`).join('');
  return `<li>${entry.word}<span class="pts">+${entry.points}</span>${tags}</li>`;
}

// The live weave chain: the last few found words, joined with arrows, the
// letters each word shares with the one before it lit up in thread gold.
function chainHTML(found) {
  const tail = found.slice(-4);
  if (tail.length === 0) return '<span class="chain-empty">No weave yet — your first word sets the thread.</span>';
  return tail.map((entry, i) => {
    if (i === 0) return `<span class="chain-word">${entry.word}</span>`;
    const shared = new Set(sharedLetters(entry.word, tail[i - 1].word));
    const letters = [...entry.word].map((ch) => `<span class="${shared.has(ch) ? 'tl' : ''}">${ch}</span>`).join('');
    return `<span class="chain-arrow">→</span><span class="chain-word">${letters}</span>`;
  }).join('');
}

export function createRenderer() {
  const rackEl = $('rack');
  const foundListEl = $('found-list');

  function render(game) {
    const s = game.state;
    $('hud-score').textContent = String(s.score);
    $('hud-best').textContent = s.bestWord ? `${s.bestWord} (+${s.bestPoints})` : '—';
    $('hud-time').textContent = fmtTime(s.timeLeftMs);
    document.querySelector('.hud-box.timer').classList.toggle('low', s.timeLeftMs <= 10_000 && s.screen === 'playing');
    $('timer-fill').style.width = `${Math.max(0, (s.timeLeftMs / ROUND_MS) * 100)}%`;
    $('timer-fill').classList.toggle('low', s.timeLeftMs <= 10_000);

    $('screen-menu').hidden = s.screen !== 'menu';
    $('screen-play').hidden = s.screen !== 'playing';
    $('screen-over').hidden = s.screen !== 'over';

    if (s.screen === 'menu') {
      let best = null;
      try { best = JSON.parse(localStorage.getItem('wordweave-best') ?? 'null'); } catch { /* no storage */ }
      $('menu-best').textContent = best ? `Your best score: ${best.score} — best word ${best.word}` : '';
      return;
    }

    if (s.screen === 'playing') {
      // Message + current word.
      const msg = $('message');
      msg.textContent = s.message?.text ?? '';
      msg.className = `message ${s.message?.kind ?? 'info'}`;
      const cw = $('current-word');
      const word = game.currentWord();
      if (word === '') {
        cw.innerHTML = '<span class="placeholder">your word…</span>';
      } else {
        const gold = s.rack.find((t) => t.gold)?.ch ?? null;
        cw.innerHTML = [...word].map((ch) => `<span class="cw-letter${ch === gold ? ' gold' : ''}">${ch}</span>`).join('');
      }
      // Rack tiles.
      rackEl.innerHTML = '';
      for (const tile of s.rack) {
        const btn = document.createElement('button');
        btn.className = `tile${s.current.includes(tile.id) ? ' used' : ''}${tile.gold ? ' gold' : ''}`;
        btn.dataset.tileId = String(tile.id);
        btn.setAttribute('aria-label', `letter ${tile.ch}${tile.gold ? ', gold, triple value' : ''}`);
        btn.innerHTML = `${tile.ch}<span class="tile-val">${letterValue(tile.ch)}</span>`;
        rackEl.appendChild(btn);
      }
      // Streak.
      const streakEl = $('streak');
      streakEl.textContent = `×${weaveMultiplier(s.streak)}`;
      streakEl.classList.toggle('hot', s.streak >= 3);
      $('streak-note').textContent = s.streak > 0
        ? `${s.streak} woven in a row — share a letter to keep it`
        : 'share a letter to weave';
      // Found words + the live weave chain.
      $('found-count').textContent = String(s.found.length);
      $('found-empty').hidden = s.found.length > 0;
      foundListEl.innerHTML = [...s.found].reverse().map(foundItemHTML).join('');
      $('chain-strip').innerHTML = `<span class="chain-label">WEAVE CHAIN</span> ${chainHTML(s.found)}`;
      $('status').textContent = s.message?.text ?? '';
      return;
    }

    // Game over.
    $('over-score').textContent = String(s.score);
    $('over-words').textContent = String(s.words);
    $('over-best').textContent = s.bestWord ? `${s.bestWord} (+${s.bestPoints})` : '—';
    $('over-letters').textContent = String(s.lettersUsed);
    $('over-streak').textContent = `×${weaveMultiplier(s.bestStreak ?? s.streak)}`;
    const bd = s.breakdown ?? { base: 0, weave: 0, ladder: 0, bingo: 0, thread: 0 };
    $('over-base').textContent = `+${bd.base}`;
    $('over-weave').textContent = `+${bd.weave}`;
    $('over-ladder').textContent = `+${bd.ladder}`;
    $('over-thread').textContent = `+${bd.thread}`;
    $('over-bingo').textContent = `+${bd.bingo}`;
    $('over-chain').textContent = (s.bestChain ?? []).length > 0 ? s.bestChain.join(' → ') : '—';
    $('over-list').innerHTML = s.found.map(foundItemHTML).join('');
    try {
      const prev = JSON.parse(localStorage.getItem('wordweave-best') ?? 'null');
      if (!prev || s.score > prev.score) {
        localStorage.setItem('wordweave-best', JSON.stringify({ score: s.score, word: s.bestWord }));
      }
    } catch { /* no storage */ }
  }

  return { render };
}
