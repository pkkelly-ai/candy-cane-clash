import { renderCaneSVG } from '../cane-svg.js';
import { sfx } from '../sound.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function mountSnowballGame({ mount, cane, difficulty, setMeta, onResult, onExit }) {
  mount.innerHTML = `
    <div class="arena-box snow-arena">
      <div class="snow-hud">
        <div class="hp-wrap">
          <span>🍬</span>
          <div class="hp-track"><div class="hp-fill cane" id="hp-cane" style="width:100%"></div></div>
        </div>
        <div class="hp-wrap">
          <span>YOU</span>
          <div class="hp-track"><div class="hp-fill you" id="hp-you" style="width:100%"></div></div>
        </div>
      </div>

      <div class="snow-canvas-wrap" id="snow-wrap">
        <canvas id="snow-canvas"></canvas>
      </div>

      <div class="snow-controls-hint">
        Drag your finger (or use ◀ ▶ keys) to dodge! Catch ☕ for Triple Shot &amp; 🧁 to Heal!
      </div>
    </div>
  `;

  const wrap = mount.querySelector('#snow-wrap');
  const canvas = mount.querySelector('#snow-canvas');
  const ctx = canvas.getContext('2d');
  const hpCaneEl = mount.querySelector('#hp-cane');
  const hpYouEl = mount.querySelector('#hp-you');

  // Rasterize 3 expressive dressed-up Candy Cane SVG sprites for 60fps canvas boss
  const spriteUrls = [];
  function makeCaneSprite(mood) {
    const img = new Image();
    const svgStr = renderCaneSVG(cane, { mood, animate: false });
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    spriteUrls.push(url);
    img.src = url;
    return img;
  }

  const caneSprites = {
    smug: makeCaneSprite('smug'),
    shocked: makeCaneSprite('shocked'),
    angry: makeCaneSprite('angry'),
  };

  const cfg = {
    kid: { caneHp: 12, youHp: 6, fireRate: 1.05, projSpeed: 195 },
    normal: { caneHp: 18, youHp: 5, fireRate: 0.72, projSpeed: 260 },
    turbo: { caneHp: 24, youHp: 4, fireRate: 0.48, projSpeed: 335 },
  }[difficulty] || { caneHp: 18, youHp: 5, fireRate: 0.72, projSpeed: 260 };

  let W = 360;
  let H = 440;
  let rafId = null;
  let destroyed = false;
  let ended = false;

  const snowflakes = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.5 + Math.random() * 2.5,
    s: 20 + Math.random() * 40,
  }));

  const state = {
    caneHp: cfg.caneHp,
    youHp: cfg.youHp,
    caneX: 180,
    caneVx: 135,
    caneHitFlash: 0,
    caneTaunt: 'Catch THIS!',
    tauntTimer: 2,
    phase2Triggered: false,
    playerX: 180,
    targetX: 180,
    playerInvuln: 0,
    tripleTimer: 0,
    youShotCd: 0,
    caneShotCd: 0.8,
    powerCd: 6,
    shakeTimer: 0,
    shakeMag: 0,
    youBalls: [],
    caneBalls: [],
    powerups: [],
    particles: [],
    popups: [],
    snowflakes,
    shields: [
      { rx: 0.22, hp: 5 },
      { rx: 0.5, hp: 5 },
      { rx: 0.78, hp: 5 },
    ],
    keys: { left: false, right: false },
  };

  function resetMatch() {
    ended = false;
    state.caneHp = cfg.caneHp;
    state.youHp = cfg.youHp;
    state.caneX = W / 2;
    state.caneVx = 135 * (Math.random() < 0.5 ? 1 : -1);
    state.caneHitFlash = 0;
    state.caneTaunt = 'Catch THIS!';
    state.tauntTimer = 2;
    state.phase2Triggered = false;
    state.playerX = W / 2;
    state.targetX = W / 2;
    state.playerInvuln = 0;
    state.tripleTimer = 0;
    state.youShotCd = 0;
    state.caneShotCd = 0.8;
    state.powerCd = 5.5;
    state.shakeTimer = 0;
    state.shakeMag = 0;
    state.youBalls.length = 0;
    state.caneBalls.length = 0;
    state.powerups.length = 0;
    state.particles.length = 0;
    state.popups.length = 0;
    state.shields = [
      { rx: 0.22, hp: 5 },
      { rx: 0.5, hp: 5 },
      { rx: 0.78, hp: 5 },
    ];
    lastTs = performance.now();
    updateHud();
  }

  function resize() {
    const rect = wrap.getBoundingClientRect();
    W = Math.max(280, Math.floor(rect.width));
    H = Math.max(340, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.playerX = Math.min(W - 34, Math.max(34, state.playerX));
    state.targetX = state.playerX;
    state.caneX = Math.min(W - 50, Math.max(50, state.caneX));
  }

  resize();
  state.playerX = W / 2;
  state.targetX = W / 2;
  state.caneX = W / 2;

  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  function setPointer(clientX) {
    const rect = canvas.getBoundingClientRect();
    state.targetX = Math.min(W - 30, Math.max(30, clientX - rect.left));
  }

  let pointerActive = false;
  let activePointerId = null;
  const onDown = (e) => {
    pointerActive = true;
    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    setPointer(e.clientX);
  };
  const onMove = (e) => {
    if (pointerActive || e.pointerType === 'mouse') setPointer(e.clientX);
  };
  const onUp = (e) => {
    if (activePointerId !== null && e?.pointerId === activePointerId) {
      try {
        canvas.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if already released
      }
      activePointerId = null;
    }
    pointerActive = false;
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = true;
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointercancel', onUp);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function burst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        color,
        r: 3 + Math.random() * 4,
      });
    }
  }

  function addPopup(x, y, text, color = '#FFE135') {
    state.popups.push({
      x: Math.min(W - 44, Math.max(44, x)),
      y,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  function triggerShake(duration, magnitude) {
    state.shakeTimer = Math.max(state.shakeTimer, duration);
    state.shakeMag = Math.max(state.shakeMag, magnitude);
  }

  function updateHud() {
    hpCaneEl.style.width = `${Math.max(0, (state.caneHp / cfg.caneHp) * 100)}%`;
    hpYouEl.style.width = `${Math.max(0, (state.youHp / cfg.youHp) * 100)}%`;
    setMeta(state.tripleTimer > 0 ? '☕ TRIPLE SHOT!' : `HP ${state.youHp}/${cfg.youHp}`);
  }

  function endMatch(won) {
    ended = true;
    if (won) sfx.winFanfare();
    else sfx.loseTrombone();
    onResult({ game: 'snowball', outcome: won ? 'win' : 'lose' });

    const safeName = esc(cane.name);
    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="result-box">
        <div class="result-emoji">${won ? '⛄🏆' : '❄️😈'}</div>
        <h3>${won ? 'SNOWBALL CHAMPION!' : 'SNOWED UNDER!'}</h3>
        <p class="result-quote">${
          won
            ? `"BRRR!! You buried ${safeName} in a peppermint snowdrift!"`
            : `"HAHA! ${safeName} rules the Gingerbread Fortress!"`
        }</p>
        <div class="result-actions">
          <button type="button" class="play-game-btn" id="snow-again">Play Again</button>
          <button type="button" class="mini-btn" id="snow-back">All Games</button>
        </div>
      </div>
    `;
    mount.querySelector('.arena-box').appendChild(overlay);
    overlay.querySelector('#snow-again').addEventListener('click', () => {
      overlay.remove();
      sfx.pop();
      resetMatch();
    });
    overlay.querySelector('#snow-back').addEventListener('click', onExit);
  }

  let lastTs = performance.now();
  function loop(ts) {
    if (destroyed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!ended) update(dt);
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function update(dt) {
    const rage = state.caneHp <= cfg.caneHp * 0.5;

    // Player movement
    if (state.keys.left) state.targetX = Math.max(30, state.targetX - 360 * dt);
    if (state.keys.right) state.targetX = Math.min(W - 30, state.targetX + 360 * dt);
    state.playerX += (state.targetX - state.playerX) * Math.min(1, dt * 16);

    if (state.playerInvuln > 0) state.playerInvuln -= dt;
    if (state.caneHitFlash > 0) state.caneHitFlash -= dt;
    if (state.tripleTimer > 0) state.tripleTimer -= dt;
    if (state.tauntTimer > 0) state.tauntTimer -= dt;
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.shakeTimer === 0) state.shakeMag = 0;
    }

    // Cane boss movement
    const speedMult = rage ? 1.48 : 1;
    state.caneX += state.caneVx * speedMult * dt;
    if (state.caneX < 52) {
      state.caneX = 52;
      state.caneVx = Math.abs(state.caneVx);
    } else if (state.caneX > W - 52) {
      state.caneX = W - 52;
      state.caneVx = -Math.abs(state.caneVx);
    }

    // Player auto-fire snowballs
    state.youShotCd -= dt;
    if (state.youShotCd <= 0) {
      state.youShotCd = state.tripleTimer > 0 ? 0.28 : 0.42;
      sfx.snowThrow();
      const py = H - 56;
      state.youBalls.push({ x: state.playerX, y: py, vx: 0, vy: -420, r: 9 });
      if (state.tripleTimer > 0) {
        state.youBalls.push({ x: state.playerX - 12, y: py, vx: -85, vy: -400, r: 8 });
        state.youBalls.push({ x: state.playerX + 12, y: py, vx: 85, vy: -400, r: 8 });
      }
    }

    // Cane attacks (Phase 2 Rage Mode occasionally fires a 3-way gumdrop spread!)
    state.caneShotCd -= dt;
    if (state.caneShotCd <= 0) {
      state.caneShotCd = cfg.fireRate * (rage ? 0.72 : 1) * (0.85 + Math.random() * 0.35);
      const aimX = Math.max(-130, Math.min(130, (state.playerX - state.caneX) * 0.35));
      const gumdropColors = ['#FF4D8D', '#FFB703', '#7B4DFF'];

      if (rage && Math.random() < 0.4) {
        [-105, 0, 105].forEach((spread, idx) => {
          state.caneBalls.push({
            x: state.caneX,
            y: 96,
            vx: Math.max(-185, Math.min(185, aimX * 0.65 + spread)),
            vy: cfg.projSpeed * 1.12,
            r: 12,
            kind: 'gumdrop',
            color: gumdropColors[idx % gumdropColors.length],
          });
        });
      } else {
        const isGumdrop = Math.random() < 0.38;
        state.caneBalls.push({
          x: state.caneX,
          y: 96,
          vx: aimX,
          vy: cfg.projSpeed * (rage ? 1.15 : 1),
          r: isGumdrop ? 13 : 10,
          kind: isGumdrop ? 'gumdrop' : 'snow',
          color: isGumdrop ? gumdropColors[Math.floor(Math.random() * gumdropColors.length)] : '#FFF',
        });
      }
    }

    // Power-up drops (Hot Cocoa & Marshmallow Heal)
    state.powerCd -= dt;
    if (state.powerCd <= 0) {
      state.powerCd = 7 + Math.random() * 3;
      const shouldHeal = state.youHp < cfg.youHp && Math.random() < 0.45;
      state.powerups.push({
        x: 40 + Math.random() * (W - 80),
        y: 90,
        vy: shouldHeal ? 116 : 122,
        kind: shouldHeal ? 'heal' : 'triple',
      });
    }

    const shieldY = H - 118;

    // Update player snowballs
    for (let i = state.youBalls.length - 1; i >= 0; i--) {
      const b = state.youBalls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20) {
        state.youBalls.splice(i, 1);
        continue;
      }
      // Hit Cane boss?
      if (Math.hypot(b.x - state.caneX, b.y - 68) < 44) {
        state.youBalls.splice(i, 1);
        state.caneHp--;
        state.caneHitFlash = 0.24;
        sfx.bonk();
        burst(b.x, b.y, '#FFFFFF', 10);
        triggerShake(0.11, 3.2);
        addPopup(b.x, b.y - 8, Math.random() < 0.5 ? 'BONK!' : 'POW!', '#FFE135');

        if (!state.phase2Triggered && state.caneHp > 0 && state.caneHp <= cfg.caneHp * 0.5) {
          state.phase2Triggered = true;
          state.caneTaunt = 'PHASE 2: SUGAR STORM!';
          state.tauntTimer = 2.6;
          triggerShake(0.24, 5.5);
          addPopup(W / 2, 134, 'SUGAR STORM!', '#FF4D8D');
          sfx.squawk();
        } else if (Math.random() < 0.35) {
          state.caneTaunt = ['HEY!!', 'COLD!!', 'MY HAT!!', 'BONK?!'][Math.floor(Math.random() * 4)];
          state.tauntTimer = 1.1;
        }
        updateHud();
        if (state.caneHp <= 0) {
          burst(state.caneX, 68, '#FFB703', 28);
          endMatch(true);
          return;
        }
      }
    }

    // Update cane projectiles
    for (let i = state.caneBalls.length - 1; i >= 0; i--) {
      const b = state.caneBalls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > H + 20) {
        state.caneBalls.splice(i, 1);
        continue;
      }

      // Check Gingerbread Shields (hitbox matches crumbling visual width)
      let hitShield = false;
      for (const s of state.shields) {
        if (s.hp <= 0) continue;
        const sx = s.rx * W;
        const halfW = (24 + s.hp * 6) / 2;
        if (Math.abs(b.x - sx) < halfW && Math.abs(b.y - shieldY) < 16) {
          s.hp--;
          burst(b.x, b.y, '#C68642', 8);
          sfx.pop();
          hitShield = true;
          break;
        }
      }
      if (hitShield) {
        state.caneBalls.splice(i, 1);
        continue;
      }

      // Hit Player?
      if (state.playerInvuln <= 0 && Math.hypot(b.x - state.playerX, b.y - (H - 42)) < 26) {
        state.caneBalls.splice(i, 1);
        state.youHp--;
        state.playerInvuln = 0.85;
        sfx.foul();
        burst(state.playerX, H - 42, '#FF4D8D', 14);
        triggerShake(0.22, 6.5);
        addPopup(state.playerX, H - 68, 'BONK!', '#FF4D8D');
        updateHud();
        if (state.youHp <= 0) {
          endMatch(false);
          return;
        }
      }
    }

    // Powerups
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      p.y += p.vy * dt;
      if (Math.hypot(p.x - state.playerX, p.y - (H - 42)) < 32) {
        state.powerups.splice(i, 1);
        sfx.powerup();
        if (p.kind === 'heal') {
          if (state.youHp < cfg.youHp) {
            state.youHp = Math.min(cfg.youHp, state.youHp + 1);
            burst(state.playerX, H - 42, '#18B89A', 16);
            addPopup(state.playerX, H - 68, '+1 HP!', '#48F5C2');
          } else {
            state.tripleTimer = Math.max(state.tripleTimer, 4);
            burst(state.playerX, H - 42, '#FFB703', 14);
            addPopup(state.playerX, H - 68, 'TRIPLE!', '#FFE135');
          }
        } else {
          state.tripleTimer = 5.5;
          burst(state.playerX, H - 42, '#FFB703', 14);
          addPopup(state.playerX, H - 68, 'TRIPLE!', '#FFE135');
        }
        updateHud();
      } else if (p.y > H + 20) {
        state.powerups.splice(i, 1);
      }
    }

    // Particles, Popups & Snow
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    for (const f of state.snowflakes) {
      f.y += (f.s * dt) / H;
      if (f.y > 1) { f.y = 0; f.x = Math.random(); }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();

    if (state.shakeTimer > 0 && state.shakeMag > 0) {
      const dx = (Math.random() - 0.5) * state.shakeMag * 2;
      const dy = (Math.random() - 0.5) * state.shakeMag * 2;
      ctx.translate(dx, dy);
    }

    // Snowflakes
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (const f of state.snowflakes) {
      ctx.beginPath();
      ctx.arc(f.x * W, f.y * H, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snowy Roof ledge for Cane
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#2A1116';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(12, 92, W - 24, 16, 8);
    ctx.fill();
    ctx.stroke();

    // Dressed-up Candy Cane Boss (smug / shocked on hit / angry in Phase 2)
    const activeSprite = state.caneHitFlash > 0
      ? caneSprites.shocked
      : state.caneHp <= cfg.caneHp * 0.5
        ? caneSprites.angry
        : caneSprites.smug;

    ctx.save();
    ctx.translate(state.caneX, 58);
    if (state.caneHitFlash > 0) {
      ctx.rotate(Math.sin(performance.now() * 0.08) * 0.25);
      ctx.scale(1.12, 0.88);
    }
    if (activeSprite.complete && activeSprite.naturalWidth) {
      ctx.drawImage(activeSprite, -46, -54, 92, 108);
    }
    ctx.restore();

    // Cane Taunt Bubble
    if (state.tauntTimer > 0) {
      ctx.save();
      ctx.font = '700 13px Fredoka, sans-serif';
      const tw = ctx.measureText(state.caneTaunt).width + 18;
      const bx = Math.min(W - tw - 8, Math.max(8, state.caneX - tw / 2));
      ctx.fillStyle = state.caneTaunt.includes('PHASE 2') ? '#FFE135' : '#FFF';
      ctx.strokeStyle = '#2A1116';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, 112, tw, 24, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2A1116';
      ctx.textAlign = 'center';
      ctx.fillText(state.caneTaunt, bx + tw / 2, 129);
      ctx.restore();
    }

    // Gingerbread Shields
    const shieldY = H - 118;
    for (const s of state.shields) {
      if (s.hp <= 0) continue;
      const sx = s.rx * W;
      const w = 24 + s.hp * 6;
      ctx.fillStyle = '#C67D3B';
      ctx.strokeStyle = '#2A1116';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(sx - w / 2, shieldY - 10, w, 20, 8);
      ctx.fill();
      ctx.stroke();
      // White frosting squiggle
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - w / 2 + 6, shieldY);
      ctx.lineTo(sx + w / 2 - 6, shieldY);
      ctx.stroke();
    }

    // Powerups (Hot Cocoa & Marshmallow Heal)
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    for (const p of state.powerups) {
      ctx.fillText(p.kind === 'heal' ? '🧁' : '☕', p.x, p.y + 8);
    }

    // Player Snowballs
    for (const b of state.youBalls) {
      ctx.fillStyle = state.tripleTimer > 0 ? '#FFE135' : '#FFFFFF';
      ctx.strokeStyle = '#2A1116';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cane Projectiles
    for (const b of state.caneBalls) {
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#2A1116';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player Sled Hero
    const blink = state.playerInvuln > 0 && Math.floor(state.playerInvuln * 16) % 2 === 0;
    if (!blink) {
      const px = state.playerX;
      const py = H - 38;
      // Sled base
      ctx.fillStyle = '#18B89A';
      ctx.strokeStyle = '#2A1116';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px - 26, py - 8, 52, 20, 10);
      ctx.fill();
      ctx.stroke();
      // Cannon dome
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.arc(px, py - 10, 13, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Snowball nozzle
      ctx.fillStyle = '#E6263F';
      ctx.fillRect(px - 5, py - 26, 10, 14);
      ctx.strokeRect(px - 5, py - 26, 10, 14);
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Comic Hit Text
    ctx.textAlign = 'center';
    ctx.font = '700 18px Fredoka, sans-serif';
    ctx.lineJoin = 'round';
    for (const pop of state.popups) {
      ctx.globalAlpha = Math.min(1, pop.life / (pop.maxLife * 0.45));
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2A1116';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function cleanup() {
    destroyed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointercancel', onUp);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    spriteUrls.forEach((url) => URL.revokeObjectURL(url));
  }

  updateHud();
  rafId = requestAnimationFrame(loop);
  return cleanup;
}
