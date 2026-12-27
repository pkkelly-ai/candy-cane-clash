import { renderCaneSVG } from '../cane-svg.js';
import { sfx } from '../sound.js';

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
        Drag your finger (or use ◀ ▶ keys) to dodge! Auto-snowballs fire while you move!
      </div>
    </div>
  `;

  const wrap = mount.querySelector('#snow-wrap');
  const canvas = mount.querySelector('#snow-canvas');
  const ctx = canvas.getContext('2d');
  const hpCaneEl = mount.querySelector('#hp-cane');
  const hpYouEl = mount.querySelector('#hp-you');

  // Rasterize the dressed-up Candy Cane SVG into an Image for 60fps canvas boss!
  const caneImg = new Image();
  const svgStr = renderCaneSVG(cane, { mood: 'smug', animate: false });
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  caneImg.src = svgUrl;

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

  const state = {
    caneHp: cfg.caneHp,
    youHp: cfg.youHp,
    caneX: 180,
    caneVx: 135,
    caneHitFlash: 0,
    caneTaunt: 'Catch THIS!',
    tauntTimer: 2,
    playerX: 180,
    targetX: 180,
    playerInvuln: 0,
    tripleTimer: 0,
    youShotCd: 0,
    caneShotCd: 0.8,
    powerCd: 6,
    youBalls: [],
    caneBalls: [],
    powerups: [],
    particles: [],
    snowflakes: Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      s: 20 + Math.random() * 40,
    })),
    shields: [
      { rx: 0.22, hp: 5 },
      { rx: 0.5, hp: 5 },
      { rx: 0.78, hp: 5 },
    ],
    keys: { left: false, right: false },
  };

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
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  function setPointer(clientX) {
    const rect = canvas.getBoundingClientRect();
    state.targetX = Math.min(W - 30, Math.max(30, clientX - rect.left));
  }

  let pointerActive = false;
  const onDown = (e) => {
    pointerActive = true;
    setPointer(e.clientX);
  };
  const onMove = (e) => {
    if (pointerActive || e.pointerType === 'mouse') setPointer(e.clientX);
  };
  const onUp = () => { pointerActive = false; };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') state.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') state.keys.right = true;
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') state.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') state.keys.right = false;
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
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

    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.innerHTML = `
      <div class="result-box">
        <div class="result-emoji">${won ? '⛄🏆' : '❄️😈'}</div>
        <h3>${won ? 'SNOWBALL CHAMPION!' : 'SNOWED UNDER!'}</h3>
        <p class="result-quote">${
          won
            ? `"BRRR!! You buried ${cane.name} in a peppermint snowdrift!"`
            : `"HAHA! ${cane.name} rules the Gingerbread Fortress!"`
        }</p>
        <div class="result-actions">
          <button type="button" class="play-game-btn" id="snow-again">Play Again</button>
          <button type="button" class="mini-btn" id="snow-back">All Games</button>
        </div>
      </div>
    `;
    mount.querySelector('.arena-box').appendChild(overlay);
    overlay.querySelector('#snow-again').addEventListener('click', () => {
      cleanup();
      mountSnowballGame({ mount, cane, difficulty, setMeta, onResult, onExit });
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

    // Cane attacks
    state.caneShotCd -= dt;
    if (state.caneShotCd <= 0) {
      state.caneShotCd = cfg.fireRate * (rage ? 0.72 : 1) * (0.85 + Math.random() * 0.35);
      const aimX = (state.playerX - state.caneX) * 0.35;
      const isGumdrop = Math.random() < 0.38;
      state.caneBalls.push({
        x: state.caneX,
        y: 96,
        vx: Math.max(-130, Math.min(130, aimX)),
        vy: cfg.projSpeed * (rage ? 1.15 : 1),
        r: isGumdrop ? 13 : 10,
        kind: isGumdrop ? 'gumdrop' : 'snow',
        color: isGumdrop ? ['#FF4D8D', '#FFB703', '#7B4DFF'][Math.floor(Math.random() * 3)] : '#FFF',
      });
    }

    // Power-up drops (Hot Cocoa)
    state.powerCd -= dt;
    if (state.powerCd <= 0) {
      state.powerCd = 7.5 + Math.random() * 3;
      state.powerups.push({ x: 40 + Math.random() * (W - 80), y: 90, vy: 120 });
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
        state.caneHitFlash = 0.22;
        sfx.bonk();
        burst(b.x, b.y, '#FFFFFF', 10);
        if (state.caneHp === Math.floor(cfg.caneHp * 0.5)) {
          state.caneTaunt = 'NO MORE MR. MINTY!';
          state.tauntTimer = 2.2;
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

      // Check Gingerbread Shields
      let hitShield = false;
      for (const s of state.shields) {
        if (s.hp <= 0) continue;
        const sx = s.rx * W;
        if (Math.abs(b.x - sx) < 30 && Math.abs(b.y - shieldY) < 16) {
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
        state.tripleTimer = 5.5;
        sfx.powerup();
        burst(state.playerX, H - 42, '#FFB703', 14);
        updateHud();
      } else if (p.y > H + 20) {
        state.powerups.splice(i, 1);
      }
    }

    // Particles & Snow
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (const f of state.snowflakes) {
      f.y += (f.s * dt) / H;
      if (f.y > 1) { f.y = 0; f.x = Math.random(); }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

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

    // Dressed-up Candy Cane Boss
    ctx.save();
    ctx.translate(state.caneX, 58);
    if (state.caneHitFlash > 0) {
      ctx.rotate(Math.sin(performance.now() * 0.08) * 0.25);
      ctx.scale(1.12, 0.88);
    }
    if (caneImg.complete && caneImg.naturalWidth) {
      ctx.drawImage(caneImg, -46, -54, 92, 108);
    }
    ctx.restore();

    // Cane Taunt Bubble
    if (state.tauntTimer > 0) {
      ctx.save();
      ctx.font = '700 13px Fredoka, sans-serif';
      const tw = ctx.measureText(state.caneTaunt).width + 18;
      const bx = Math.min(W - tw - 8, Math.max(8, state.caneX - tw / 2));
      ctx.fillStyle = '#FFF';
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

    // Powerups (Hot Cocoa!)
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    for (const p of state.powerups) {
      ctx.fillText('☕', p.x, p.y + 8);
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
  }

  function cleanup() {
    destroyed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    URL.revokeObjectURL(svgUrl);
  }

  updateHud();
  rafId = requestAnimationFrame(loop);
  return cleanup;
}
