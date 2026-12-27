import {
  CATEGORIES,
  CATALOG,
  POKE_QUIPS,
  ARCADE_TAUNTS,
  defaultCane,
  randomCane,
  randomName,
  findItem,
} from './catalog.js';
import { renderCaneSVG } from './cane-svg.js';
import { sfx } from './sound.js';
import { mountTTTGame } from './games/ttt.js';
import { mountSlapGame } from './games/slap.js';
import { mountSnowballGame } from './games/snowball.js';
import { mountDanceGame } from './games/dance.js';

const STORAGE_KEY = 'cane-royale-state-v1';

const state = loadState();
let activeCategory = 'flavor';
let activeView = 'studio';
let activeGameCleanup = null;
let pokeCount = 0;

function loadState() {
  const fallback = {
    activeSlot: 0,
    slots: [defaultCane(0), defaultCane(1), defaultCane(2), defaultCane(3)],
    difficulty: 'normal',
    sound: true,
    scores: { you: 0, cane: 0 },
    records: {
      tttWins: 0,
      slapBestMs: null,
      snowWins: 0,
      danceBestRound: 0,
    },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      slots: Array.isArray(parsed.slots) && parsed.slots.length === 4 ? parsed.slots : fallback.slots,
      scores: { ...fallback.scores, ...(parsed.scores || {}) },
      records: { ...fallback.records, ...(parsed.records || {}) },
    };
  } catch {
    return fallback;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode issues
  }
}

function currentCane() {
  return state.slots[state.activeSlot];
}

// DOM Refs
const el = {
  scoreYou: document.getElementById('score-you'),
  scoreCane: document.getElementById('score-cane'),
  scoreCaneLabel: document.getElementById('score-cane-label'),
  btnSound: document.getElementById('btn-sound'),
  soundIcon: document.getElementById('sound-icon'),

  viewStudio: document.getElementById('view-studio'),
  viewArcade: document.getElementById('view-arcade'),
  viewGame: document.getElementById('view-game'),
  bottomNav: document.getElementById('bottom-nav'),
  navTabs: [...document.querySelectorAll('.nav-tab')],

  nameInput: document.getElementById('cane-name-input'),
  btnRandomName: document.getElementById('btn-random-name'),
  btnChaos: document.getElementById('btn-chaos'),
  btnSnapCard: document.getElementById('btn-snap-card'),
  btnGoPlay: document.getElementById('btn-go-play'),
  ctaCaneName: document.getElementById('cta-cane-name'),
  studioStage: document.getElementById('studio-stage'),
  studioCaneMount: document.getElementById('studio-cane-mount'),
  canePokeTarget: document.getElementById('cane-poke-target'),
  caneSpeech: document.getElementById('cane-speech'),
  wardrobeSlots: document.getElementById('wardrobe-slots'),
  categoryTabs: document.getElementById('category-tabs'),
  itemGrid: document.getElementById('item-grid'),

  arcadeCaneMount: document.getElementById('arcade-cane-mount'),
  arcadeRivalName: document.getElementById('arcade-rival-name'),
  arcadeRivalTaunt: document.getElementById('arcade-rival-taunt'),
  diffBtns: [...document.querySelectorAll('.diff-btn')],
  badgeTTT: document.getElementById('badge-ttt'),
  badgeSlap: document.getElementById('badge-slap'),
  badgeSnow: document.getElementById('badge-snowball'),
  badgeDance: document.getElementById('badge-dance'),

  btnExitGame: document.getElementById('btn-exit-game'),
  activeGameTitle: document.getElementById('active-game-title'),
  activeGameMeta: document.getElementById('active-game-meta'),
  gameMount: document.getElementById('game-mount'),

  cardDialog: document.getElementById('card-dialog'),
  cardCanvas: document.getElementById('trading-card-canvas'),
  btnCloseCard: document.getElementById('btn-close-card'),
  btnDownloadCard: document.getElementById('btn-download-card'),
  btnShareCard: document.getElementById('btn-share-card'),
};

// ---------------- CONFETTI ENGINE ----------------
const confettiCanvas = document.getElementById('confetti-canvas');
const cctx = confettiCanvas.getContext('2d');
let confetti = [];
let confettiRaf = null;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
resizeConfetti();
window.addEventListener('resize', resizeConfetti);

