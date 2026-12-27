import { renderCaneSVG } from '../cane-svg.js';
import { sfx } from '../sound.js';

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const MOVE_QUIPS = [
  'Ooh, sneaky square! Watch THIS move!',
  'Aha! You walked right into my minty trap!',
  'Hmm... calculating with my 2 sugar brain cells...',
  'Bold choice, human. Very bold!',
  'Wait, is that legal?! Okay, my turn!',
  'My hook senses tingle... going HERE!',
];

const BLOCK_QUIPS = [
  'NOPE! Blocked by the Great Wall of Peppermint!',
  'Did you really think I wouldn’t spot that?!',
  'Denied! Sweet, sweet defense!',
];

export function mountTTTGame({ mount, cane, difficulty, setMeta, onResult, onExit }) {
  let board = Array(9).fill(null); // 'you' | 'cane' | null
  let locked = false;
  let twistMode = false;
  let frozenCell = -1;
  let turnCount = 0;
  let timer = null;

  mount.innerHTML = `
    <div class="arena-box ttt-arena">
      <div class="ttt-rival-row">
        <div class="ttt-cane-holder" id="ttt-cane"></div>
        <div class="ttt-speech" id="ttt-speech">Your turn! You’re 🌿 Mint Stars, I’m 🍬 Candy Canes!</div>
      </div>

      <div class="ttt-board" id="ttt-board" role="grid" aria-label="Tic-Tac-Toe Board">
        ${Array.from({ length: 9 }, (_, i) => `
          <button type="button" class="ttt-cell" data-idx="${i}" aria-label="Square ${i + 1}"></button>
        `).join('')}
      </div>

      <div class="ttt-controls">
        <button type="button" class="ttt-mode-pill" id="ttt-twist-btn" aria-pressed="false">
          ❄️ Frost Twist: OFF
        </button>
        <button type="button" class="mini-btn" id="ttt-restart">🔄 Fresh Board</button>
      </div>
    </div>
  `;

  const caneEl = mount.querySelector('#ttt-cane');
  const speechEl = mount.querySelector('#ttt-speech');
  const boardEl = mount.querySelector('#ttt-board');
  const twistBtn = mount.querySelector('#ttt-twist-btn');
  const restartBtn = mount.querySelector('#ttt-restart');
  const cells = [...boardEl.querySelectorAll('.ttt-cell')];

  function drawCane(mood = 'happy') {
    caneEl.innerHTML = renderCaneSVG(cane, { mood });
  }

  function say(text) {
    speechEl.textContent = text;
  }

  function renderBoard(winLine = null) {
    cells.forEach((btn, idx) => {
      const val = board[idx];
      btn.className = 'ttt-cell';
      if (val === 'you') {
        btn.textContent = '⭐';
        btn.classList.add('is-you');
        btn.disabled = true;
      } else if (val === 'cane') {
        btn.textContent = '🍬';
        btn.classList.add('is-cane');
        btn.disabled = true;
      } else if (idx === frozenCell) {
        btn.textContent = '🧊';
        btn.classList.add('is-frost');
        btn.disabled = true;
      } else {
        btn.textContent = '';
        btn.disabled = locked;
      }
      if (winLine && winLine.includes(idx)) {
        btn.classList.add('is-win');
      }
    });
  }

  function checkWinner(b) {
    for (const line of LINES) {
      const [a, c, d] = line;
      if (b[a] && b[a] === b[c] && b[a] === b[d]) {
        return { winner: b[a], line };
      }
    }
    if (b.every((v) => v !== null)) return { winner: 'draw', line: null };
    return null;
  }

  function findWinningMove(b, player) {
    for (const [a, c, d] of LINES) {
      const vals = [b[a], b[c], b[d]];
      const count = vals.filter((v) => v === player).length;
      const empties = [a, c, d].filter((i) => b[i] === null && i !== frozenCell);
      if (count === 2 && empties.length === 1) return empties[0];
    }
    return -1;
  }

  function minimax(b, isMax) {
    const res = checkWinner(b);
    if (res) {
      if (res.winner === 'cane') return 10;
      if (res.winner === 'you') return -10;
      return 0;
    }
    let best = isMax ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i] !== null || i === frozenCell) continue;
      b[i] = isMax ? 'cane' : 'you';
      const score = minimax(b, !isMax);
      b[i] = null;
      best = isMax ? Math.max(best, score) : Math.min(best, score);
    }
    return best;
  }

  function pickCaneMove() {
    const open = board.map((v, i) => (v === null && i !== frozenCell ? i : -1)).filter((i) => i >= 0);
    if (!open.length) return { idx: -1, blocked: false };

    // Always try to win if possible (unless kid mode misses 45% of the time)
    const winIdx = findWinningMove(board, 'cane');
    if (winIdx >= 0 && (difficulty !== 'kid' || Math.random() > 0.45)) {
      return { idx: winIdx, blocked: false };
    }

    const blockIdx = findWinningMove(board, 'you');
    if (difficulty === 'kid') {
      if (blockIdx >= 0 && Math.random() < 0.35) return { idx: blockIdx, blocked: true };
      return { idx: open[Math.floor(Math.random() * open.length)], blocked: false };
    }

    if (difficulty === 'normal') {
      if (blockIdx >= 0 && Math.random() < 0.78) return { idx: blockIdx, blocked: true };
      if (board[4] === null && frozenCell !== 4 && Math.random() < 0.6) return { idx: 4, blocked: false };
      return { idx: open[Math.floor(Math.random() * open.length)], blocked: false };
    }

    // Spicy: optimal minimax with slight personality on opening
    if (open.length >= 8 && board[4] === null && frozenCell !== 4) {
      return { idx: 4, blocked: false };
    }
    let bestScore = -Infinity;
    let bestIdx = open[0];
    for (const idx of open) {
      board[idx] = 'cane';
      const s = minimax(board, false);
      board[idx] = null;
      if (s > bestScore) {
        bestScore = s;
        bestIdx = idx;
      }
    }
    return { idx: bestIdx, blocked: bestIdx === blockIdx };
  }

  function maybeFreezeSquare() {
    if (!twistMode) {
      frozenCell = -1;
      return;
    }
    const open = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    if (open.length >= 3 && turnCount >= 2) {
      frozenCell = open[Math.floor(Math.random() * open.length)];
    } else {
      frozenCell = -1;
    }
  }

  function finish(result) {
    locked = true;
    frozenCell = -1;
    renderBoard(result.line);

    let emoji = '🤝';
    let title = 'Sugar Tie!';
    let quote = `"A tie?! Clearly we both have giant peppermint brains!"`;
    let outcome = 'draw';

    if (result.winner === 'you') {
      emoji = '🏆';
      title = 'YOU BEAT ' + cane.name.toUpperCase() + '!';
      quote = `"NOOO! My stripes are shaking! Rematch right now!!"`;
      drawCane('dizzy');
      sfx.winFanfare();
      outcome = 'win';
    } else if (result.winner === 'cane') {
      emoji = '😈';
      title = cane.name + ' WINS!';
      quote = `"THREE IN A ROW! Bow before the Candy Grandmaster!"`;
      drawCane('celebrate');
      caneEl.classList.add('cheer');
      sfx.loseTrombone();
      outcome = 'lose';
    } else {
      drawCane('shocked');
      sfx.boing();
    }

    onResult({ game: 'ttt', outcome });

    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.innerHTML = `
      <div class="result-box">
        <div class="result-emoji">${emoji}</div>
        <h3>${title}</h3>
        <p class="result-quote">${quote}</p>
        <div class="result-actions">
          <button type="button" class="play-game-btn" id="ttt-again">Play Again</button>
          <button type="button" class="mini-btn" id="ttt-back">All Games</button>
        </div>
      </div>
    `;
    mount.querySelector('.arena-box').appendChild(overlay);
    overlay.querySelector('#ttt-again').addEventListener('click', () => {
      overlay.remove();
      resetBoard();
    });
    overlay.querySelector('#ttt-back').addEventListener('click', onExit);
  }

  function handleCellClick(idx) {
    if (locked || board[idx] !== null || idx === frozenCell) return;
    sfx.pop();
    board[idx] = 'you';
    turnCount++;
    frozenCell = -1;

    const afterYou = checkWinner(board);
    if (afterYou) {
      finish(afterYou);
      return;
    }

    locked = true;
    renderBoard();
    drawCane('thinking');
    caneEl.classList.add('thinking');
    say('Hmm... let me think...');

    timer = setTimeout(() => {
      caneEl.classList.remove('thinking');
      const { idx: move, blocked } = pickCaneMove();
      if (move >= 0) {
        board[move] = 'cane';
        sfx.boing();
      }
      turnCount++;
      const afterCane = checkWinner(board);
      if (afterCane) {
        finish(afterCane);
        return;
      }
      maybeFreezeSquare();
      locked = false;
      drawCane(blocked ? 'smug' : 'happy');
      if (frozenCell >= 0) {
        say('❄️ Brrr! A frosty ice cube froze one square for this turn!');
      } else if (blocked) {
        say(BLOCK_QUIPS[Math.floor(Math.random() * BLOCK_QUIPS.length)]);
      } else {
        say(MOVE_QUIPS[Math.floor(Math.random() * MOVE_QUIPS.length)]);
      }
      renderBoard();
    }, 520);
  }

  function resetBoard() {
    clearTimeout(timer);
    board = Array(9).fill(null);
    locked = false;
    frozenCell = -1;
    turnCount = 0;
    caneEl.classList.remove('cheer', 'thinking');
    drawCane('happy');
    say('Your turn! Tap any square to drop a ⭐ Mint Star!');
    renderBoard();
  }

  cells.forEach((btn) => {
    btn.addEventListener('click', () => handleCellClick(Number(btn.dataset.idx)));
  });

  twistBtn.addEventListener('click', () => {
    twistMode = !twistMode;
    sfx.pop();
    twistBtn.classList.toggle('is-on', twistMode);
    twistBtn.setAttribute('aria-pressed', String(twistMode));
    twistBtn.textContent = twistMode ? '❄️ Frost Twist: ON' : '❄️ Frost Twist: OFF';
    if (!twistMode) frozenCell = -1;
    renderBoard();
    say(twistMode ? 'Frost Twist ON! Random ice blocks will freeze squares!' : 'Classic 3x3 Tic-Tac-Toe! Pure peppermint skill.');
  });

  restartBtn.addEventListener('click', () => {
    sfx.pop();
    resetBoard();
  });

  setMeta(difficulty === 'kid' ? '🧸 Kid' : difficulty === 'turbo' ? '🌶️ Spicy' : '🍬 Normal');
  resetBoard();

  return () => clearTimeout(timer);
}
