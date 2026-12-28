import { renderCaneSVG } from '../cane-svg.js';
import { sfx } from '../sound.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function getSpeedRank(ms) {
  if (ms < 220) return '⚡ SUGAR NINJA';
  if (ms < 320) return '🔥 MINTY QUICK';
  if (ms < 450) return '🍬 SOLID BONK';
  return '🐢 SLEEPY ELF';
}

export function mountSlapGame(opts) {
  const { mount, cane, difficulty, setMeta, onResult, onExit } = opts;
  const TARGET_WINS = 3;
  let youScore = 0;
  let caneScore = 0;
  let bestMs = Infinity;
  let priorBestMs = typeof opts.bestMs === 'number' && opts.bestMs > 0 ? opts.bestMs : Infinity;
  let phase = 'idle'; // idle | wait | go | roundOver | matchOver
  let goTimestamp = 0;
  let timers = [];

  const speedRange = {
    kid: [620, 860],
    normal: [390, 560],
    turbo: [255, 360],
  }[difficulty] || [390, 560];

  const shortName = cane.name.split(' ')[0] || 'Cane';

  mount.innerHTML = `
    <div class="arena-box slap-arena" id="slap-arena">
      <div class="slap-score-row">
        <div>YOU <div class="slap-pips" id="pips-you"></div></div>
        <div id="slap-ms">First to 3!</div>
        <div>${esc(shortName)} <div class="slap-pips" id="pips-cane"></div></div>
      </div>

      <div class="slap-banner" id="slap-banner">GET READY...</div>

      <div class="slap-duel-stage">
        <div class="slap-cane-holder" id="slap-cane"></div>
      </div>

      <button type="button" class="slap-tap-pad" id="slap-pad">
        TAP OR PRESS SPACE TO START!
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

    // Schedule tension countdown ticks during the wait phase
    for (let t = 450; t < delay - 240; t += 480) {
      later(() => {
        if (phase === 'wait') sfx.tick();
      }, t);
    }

    if (fakeout) {
      const fakeoutAt = 450 + Math.random() * Math.max(200, delay - 1050);
      later(() => {
        if (phase !== 'wait') return;
        sfx.giggle();
        banner.textContent = 'PSYCHE!! 😜';
        caneEl.classList.add('lunge');
        later(() => {
          caneEl.classList.remove('lunge');
          if (phase === 'wait') banner.textContent = 'STILL WAITING...';
        }, 420);
      }, fakeoutAt);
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
        banner.textContent = `${shortName} BONKED YOU!`;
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
      msEl.textContent = `${getSpeedRank(elapsed)} • Best: ${bestMs}ms`;
      drawPips();
      checkMatchOrNext();
    }
  }

  function checkMatchOrNext() {
    if (youScore >= TARGET_WINS || caneScore >= TARGET_WINS) {
      phase = 'matchOver';
      const won = youScore >= TARGET_WINS;
      const hasBest = Number.isFinite(bestMs);
      const isNewBest = hasBest && bestMs < priorBestMs;
      if (isNewBest) priorBestMs = bestMs;

      if (won) sfx.winFanfare();
      else sfx.loseTrombone();

      onResult({
        game: 'slap',
        outcome: won ? 'win' : 'lose',
        bestMs: hasBest ? bestMs : null,
      });

      const safeName = esc(cane.name);
      const rankBadge = hasBest
        ? `<div class="slap-rank-badge" style="font-family:var(--font-display);font-weight:700;font-size:1rem;">${getSpeedRank(bestMs)} (${bestMs}ms)${isNewBest ? ' • ✨ NEW BEST!' : ''}</div>`
        : '';

      later(() => {
        const overlay = document.createElement('div');
        overlay.className = 'game-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.innerHTML = `
          <div class="result-box">
            <div class="result-emoji">${won ? '⚡🏆' : '😵🍬'}</div>
            <h3>${won ? 'LIGHTNING FINGERS!' : `${safeName} GOT YOU!`}</h3>
            ${rankBadge}
            <p class="result-quote">${
              won
                ? `"OW! My stripes are seeing stars!${hasBest ? ` (${bestMs}ms fastest!)` : ''}"`
                : `"Too slow, butterfingers! Nobody out-bonks ${safeName}!"`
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
          bestMs = Infinity;
          msEl.textContent = 'First to 3!';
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
    if (e.pointerType === 'touch') e.preventDefault();
    handleTap();
  });

  const onKeyDown = (e) => {
    if (e.repeat) return;
    if (e.code !== 'Space' && e.key !== ' ' && e.key !== 'Enter') return;
    if (phase === 'matchOver' || phase === 'roundOver') return;
    const active = document.activeElement;
    if (active && active !== pad && (active.tagName === 'BUTTON' || active.tagName === 'INPUT' || active.tagName === 'A')) {
      return;
    }
    e.preventDefault();
    handleTap();
  };
  window.addEventListener('keydown', onKeyDown);

  drawPips();
  drawCane('smug');

  return () => {
    clearTimers();
    window.removeEventListener('keydown', onKeyDown);
  };
}