function fireConfetti(count = 55) {
  const colors = ['#E6263F', '#18B89A', '#FFB703', '#FF4D8D', '#2B8CFF', '#FFFDF8'];
  for (let i = 0; i < count; i++) {
    confetti.push({
      x: window.innerWidth * (0.2 + Math.random() * 0.6),
      y: window.innerHeight * 0.3,
      vx: (Math.random() - 0.5) * 11,
      vy: -6 - Math.random() * 9,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      w: 8 + Math.random() * 6,
      h: 5 + Math.random() * 5,
      color: colors[i % colors.length],
      life: 1,
    });
  }
  if (!confettiRaf) confettiRaf = requestAnimationFrame(stepConfetti);
}

function stepConfetti() {
  cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.28;
    p.rot += p.vr;
    p.life -= 0.014;
    if (p.life <= 0 || p.y > confettiCanvas.height + 30) {
      confetti.splice(i, 1);
      continue;
    }
    cctx.save();
    cctx.globalAlpha = Math.min(1, p.life * 1.4);
    cctx.translate(p.x, p.y);
    cctx.rotate(p.rot);
    cctx.fillStyle = p.color;
    cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    cctx.restore();
  }
  if (confetti.length) {
    confettiRaf = requestAnimationFrame(stepConfetti);
  } else {
    confettiRaf = null;
  }
}

// ---------------- STUDIO RENDERING ----------------
function sayInStudio(text) {
  el.caneSpeech.textContent = text;
  el.caneSpeech.classList.remove('pop');
  void el.caneSpeech.offsetWidth;
  el.caneSpeech.classList.add('pop');
}

function animateStudioCane(animClass, mood = null) {
  if (mood) {
    el.studioCaneMount.innerHTML = renderCaneSVG(currentCane(), { mood });
  }
  el.studioCaneMount.classList.remove('anim-boing', 'anim-flip', 'anim-wiggle', 'anim-dance', 'anim-flex');
  void el.studioCaneMount.offsetWidth;
  el.studioCaneMount.classList.add(animClass);
  const resetAfter = animClass === 'anim-dance' ? 980 : 720;
  setTimeout(() => {
    el.studioCaneMount.classList.remove(animClass);
    if (mood) renderStudioCane('happy');
  }, resetAfter);
}

function spawnFloatWord(word) {
  const span = document.createElement('span');
  span.className = 'float-pop';
  span.textContent = word;
  span.style.left = `${34 + Math.random() * 32}%`;
  span.style.top = `${36 + Math.random() * 22}%`;
  el.studioStage.appendChild(span);
  setTimeout(() => span.remove(), 860);
}

function renderStudioCane(mood = 'happy') {
  const cane = currentCane();
  el.studioCaneMount.innerHTML = renderCaneSVG(cane, { mood });
  el.nameInput.value = cane.name;
  const shortName = cane.name.trim().split(' ')[0] || 'Cane';
  el.ctaCaneName.textContent = shortName;
  el.scoreCaneLabel.textContent = shortName.toUpperCase();
}

function renderSlots() {
  el.wardrobeSlots.innerHTML = state.slots
    .map((slot, i) => `
      <button
        type="button"
        class="slot-btn ${i === state.activeSlot ? 'is-active' : ''}"
        data-slot="${i}"
        aria-label="Candy Cane Slot ${i + 1}: ${slot.name}"
        title="${slot.name}"
      >${i + 1}</button>
    `)
    .join('');

  el.wardrobeSlots.querySelectorAll('.slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeSlot = Number(btn.dataset.slot);
      saveState();
      sfx.pop();
      renderAllStudio();
      animateStudioCane('anim-boing');
      sayInStudio(`${currentCane().name} reporting for candy duty!`);
    });
  });
}

function renderCategories() {
  el.categoryTabs.innerHTML = CATEGORIES.map((cat) => `
    <button
      type="button"
      role="tab"
      aria-selected="${cat.id === activeCategory}"
      class="cat-tab ${cat.id === activeCategory ? 'is-active' : ''}"
      data-cat="${cat.id}"
    >
      <span aria-hidden="true">${cat.icon}</span>
      <span>${cat.label}</span>
    </button>
  `).join('');

  el.categoryTabs.querySelectorAll('.cat-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      sfx.pop();
      renderCategories();
      renderItems();
    });
  });
}

