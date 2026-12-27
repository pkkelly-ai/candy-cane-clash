import { renderCaneSVG } from '../cane-svg.js';
import { sfx } from '../sound.js';

export function mountSlapGame({ mount, cane, difficulty, setMeta, onResult, onExit }) {
  const TARGET_WINS = 3;
  let youScore = 0;
  let caneScore = 0;
  let bestMs = Infinity;
  let phase = 'idle'; // idle | wait | go | roundOver | matchOver
  let goTimestamp = 0;
  let timers = [];

  const speedRange = {
    kid: [620, 860],
    normal: [390, 560],
    turbo: [255, 360],
  }[difficulty] || [390, 560];

  mount.innerHTML = `
    <div class="arena-box slap-arena" id="slap-arena">
      <div class="slap-score-row">
        <div>YOU <div class="slap-pips" id="pips-you"></div></div>
        <div id="slap-ms">First to 3!</div>
        <div>${cane.name.split(' ')[0]} <div class="slap-pips" id="pips-cane"></div></div>
      </div>

      <div class="slap-banner" id="slap-banner">GET READY...</div>

      <div class="slap-duel-stage">
        <div class="slap-cane-holder" id="slap-cane"></div>
      </div>

      <button type="button" class="slap-tap-pad" id="slap-pad">
        TAP TO START DUEL!
      </button>
    </div>
  `;

  const arena = mount.querySelector('#slap-arena');
  const banner = mount.querySelector('#slap-banner');
  const msEl = mount.querySelector('#slap-ms');
  const caneEl = mount.querySelector('#slap-cane');
  const pad = mount.querySelector('#slap-pad');
  const pipsYou = mount.querySelector('#pips-you');
  const pipsCane = mount.querySelector('#pips-cane');

  function clearTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function drawPips() {
    pipsYou.innerHTML = Array.from({ length: TARGET_WINS }, (_, i) => `<span class="pip ${i < youScore ? 'you' : ''}"></span>`).join('');
    pipsCane.innerHTML = Array.from({ length: TARGET_WINS }, (_, i) => `<span class="pip ${i < caneScore ? 'cane' : ''}"></span>`).join('');
    setMeta(`${youScore} - ${caneScore}`);
  }

  function drawCane(mood = 'happy') {
    caneEl.innerHTML = renderCaneSVG(cane, { mood });
  }

  function startRound() {
    clearTimers();
    phase = 'wait';
    arena.classList.remove('state-go', 'state-foul');
    caneEl.classList.remove('lunge', 'bonked');
    pad.classList.remove('go-now');
    drawCane('grumpy');
    banner.textContent = 'WAIT FOR IT...';
    pad.textContent = 'HOLD STILL... DON’T TAP!';

    const fakeout = Math.random() < (difficulty === 'kid' ? 0.15 : 0.42);
    const delay = 1400 + Math.random() * 2100;

    if (fakeout) {
      later(() => {
        if (phase !== 'wait') return;
        sfx.giggle();
        banner.textContent = 'PSYCHE!! 😜';
        caneEl.classList.add('lunge');
        later(() => {
          caneEl.classList.remove('lunge');
          if (phase === 'wait') banner.textContent = 'STILL WAITING...';
        }, 420);
      }, Math.min(delay - 650, 950));
    }

    later(() => {
      if (phase !== 'wait') return;
      phase = 'go';
      goTimestamp = performance.now();
      arena.classList.add('state-go');
      pad.classList.add('go-now');
      drawCane('shocked');
      banner.textContent = '⚡ BONK NOW!! ⚡';
      pad.textContent = 'TAP!! SMASH!! BONK!!';
      sfx.bell();

      const caneReact = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
      later(() => {
        if (phase !== 'go') return;
        // Cane wins the round!
        phase = 'roundOver';
        caneScore++;
        sfx.bonk();
        arena.classList.remove('state-go');
        pad.classList.remove('go-now');
        caneEl.classList.add('lunge');
        drawCane('celebrate');
        banner.textContent = `${cane.name.split(' ')[0]} BONKED YOU!`;
        msEl.textContent = `Cane: ${Math.round(caneReact)}ms`;
        drawPips();
        checkMatchOrNext();
      }, caneReact);
    }, delay);
  }

  function handleTap() {
    if (phase === 'idle') {
      sfx.pop();
      startRound();
      return;
    }
    if (phase === 'wait') {
      // Early foul!
      clearTimers();
      phase = 'roundOver';
      caneScore++;
      sfx.foul();
      arena.classList.add('state-foul');
      caneEl.classList.add('lunge');
      drawCane('smug');
      banner.textContent = 'TOO EARLY! FOUL! 🤣';
      msEl.textContent = 'Point to Cane!';
      drawPips();
      checkMatchOrNext();
      return;
    }
    if (phase === 'go') {
      clearTimers();
      phase = 'roundOver';
      const elapsed = Math.max(40, Math.round(performance.now() - goTimestamp));
      if (elapsed < bestMs) bestMs = elapsed;
      youScore++;
      sfx.bonk();
      arena.classList.remove('state-go');
      pad.classList.remove('go-now');
      caneEl.classList.add('bonked');
      drawCane('dizzy');
      banner.textContent = `POW!! ${elapsed}ms!`;
      msEl.textContent = `Fastest: ${bestMs}ms`;
      drawPips();
      checkMatchOrNext();
    }
  }

  function checkMatchOrNext() {
    if (youScore >= TARGET_WINS || caneScore >= TARGET_WINS) {
      phase = 'matchOver';
      const won = youScore >= TARGET_WINS;
      if (won) sfx.winFanfare();
      else sfx.loseTrombone();

      onResult({
        game: 'slap',
        outcome: won ? 'win' : 'lose',
        bestMs: Number.isFinite(bestMs) ? bestMs : null,
      });

      later(() => {
        const overlay = document.createElement('div');
        overlay.className = 'game-overlay';
        overlay.innerHTML = `
          <div class="result-box">
            <div class="result-emoji">${won ? '⚡🏆' : '😵🍬'}</div>
            <h3>${won ? 'LIGHTNING FINGERS!' : `${cane.name} GOT YOU!`}</h3>
            <p class="result-quote">${
              won
                ? `"OW! My stripes are seeing stars! (${Number.isFinite(bestMs) ? bestMs + 'ms fastest!' : ''})"`
                : `"Too slow, butterfingers! Nobody out-bonks ${cane.name}!"`
            }</p>
            <div class="result-actions">
              <button type="button" class="play-game-btn" id="slap-again">Rematch</button>
              <button type="button" class="mini-btn" id="slap-back">All Games</button>
            </div>
          </div>
        `;
        arena.appendChild(overlay);
        overlay.querySelector('#slap-again').addEventListener('click', () => {
          overlay.remove();
          youScore = 0;
          caneScore = 0;
          drawPips();
          startRound();
        });
        overlay.querySelector('#slap-back').addEventListener('click', onExit);
      }, 650);
    } else {
      pad.textContent = 'Next round coming...';
      later(() => startRound(), 1250);
    }
  }

  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleTap();
  });

  drawPips();
  drawCane('smug');

  return () => clearTimers();
}
