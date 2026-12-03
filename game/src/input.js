// WORDWEAVE — keyboard and mouse input. Typing a letter picks the matching rack
// tile; Enter submits, Backspace undoes one letter, Escape clears, R restarts.

export function bindInput(game, render) {
  const rerender = () => render(game);

  document.getElementById('rack').addEventListener('click', (event) => {
    const btn = event.target.closest('.tile');
    if (!btn) return;
    game.selectTile(Number(btn.dataset.tileId));
    rerender();
  });
  document.getElementById('btn-submit').addEventListener('click', () => {
    game.submitWord();
    rerender();
  });
  document.getElementById('btn-undo').addEventListener('click', () => {
    game.unselectLast();
    rerender();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    game.clearCurrent();
    rerender();
  });
  document.getElementById('btn-start').addEventListener('click', () => {
    game.startRound();
    rerender();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    game.startRound();
    rerender();
  });
  document.getElementById('btn-menu').addEventListener('click', () => {
    game.toMenu();
    rerender();
  });

  document.addEventListener('keydown', (event) => {
    const s = game.state;
    if (event.key === 'r' || event.key === 'R') {
      if (s.screen === 'over' || s.screen === 'menu') {
        game.startRound();
        rerender();
      }
      return;
    }
    if (s.screen === 'menu' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      game.startRound();
      rerender();
      return;
    }
    if (s.screen !== 'playing') return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      game.selectLetter(event.key.toUpperCase());
      rerender();
    } else if (event.key === 'Enter') {
      game.submitWord();
      rerender();
    } else if (event.key === 'Backspace') {
      game.unselectLast();
      rerender();
    } else if (event.key === 'Escape') {
      game.clearCurrent();
      rerender();
    }
  });
}