function renderItems() {
  const cane = currentCane();
  const items = CATALOG[activeCategory] || [];
  el.itemGrid.innerHTML = items.map((item) => {
    const selected = cane[activeCategory] === item.id;
    let swatchStyle = '';
    if (activeCategory === 'flavor') {
      swatchStyle = item.stripe === 'rainbow'
        ? 'background: linear-gradient(135deg, #FF3B5C, #FF9F1C, #FFE135, #2EC4B6, #3A86FF, #9B5DE5);'
        : `background: repeating-linear-gradient(-35deg, ${item.base} 0 8px, ${item.stripe} 8px 16px);`;
    }
    return `
      <button
        type="button"
        class="item-btn ${selected ? 'is-selected' : ''}"
        data-item="${item.id}"
        aria-pressed="${selected}"
      >
        <span class="item-swatch" style="${swatchStyle}">${activeCategory === 'flavor' ? '' : item.icon}</span>
        <span class="item-name">${item.name}</span>
      </button>
    `;
  }).join('');

  el.itemGrid.querySelectorAll('.item-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.item;
      const item = findItem(activeCategory, id);
      currentCane()[activeCategory] = id;
      saveState();
      sfx.boing();
      renderStudioCane('celebrate');
      animateStudioCane('anim-boing');
      renderItems();
      if (item?.quip) sayInStudio(item.quip);
      spawnFloatWord(['SWAG!', 'MINTY!', 'SWEET!', 'FANCY!', 'DRIP!'][Math.floor(Math.random() * 5)]);
    });
  });
}

function renderScoreboardAndBadges() {
  el.scoreYou.textContent = String(state.scores.you);
  el.scoreCane.textContent = String(state.scores.cane);
  el.badgeTTT.textContent = `Wins: ${state.records.tttWins}`;
  el.badgeSlap.textContent = state.records.slapBestMs ? `Best: ${state.records.slapBestMs}ms` : 'Best: --';
  el.badgeSnow.textContent = `Wins: ${state.records.snowWins}`;
  el.badgeDance.textContent = `Best: Rnd ${state.records.danceBestRound}`;
}

function renderArcade() {
  const cane = currentCane();
  el.arcadeCaneMount.innerHTML = renderCaneSVG(cane, { mood: 'smug' });
  el.arcadeRivalName.textContent = cane.name;
  el.arcadeRivalTaunt.textContent = ARCADE_TAUNTS[Math.floor(Math.random() * ARCADE_TAUNTS.length)];
  el.diffBtns.forEach((b) => {
    b.classList.toggle('is-selected', b.dataset.diff === state.difficulty);
  });
  renderScoreboardAndBadges();
}

function renderAllStudio() {
  renderStudioCane('happy');
  renderSlots();
  renderCategories();
  renderItems();
  renderScoreboardAndBadges();
}

// ---------------- VIEW NAVIGATION ----------------
function switchView(view) {
  if (activeGameCleanup) {
    activeGameCleanup();
    activeGameCleanup = null;
  }
  activeView = view;
  el.viewStudio.hidden = view !== 'studio';
  el.viewArcade.hidden = view !== 'arcade';
  el.viewGame.hidden = view !== 'game';
  el.bottomNav.hidden = view === 'game';

  el.navTabs.forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.view === view);
  });

  if (view === 'arcade') renderArcade();
  if (view === 'studio') renderAllStudio();
}

// ---------------- LAUNCHING MINI-GAMES ----------------
const GAME_MAP = {
  ttt: { title: '❌⭕ Candy-Tac-Toe!', mount: mountTTTGame },
  slap: { title: '⚡ Cane Slap!', mount: mountSlapGame },
  snowball: { title: '❄️ Snowball Showdown!', mount: mountSnowballGame },
  dance: { title: '🕺 Copy-Cane Dance!', mount: mountDanceGame },
};

