import { renderCaneSVG } from '../cane-svg.js';
import { sfx } from '../sound.js';

const MOVES = [
  { id: 0, label: 'HOP!', icon: '⬆️' },
  { id: 1, label: 'SPIN!', icon: '🌀' },
  { id: 2, label: 'LEFT DAB!', icon: '⬅️' },
  { id: 3, label: 'WIGGLE!', icon: '➡️' },
];

export function mountDanceGame({ mount, cane, difficulty, setMeta, onResult, onExit }) {
  const WIN_ROUND = difficulty === 'kid' ? 4 : difficulty === 'turbo' ? 7 : 5;
  const STEP_MS = difficulty === 'kid' ? 680 : difficulty === 'turbo' ? 420 : 540;

  let sequence = [];
  let userIdx = 0;
  let round = 0;
  let accepting = false;
  let timers = [];

  mount.innerHTML = `
    <div class="arena-box dance-arena">
      <div class="dance-status" id="dance-status">Watch ${cane.name} bust a move!</div>

      <div class="dance-stage">
        <div class="dance-cane-holder" id="dance-cane"></div>
      </div>

      <div class="dance-pads" id="dance-pads">
        ${MOVES.map((m) => `
          <button type="button" class="dance-pad" data-move="${m.id}" disabled>
            <span>${m.icon}</span>
            <span>${m.label}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  const statusEl = mount.querySelector('#dance-status');
  const caneEl = mount.querySelector('#dance-cane');
  const pads = [...mount.querySelectorAll('.dance-pad')];

  function clearTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
  }

  function drawCane(mood = 'happy') {
    caneEl.innerHTML = renderCaneSVG(cane, { mood });
  }

  function setPadsEnabled(on) {
    pads.forEach((p) => { p.disabled = !on; });
  }

  function performMove(moveId, duration = STEP_MS * 0.72) {
    sfx.danceNote(moveId);
    const pad = pads[moveId];
    pad.classList.add('is-lit');
    caneEl.className = `dance-cane-holder move-${moveId}`;
    later(() => {
      pad.classList.remove('is-lit');
      caneEl.className = 'dance-cane-holder';
    }, duration);
  }

  function nextRound() {
    round++;
    userIdx = 0;
    accepting = false;
    setPadsEnabled(false);
    setMeta(`Round ${round}/${WIN_ROUND}`);
    sequence.push(Math.floor(Math.random() * 4));
    drawCane('smug');
    statusEl.textContent = `Round ${round}: Watch ${cane.name.split(' ')[0]}’s moves!`;

    sequence.forEach((moveId, i) => {
      later(() => performMove(moveId), 650 + i * STEP_MS);
    });

    later(() => {
      accepting = true;
      setPadsEnabled(true);
      drawCane('happy');
      statusEl.textContent = `YOUR TURN! Repeat all ${sequence.length} moves!`;
    }, 650 + sequence.length * STEP_MS + 140);
  }

  function finish(won) {
    accepting = false;
    setPadsEnabled(false);
    clearTimers();
    if (won) {
      sfx.winFanfare();
      drawCane('dizzy');
    } else {
      sfx.loseTrombone();
      drawCane('celebrate');
    }
    const cleared = won ? round : Math.max(0, round - 1);
    onResult({ game: 'dance', outcome: won ? 'win' : 'lose', bestRound: cleared });

    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.innerHTML = `
      <div class="result-box">
        <div class="result-emoji">${won ? '🕺🏆' : '💃🍬'}</div>
        <h3>${won ? 'DISCO LEGEND!' : 'OUT-DANCED!'}</h3>
        <p class="result-quote">${
          won
            ? `"WHOA!! You matched all ${WIN_ROUND} rounds! My peppermint knees give up!"`
            : `"Oops, wrong step on Round ${round}! ${cane.name} owns this dance floor!"`
        }</p>
        <div class="result-actions">
          <button type="button" class="play-game-btn" id="dance-again">Dance Again</button>
          <button type="button" class="mini-btn" id="dance-back">All Games</button>
        </div>
      </div>
    `;
    mount.querySelector('.arena-box').appendChild(overlay);
    overlay.querySelector('#dance-again').addEventListener('click', () => {
      overlay.remove();
      sequence = [];
      round = 0;
      nextRound();
    });
    overlay.querySelector('#dance-back').addEventListener('click', onExit);
  }

  pads.forEach((pad) => {
    pad.addEventListener('click', () => {
      if (!accepting) return;
      const moveId = Number(pad.dataset.move);
      performMove(moveId, 240);
      if (moveId !== sequence[userIdx]) {
        statusEl.textContent = 'WHOOPS! Wrong move!';
        later(() => finish(false), 380);
        return;
      }
      userIdx++;
      if (userIdx >= sequence.length) {
        accepting = false;
        setPadsEnabled(false);
        if (round >= WIN_ROUND) {
          statusEl.textContent = 'FLAWLESS GROOVE!!';
          later(() => finish(true), 450);
        } else {
          sfx.powerup();
          drawCane('shocked');
          statusEl.textContent = 'NICE MOVES! Ready for the next beat...';
          later(() => nextRound(), 950);
        }
      }
    });
  });

  drawCane('happy');
  later(() => nextRound(), 500);

  return () => clearTimers();
}
