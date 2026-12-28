import {
  CATEGORIES,
  CATALOG,
  POKE_QUIPS,
  ARCADE_TAUNTS,
  defaultCane,
  randomCane,
  randomName,
  findItem,
  escapeHtml,
  sanitizeCane,
  detectCombo,
} from './catalog.js';
import { renderCaneSVG } from './cane-svg.js';
import { sfx } from './sound.js';
import { mountTTTGame } from './games/ttt.js';
import { mountSlapGame } from './games/slap.js';
import { mountSnowballGame } from './games/snowball.js';
import { mountDanceGame } from './games/dance.js';

const STORAGE_KEY = 'cane-royale-state-v1';
const VALID_DIFFS = ['kid', 'normal', 'turbo'];

const STAGE_STYLES = {
  candyshop: {
    swatch: 'linear-gradient(135deg, #FFF7E8 0%, #FFD6A5 100%)',
    cardBg: ['#FFE8B8', '#FFF7EA', '#FFD1DF'],
    stageBg: ['#FFFFFF', '#FFE8C7'],
    header: '#E6263F',
    dark: false,
  },
  space: {
    swatch: 'linear-gradient(135deg, #0D092B 0%, #4C249E 100%)',
    cardBg: ['#1B1347', '#2B1B6B', '#140C33'],
    stageBg: ['#2E1C72', '#0A0621'],
    header: '#7B4DFF',
    dark: true,
  },
  disco: {
    swatch: 'linear-gradient(135deg, #FF4D8D 0%, #4C1280 55%, #18B89A 100%)',
    cardBg: ['#360D59', '#64178A', '#1B0C38'],
    stageBg: ['#5B1682', '#17082E'],
    header: '#FF4D8D',
    dark: true,
  },
  rooftop: {
    swatch: 'linear-gradient(180deg, #163663 0%, #5A98CF 65%, #EBF7FF 100%)',
    cardBg: ['#D4ECFF', '#EFF9FF', '#B7DEFF'],
    stageBg: ['#163663', '#7BB8E8'],
    header: '#2B8CFF',
    dark: true,
  },
  volcano: {
    swatch: 'linear-gradient(180deg, #3D0B12 0%, #C1121F 55%, #FFB703 100%)',
    cardBg: ['#4D0E14', '#8F1912', '#E85D04'],
    stageBg: ['#4D0E14', '#E85D04'],
    header: '#D00000',
    dark: true,
  },
  palace: {
    swatch: 'linear-gradient(135deg, #3A0E63 0%, #7B2CBF 55%, #FFB703 100%)',
    cardBg: ['#360D59', '#5A189A', '#FFB703'],
    stageBg: ['#6B21A8', '#240A3D'],
    header: '#D48C00',
    dark: true,
  },
};