function startGame(gameId) {
  const def = GAME_MAP[gameId];
  if (!def) return;
  sfx.pop();
  switchView('game');
  el.activeGameTitle.textContent = def.title;
  el.activeGameMeta.textContent = '';

  activeGameCleanup = def.mount({
    mount: el.gameMount,
    cane: { ...currentCane() },
    difficulty: state.difficulty,
    setMeta: (txt) => { el.activeGameMeta.textContent = txt; },
    onResult: (res) => {
      if (res.outcome === 'win') {
        state.scores.you++;
        fireConfetti(70);
        if (res.game === 'ttt') state.records.tttWins++;
        if (res.game === 'snowball') state.records.snowWins++;
      } else if (res.outcome === 'lose') {
        state.scores.cane++;
      }
      if (res.game === 'slap' && res.bestMs) {
        if (!state.records.slapBestMs || res.bestMs < state.records.slapBestMs) {
          state.records.slapBestMs = res.bestMs;
        }
      }
      if (res.game === 'dance' && res.bestRound > state.records.danceBestRound) {
        state.records.danceBestRound = res.bestRound;
      }
      saveState();
      renderScoreboardAndBadges();
    },
    onExit: () => switchView('arcade'),
  });
}

// ---------------- COLLECTIBLE TRADING CARD GENERATOR ----------------
async function openTradingCard() {
  sfx.powerup();
  const cane = currentCane();
  const canvas = el.cardCanvas;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#FFE8B8');
  grad.addColorStop(0.5, '#FFF7EA');
  grad.addColorStop(1, '#FFD1DF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Outer comic border
  ctx.strokeStyle = '#2A1116';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Top header ribbon
  ctx.fillStyle = '#E6263F';
  ctx.fillRect(42, 42, W - 84, 98);
  ctx.strokeStyle = '#2A1116';
  ctx.lineWidth = 7;
  ctx.strokeRect(42, 42, W - 84, 98);

  ctx.fillStyle = '#FFFDF8';
  ctx.font = '700 44px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cane.name.toUpperCase(), W / 2, 106);

  // Spotlight stage box
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(56, 162, W - 112, 500, 26);
  ctx.fill();
  ctx.stroke();

  // Render Cane SVG into Image
  const svgStr = renderCaneSVG(cane, { mood: 'celebrate', animate: false });
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, (W - 430) / 2, 174, 430, 490);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    img.src = url;
  });

  // Stats Footer Box
  ctx.fillStyle = '#FFE4B5';
  ctx.beginPath();
  ctx.roundRect(56, 686, W - 112, 232, 24);
  ctx.fill();
  ctx.stroke();

  const flavorName = findItem('flavor', cane.flavor)?.name || 'Peppermint';
  const hatName = findItem('hat', cane.hat)?.name || 'None';
  const propName = findItem('prop', cane.prop)?.name || 'None';

  ctx.fillStyle = '#2A1116';
  ctx.textAlign = 'left';
  ctx.font = '700 28px Fredoka, sans-serif';
  ctx.fillText(`FLAVOR: ${flavorName}`, 88, 744);
  ctx.fillText(`CROWN/HAT: ${hatName}`, 88, 790);
  ctx.fillText(`SIGNATURE PROP: ${propName}`, 88, 836);

  ctx.fillStyle = '#E6263F';
  ctx.font = '700 30px Fredoka, sans-serif';
  ctx.fillText(`SCOREBOARD: YOU ${state.scores.you}  •  CANE ${state.scores.cane}`, 88, 892);

  el.btnShareCard.hidden = !(navigator.canShare && navigator.share);
  if (typeof el.cardDialog.showModal === 'function') {
    el.cardDialog.showModal();
  }
}

// ---------------- EVENT WIRING ----------------
el.btnSound.addEventListener('click', () => {
  state.sound = !state.sound;
  sfx.setEnabled(state.sound);
  el.soundIcon.textContent = state.sound ? '🔊' : '🔇';
  el.btnSound.setAttribute('aria-pressed', String(state.sound));
  saveState();
  if (state.sound) sfx.pop();
});

el.nameInput.addEventListener('input', (e) => {
  currentCane().name = e.target.value;
  const shortName = e.target.value.trim().split(' ')[0] || 'Cane';
  el.ctaCaneName.textContent = shortName;
  el.scoreCaneLabel.textContent = shortName.toUpperCase();
  saveState();
});

el.btnRandomName.addEventListener('click', () => {
  currentCane().name = randomName();
  saveState();
  sfx.pop();
  renderStudioCane('celebrate');
  animateStudioCane('anim-wiggle');
  sayInStudio(`Call me ${currentCane().name} from now on!`);
});

el.btnChaos.addEventListener('click', () => {
  state.slots[state.activeSlot] = randomCane(false);
  saveState();
  sfx.powerup();
  fireConfetti(45);
  renderAllStudio();
  animateStudioCane('anim-flip', 'celebrate');
  sayInStudio(`TA-DA!! Behold ${currentCane().name}!!`);
  spawnFloatWord('CHAOS!!');
});

el.canePokeTarget.addEventListener('click', () => {
  pokeCount++;
  const isFlip = pokeCount % 4 === 0;
  if (isFlip) {
    sfx.powerup();
    animateStudioCane('anim-flip', 'celebrate');
    spawnFloatWord('BACKFLIP!!');
    fireConfetti(25);
  } else {
    sfx.giggle();
    animateStudioCane(pokeCount % 2 === 0 ? 'anim-wiggle' : 'anim-boing', 'shocked');
    spawnFloatWord(['HEHE!', 'BOING!', 'BONK!', 'MINTY!', 'TICKLES!'][pokeCount % 5]);
  }
  sayInStudio(POKE_QUIPS[pokeCount % POKE_QUIPS.length]);
});

document.querySelectorAll('.trick-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const trick = btn.dataset.trick;
    if (trick === 'flip') {
      sfx.powerup();
      animateStudioCane('anim-flip', 'celebrate');
      spawnFloatWord('360° FLIP!');
      sayInStudio('Nailed the landing! Give me a 10 out of 10!');
    } else if (trick === 'dance') {
      sfx.danceNote(0);
      setTimeout(() => sfx.danceNote(2), 140);
      setTimeout(() => sfx.danceNote(3), 280);
      animateStudioCane('anim-dance', 'celebrate');
      spawnFloatWord('GROOVY!');
      sayInStudio('Check out these peppermint dance moves!');
    } else if (trick === 'flex') {
      sfx.boing();
      animateStudioCane('anim-flex', 'smug');
      spawnFloatWord('PURE SUGAR!');
      sayInStudio('100% solid hard-candy muscle right here!');
    } else if (trick === 'tickle') {
      sfx.giggle();
      animateStudioCane('anim-wiggle', 'shocked');
      spawnFloatWord('AHAHAHA!');
      sayInStudio('STOP!! My frosting is falling off!!');
    }
  });
});

el.btnGoPlay.addEventListener('click', () => {
  sfx.pop();
  switchView('arcade');
});

el.navTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    sfx.pop();
    switchView(tab.dataset.view);
  });
});

el.diffBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.difficulty = btn.dataset.diff;
    saveState();
    sfx.pop();
    renderArcade();
  });
});

document.querySelectorAll('.play-game-btn[data-game]').forEach((btn) => {
  btn.addEventListener('click', () => startGame(btn.dataset.game));
});

el.btnExitGame.addEventListener('click', () => {
  sfx.pop();
  switchView('arcade');
});

el.btnSnapCard.addEventListener('click', openTradingCard);
el.btnCloseCard.addEventListener('click', () => el.cardDialog.close());
el.cardDialog.addEventListener('click', (e) => {
  if (e.target === el.cardDialog) el.cardDialog.close();
});

el.btnDownloadCard.addEventListener('click', () => {
  const link = document.createElement('a');
  const slug = (currentCane().name || 'candy-cane').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `${slug}-card.png`;
  link.href = el.cardCanvas.toDataURL('image/png');
  link.click();
  sfx.pop();
});

el.btnShareCard.addEventListener('click', async () => {
  el.cardCanvas.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], 'cane-royale-card.png', { type: 'image/png' });
    try {
      await navigator.share({ title: `${currentCane().name} — Cane Royale`, files: [file] });
    } catch {
      // User cancelled share
    }
  });
});

// Init
sfx.setEnabled(state.sound);
el.soundIcon.textContent = state.sound ? '🔊' : '🔇';
renderAllStudio();

// Support optional hash deep links (#arcade, #ttt, #slap, #snowball, #dance)
const initHash = location.hash.replace('#', '');
if (initHash === 'arcade') switchView('arcade');
else if (GAME_MAP[initHash]) startGame(initHash);