function nonNegInt(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function loadState() {
  const fallback = {
    activeSlot: 0,
    slots: [defaultCane(0), defaultCane(1), defaultCane(2), defaultCane(3)],
    difficulty: 'normal',
    sound: true,
    streak: 0,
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
    if (!parsed || typeof parsed !== 'object') return fallback;

    const rawSlot = Number(parsed.activeSlot);
    const activeSlot = Number.isInteger(rawSlot) ? Math.min(3, Math.max(0, rawSlot)) : 0;

    const slots = [0, 1, 2, 3].map((i) => {
      const candidate = Array.isArray(parsed.slots) ? parsed.slots[i] : null;
      return sanitizeCane(candidate || defaultCane(i), i);
    });

    const difficulty = VALID_DIFFS.includes(parsed.difficulty) ? parsed.difficulty : 'normal';
    const sound = typeof parsed.sound === 'boolean' ? parsed.sound : true;
    const streak = nonNegInt(parsed.streak, 0);

    const rawScores = parsed.scores && typeof parsed.scores === 'object' ? parsed.scores : {};
    const scores = {
      you: nonNegInt(rawScores.you, 0),
      cane: nonNegInt(rawScores.cane, 0),
    };

    const rawRecords = parsed.records && typeof parsed.records === 'object' ? parsed.records : {};
    const rawBestMs = Number(rawRecords.slapBestMs);
    const records = {
      tttWins: nonNegInt(rawRecords.tttWins, 0),
      slapBestMs: Number.isFinite(rawBestMs) && rawBestMs > 0 ? Math.round(rawBestMs) : null,
      snowWins: nonNegInt(rawRecords.snowWins, 0),
      danceBestRound: nonNegInt(rawRecords.danceBestRound, 0),
    };

    return { activeSlot, slots, difficulty, sound, streak, scores, records };
  } catch {
    return fallback;
  }
}

const state = loadState();
let activeCategory = 'flavor';
let activeView = 'studio';
let activeGameCleanup = null;
let pokeCount = 0;
let studioAnimTimer = null;
let lastComboId = null;
let cachedCardFile = null;

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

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
  appShell: document.querySelector('.app-shell'),
  scoreYou: document.getElementById('score-you'),
  scoreCane: document.getElementById('score-cane'),
  scoreCaneLabel: document.getElementById('score-cane-label'),
  streakPill: document.getElementById('streak-pill'),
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
  comboPill: document.getElementById('combo-pill'),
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
  if (reducedMotionQuery.matches) return;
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
  if (studioAnimTimer) {
    clearTimeout(studioAnimTimer);
    studioAnimTimer = null;
  }
  if (mood) {
    el.studioCaneMount.innerHTML = renderCaneSVG(currentCane(), { mood });
  }
  el.studioCaneMount.classList.remove('anim-boing', 'anim-flip', 'anim-wiggle', 'anim-dance', 'anim-flex');
  void el.studioCaneMount.offsetWidth;
  el.studioCaneMount.classList.add(animClass);
  const resetAfter = animClass === 'anim-dance' ? 980 : 720;
  studioAnimTimer = setTimeout(() => {
    studioAnimTimer = null;
    el.studioCaneMount.classList.remove(animClass);
    if (mood) renderStudioCane('happy', { celebrateCombo: false });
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

function updateComboBadge(cane, { celebrate = false } = {}) {
  const combo = detectCombo(cane);
  const comboId = combo ? (combo.id || combo.name || combo.title || combo.label || 'combo') : null;
  if (combo && el.comboPill) {
    const icon = combo.icon || combo.emoji || '✨';
    const label = combo.name || combo.title || combo.label || 'Secret Combo!';
    el.comboPill.textContent = `${icon} ${label}`;
    el.comboPill.hidden = false;

    if (celebrate && comboId && comboId !== lastComboId) {
      el.comboPill.classList.remove('pop');
      void el.comboPill.offsetWidth;
      el.comboPill.classList.add('pop');
      if (typeof sfx.combo === 'function') sfx.combo();
      else sfx.powerup();
      fireConfetti(32);
      spawnFloatWord('COMBO!!');
      const quip = combo.quip || combo.tagline;
      if (quip) sayInStudio(quip);
    }
  } else if (el.comboPill) {
    el.comboPill.hidden = true;
    el.comboPill.textContent = '';
  }
  lastComboId = comboId;
  return combo;
}

function syncNameLabels(name) {
  const clean = (name || '').trim();
  const shortName = clean.split(/\s+/)[0] || 'Cane';
  el.ctaCaneName.textContent = shortName;
  el.scoreCaneLabel.textContent = shortName.toUpperCase();
}

function renderStudioCane(mood = 'happy', { celebrateCombo = false } = {}) {
  const cane = currentCane();
  el.studioStage.dataset.stage = cane.stage || 'candyshop';
  el.studioCaneMount.innerHTML = renderCaneSVG(cane, { mood });
  if (document.activeElement !== el.nameInput) {
    el.nameInput.value = cane.name;
  }
  syncNameLabels(cane.name);
  return updateComboBadge(cane, { celebrate: celebrateCombo });
}

function renderSlots() {
  el.wardrobeSlots.innerHTML = state.slots
    .map((slot, i) => {
      const safeName = escapeHtml(slot.name || 'Cane');
      return `
      <button
        type="button"
        class="slot-btn ${i === state.activeSlot ? 'is-active' : ''}"
        data-slot="${i}"
        aria-label="Candy Cane Slot ${i + 1}: ${safeName}"
        aria-pressed="${i === state.activeSlot}"
        title="${safeName}"
      >${i + 1}</button>
    `;
    })
    .join('');

  el.wardrobeSlots.querySelectorAll('.slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeSlot = Number(btn.dataset.slot);
      lastComboId = null;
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
      <span>${escapeHtml(cat.label)}</span>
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
    } else if (activeCategory === 'stage') {
      const bg = item.swatch || item.bg || STAGE_STYLES[item.id]?.swatch || '#FFFDF8';
      swatchStyle = `background: ${bg};`;
    }
    return `
      <button
        type="button"
        class="item-btn ${selected ? 'is-selected' : ''}"
        data-item="${item.id}"
        aria-pressed="${selected}"
      >
        <span class="item-swatch" style="${swatchStyle}">${activeCategory === 'flavor' ? '' : item.icon}</span>
        <span class="item-name">${escapeHtml(item.name)}</span>
      </button>
    `;
  }).join('');

  el.itemGrid.querySelectorAll('.item-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.item;
      const item = findItem(activeCategory, id);
      const prevComboId = lastComboId;
      currentCane()[activeCategory] = id;
      saveState();
      sfx.boing();
      const combo = renderStudioCane('celebrate', { celebrateCombo: true });
      animateStudioCane('anim-boing');
      renderItems();
      const newComboTriggered = Boolean(combo && (combo.id || combo.name || combo.title || combo.label) !== prevComboId);
      if (!newComboTriggered) {
        if (item?.quip) sayInStudio(item.quip);
        spawnFloatWord(['SWAG!', 'MINTY!', 'SWEET!', 'FANCY!', 'DRIP!'][Math.floor(Math.random() * 5)]);
      }
    });
  });
}

function renderScoreboardAndBadges() {
  el.scoreYou.textContent = String(state.scores.you);
  el.scoreCane.textContent = String(state.scores.cane);
  const streak = state.streak || 0;
  if (el.streakPill) {
    el.streakPill.hidden = streak < 2;
    el.streakPill.textContent = `🔥 ${streak}`;
  }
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
    const selected = b.dataset.diff === state.difficulty;
    b.classList.toggle('is-selected', selected);
    b.setAttribute('aria-pressed', String(selected));
  });
  renderScoreboardAndBadges();
}

function renderAllStudio({ celebrateCombo = false } = {}) {
  renderStudioCane('happy', { celebrateCombo });
  renderSlots();
  renderCategories();
  renderItems();
  renderScoreboardAndBadges();
}

// ---------------- PROP-POWERED REACTIONS ----------------
function playGuitarRiff() {
  sfx.danceNote(0);
  setTimeout(() => sfx.danceNote(2), 95);
  setTimeout(() => sfx.danceNote(3), 190);
}

function triggerPropReaction(cane, fallbackAnim = 'anim-boing') {
  if (cane.prop === 'chicken') {
    if (typeof sfx.squawk === 'function') sfx.squawk();
    else sfx.giggle();
    animateStudioCane('anim-wiggle', 'shocked');
    spawnFloatWord('BAWK!!');
    sayInStudio('BAWK BAWK!! Never underestimate the tactical rubber chicken!');
    return true;
  }
  if (cane.prop === 'guitar') {
    playGuitarRiff();
    animateStudioCane('anim-dance', 'celebrate');
    spawnFloatWord('🎵 🎸');
    sayInStudio('SHREDDING A SWEET PEPPERMINT POWER CHORD!!');
    return true;
  }
  if (cane.prop === 'wand') {
    sfx.powerup();
    animateStudioCane(fallbackAnim, 'celebrate');
    spawnFloatWord('✨ ⭐');
    fireConfetti(18);
    sayInStudio('ABRACADABRA! Double frosting for everyone!');
    return true;
  }
  if (cane.outfit === 'jetpack' || cane.shoes === 'rockets') {
    sfx.powerup();
    animateStudioCane('anim-flip', 'celebrate');
    spawnFloatWord('🚀 BLASTOFF!');
    fireConfetti(20);
    sayInStudio('3... 2... 1... MARSHMALLOW THRUSTERS ENGAGED!');
    return true;
  }
  return false;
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
  if (el.appShell) {
    el.appShell.classList.toggle('in-game', view === 'game');
  }

  el.navTabs.forEach((tab) => {
    const isActive = tab.dataset.view === view;
    tab.classList.toggle('is-active', isActive);
    if (isActive) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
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
    bestMs: state.records.slapBestMs,
    bestRound: state.records.danceBestRound,
    setMeta: (txt) => { el.activeGameMeta.textContent = txt; },
    onResult: (res) => {
      if (res.outcome === 'win') {
        state.scores.you++;
        state.streak = (state.streak || 0) + 1;
        fireConfetti(70);
        if (res.game === 'ttt') state.records.tttWins++;
        if (res.game === 'snowball') state.records.snowWins++;
      } else if (res.outcome === 'lose') {
        state.scores.cane++;
        state.streak = 0;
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
  const stageId = cane.stage || 'candyshop';
  const palette = STAGE_STYLES[stageId] || STAGE_STYLES.candyshop;
  const combo = detectCombo(cane);
  const canvas = el.cardCanvas;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // Background gradient matching active Stage World
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, palette.cardBg[0]);
  grad.addColorStop(0.5, palette.cardBg[1]);
  grad.addColorStop(1, palette.cardBg[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Outer comic border
  ctx.strokeStyle = '#2A1116';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Top header ribbon
  ctx.fillStyle = palette.header;
  ctx.fillRect(42, 42, W - 84, 98);
  ctx.strokeStyle = '#2A1116';
  ctx.lineWidth = 7;
  ctx.strokeRect(42, 42, W - 84, 98);

  ctx.fillStyle = '#FFFDF8';
  ctx.font = '700 44px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((cane.name || 'CANE').toUpperCase(), W / 2, 106, W - 120);

  // Spotlight stage box with matching stage world backdrop
  const stageGrad = ctx.createLinearGradient(56, 162, 56, 662);
  stageGrad.addColorStop(0, palette.stageBg[0]);
  stageGrad.addColorStop(1, palette.stageBg[1]);
  ctx.fillStyle = stageGrad;
  ctx.beginPath();
  ctx.roundRect(56, 162, W - 112, 500, 26);
  ctx.fill();
  ctx.stroke();

  // Subtle decorative stars on dark worlds
  if (palette.dark) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    const stars = [
      [110, 215, 4], [610, 210, 5], [148, 310, 3], [575, 325, 3.5],
      [115, 470, 3.5], [605, 495, 4], [190, 225, 2.5], [520, 200, 3],
    ];
    for (const [sx, sy, sr] of stars) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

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

  // Optional combo ribbon on stage corner
  if (combo) {
    const comboText = `${combo.icon || combo.emoji || '✨'} ${(combo.name || combo.title || combo.label || 'COMBO').toUpperCase()}`;
    ctx.save();
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#2A1116';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(140, 610, W - 280, 42, 21);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2A1116';
    ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(comboText, W / 2, 639, W - 310);
    ctx.restore();
  }

  // Stats Footer Box
  ctx.fillStyle = '#FFE4B5';
  ctx.strokeStyle = '#2A1116';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(56, 686, W - 112, 232, 24);
  ctx.fill();
  ctx.stroke();

  const flavorName = findItem('flavor', cane.flavor)?.name || 'Peppermint';
  const hatName = findItem('hat', cane.hat)?.name || 'None';
  const propName = findItem('prop', cane.prop)?.name || 'None';
  const stageName = findItem('stage', stageId)?.name || 'Candy Shop';

  ctx.fillStyle = '#2A1116';
  ctx.textAlign = 'left';
  ctx.font = '700 26px Fredoka, sans-serif';
  ctx.fillText(`FLAVOR: ${flavorName}  •  STAGE: ${stageName}`, 84, 738, W - 168);
  ctx.fillText(`HAT: ${hatName}`, 84, 784, W - 168);
  ctx.fillText(`SIGNATURE PROP: ${propName}`, 84, 830, W - 168);

  ctx.fillStyle = '#E6263F';
  ctx.font = '700 29px Fredoka, sans-serif';
  const streakNote = (state.streak || 0) >= 2 ? `  •  🔥 ${state.streak}` : '';
  ctx.fillText(`SCORE: YOU ${state.scores.you}  •  CANE ${state.scores.cane}${streakNote}`, 84, 888, W - 168);

  // Pre-build shareable PNG file so navigator.share runs synchronously inside the tap handler (iOS Safari requirement)
  cachedCardFile = null;
  el.btnShareCard.hidden = true;
  const slug = (cane.name || 'candy-cane').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'candy-cane';
  const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (pngBlob) {
    const file = new File([pngBlob], `${slug}-card.png`, { type: 'image/png' });
    if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
      cachedCardFile = file;
      el.btnShareCard.hidden = false;
    }
  }

  if (typeof el.cardDialog.showModal === 'function') {
    el.cardDialog.showModal();
  }
}

// ---------------- EVENT WIRING ----------------
function syncSoundUI() {
  el.soundIcon.textContent = state.sound ? '🔊' : '🔇';
  el.btnSound.setAttribute('aria-pressed', String(state.sound));
  el.btnSound.title = state.sound ? 'Sound On' : 'Sound Off';
}

el.btnSound.addEventListener('click', () => {
  state.sound = !state.sound;
  sfx.setEnabled(state.sound);
  syncSoundUI();
  saveState();
  if (state.sound) sfx.pop();
});

el.nameInput.addEventListener('input', (e) => {
  currentCane().name = e.target.value;
  syncNameLabels(e.target.value);
  saveState();
});

el.nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    el.nameInput.blur();
  }
});

el.nameInput.addEventListener('blur', () => {
  const trimmed = currentCane().name.trim();
  const finalName = trimmed || 'Cane';
  currentCane().name = finalName;
  el.nameInput.value = finalName;
  syncNameLabels(finalName);
  renderSlots();
  saveState();
});

el.btnRandomName.addEventListener('click', () => {
  currentCane().name = randomName();
  saveState();
  sfx.pop();
  renderStudioCane('celebrate');
  renderSlots();
  animateStudioCane('anim-wiggle');
  sayInStudio(`Call me ${currentCane().name} from now on!`);
});

el.btnChaos.addEventListener('click', () => {
  state.slots[state.activeSlot] = randomCane(false);
  saveState();
  sfx.powerup();
  fireConfetti(45);
  renderAllStudio({ celebrateCombo: true });
  animateStudioCane('anim-flip', 'celebrate');
  sayInStudio(`TA-DA!! Behold ${currentCane().name}!!`);
  spawnFloatWord('CHAOS!!');
});

el.canePokeTarget.addEventListener('click', () => {
  pokeCount++;
  const cane = currentCane();
  const isFlip = pokeCount % 4 === 0;
  if (isFlip) {
    sfx.powerup();
    animateStudioCane('anim-flip', 'celebrate');
    if (cane.outfit === 'jetpack' || cane.shoes === 'rockets') {
      spawnFloatWord('🚀 BLASTOFF!');
      sayInStudio('ROCKET BACKFLIP!! Ground control, we have sugar!');
    } else {
      spawnFloatWord('BACKFLIP!!');
      sayInStudio(POKE_QUIPS[pokeCount % POKE_QUIPS.length]);
    }
    fireConfetti(25);
    return;
  }

  if (pokeCount % 2 === 1 && triggerPropReaction(cane, 'anim-boing')) {
    return;
  }

  sfx.giggle();
  animateStudioCane(pokeCount % 2 === 0 ? 'anim-wiggle' : 'anim-boing', 'shocked');
  spawnFloatWord(['HEHE!', 'BOING!', 'BONK!', 'MINTY!', 'TICKLES!'][pokeCount % 5]);
  sayInStudio(POKE_QUIPS[pokeCount % POKE_QUIPS.length]);
});

document.querySelectorAll('.trick-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const trick = btn.dataset.trick;
    const cane = currentCane();
    if (trick === 'flip') {
      if (cane.outfit === 'jetpack' || cane.shoes === 'rockets') {
        sfx.powerup();
        animateStudioCane('anim-flip', 'celebrate');
        spawnFloatWord('🚀 BLASTOFF!');
        fireConfetti(22);
        sayInStudio('ORBITAL CANDY FLIP! Watch out for low-flying cookies!');
      } else {
        sfx.powerup();
        animateStudioCane('anim-flip', 'celebrate');
        spawnFloatWord('360° FLIP!');
        sayInStudio('Nailed the landing! Give me a 10 out of 10!');
      }
    } else if (trick === 'dance') {
      if (cane.prop === 'guitar') {
        playGuitarRiff();
        animateStudioCane('anim-dance', 'celebrate');
        spawnFloatWord('🎵 🎸');
        sayInStudio('ROCK AND ROLL PEPPERMINT SOLO!!');
      } else if (cane.prop === 'chicken') {
        if (typeof sfx.squawk === 'function') sfx.squawk();
        else sfx.giggle();
        animateStudioCane('anim-dance', 'celebrate');
        spawnFloatWord('BAWK!!');
        sayInStudio('DO THE FUNKY RUBBER CHICKEN!!');
      } else {
        sfx.danceNote(0);
        setTimeout(() => sfx.danceNote(2), 140);
        setTimeout(() => sfx.danceNote(3), 280);
        animateStudioCane('anim-dance', 'celebrate');
        spawnFloatWord('GROOVY!');
        sayInStudio('Check out these peppermint dance moves!');
      }
    } else if (trick === 'flex') {
      if (cane.prop === 'wand') {
        sfx.powerup();
        animateStudioCane('anim-flex', 'celebrate');
        spawnFloatWord('✨ ⭐');
        fireConfetti(18);
        sayInStudio('BEHOLD MY MAGICAL STAR-POWDER MUSCLES!');
      } else if (cane.outfit === 'jetpack' || cane.shoes === 'rockets') {
        sfx.powerup();
        animateStudioCane('anim-flex', 'smug');
        spawnFloatWord('🚀 BLASTOFF!');
        sayInStudio('MAXIMUM THRUST! 100% ROCKET-POWERED SUGAR!');
      } else if (cane.prop === 'chicken') {
        if (typeof sfx.squawk === 'function') sfx.squawk();
        else sfx.boing();
        animateStudioCane('anim-flex', 'smug');
        spawnFloatWord('BAWK!!');
        sayInStudio('Even my rubber chicken lifts weights!');
      } else {
        sfx.boing();
        animateStudioCane('anim-flex', 'smug');
        spawnFloatWord('PURE SUGAR!');
        sayInStudio('100% solid hard-candy muscle right here!');
      }
    } else if (trick === 'tickle') {
      if (cane.prop === 'chicken') {
        if (typeof sfx.squawk === 'function') sfx.squawk();
        else sfx.giggle();
        animateStudioCane('anim-wiggle', 'shocked');
        spawnFloatWord('BAWK!!');
        sayInStudio('HEY! You squeezed my rubber chicken!!');
      } else if (cane.prop === 'wand') {
        sfx.powerup();
        animateStudioCane('anim-wiggle', 'celebrate');
        spawnFloatWord('✨ ⭐');
        sayInStudio('WHOA! Accidental sparkle spell!!');
      } else if (cane.prop === 'guitar') {
        playGuitarRiff();
        animateStudioCane('anim-wiggle', 'shocked');
        spawnFloatWord('🎵 🎸');
        sayInStudio('ACK! You strummed my ticklish strings!!');
      } else {
        sfx.giggle();
        animateStudioCane('anim-wiggle', 'shocked');
        spawnFloatWord('AHAHAHA!');
        sayInStudio('STOP!! My frosting is falling off!!');
      }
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
  const slug = (currentCane().name || 'candy-cane').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'candy-cane';
  link.download = `${slug}-card.png`;
  link.href = el.cardCanvas.toDataURL('image/png');
  link.click();
  sfx.pop();
});

el.btnShareCard.addEventListener('click', () => {
  if (!cachedCardFile || typeof navigator.share !== 'function') return;
  navigator.share({
    title: `${currentCane().name} — Cane Royale`,
    files: [cachedCardFile],
  }).catch(() => {
    // User cancelled share
  });
});

// Init
sfx.setEnabled(state.sound);
syncSoundUI();
renderAllStudio({ celebrateCombo: false });

// Support optional hash deep links (#arcade, #ttt, #slap, #snowball, #dance)
const initHash = location.hash.replace('#', '');
if (initHash === 'arcade') switchView('arcade');
else if (GAME_MAP[initHash]) startGame(initHash);
