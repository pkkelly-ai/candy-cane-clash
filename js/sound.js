class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;

    if (typeof window !== 'undefined') {
      const onFirstGesture = () => {
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('touchstart', onFirstGesture, true);
        window.removeEventListener('keydown', onFirstGesture, true);
        if (this.enabled) this.unlock();
      };
      window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
    }
  }

  unlock() {
    if (!this.enabled) return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state !== 'running') {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    try {
      if (!this.enabled) {
        if (this.ctx && this.ctx.state === 'running') {
          const res = this.ctx.suspend();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        }
      } else if (this.ctx && this.ctx.state !== 'running') {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Ignore Web Audio state errors on restricted devices
    }
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    try {
      this.unlock();
      if (!this.ctx) return;
      if (this.ctx.state !== 'running') {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
        return;
      }
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio scheduling errors on restricted devices
    }
  }

  pop() {
    this.tone(360, 0.09, 'triangle', 0.2, 690);
  }

  boing() {
    this.tone(180, 0.26, 'sine', 0.24, 580);
    this.tone(340, 0.18, 'triangle', 0.12, 240, 0.09);
  }

  giggle() {
    const notes = [520, 660, 580, 760, 680];
    notes.forEach((n, i) => this.tone(n, 0.075, 'triangle', 0.15, n * 1.12, i * 0.065));
  }

  bonk() {
    this.tone(240, 0.16, 'sawtooth', 0.22, 65);
    this.tone(520, 0.08, 'square', 0.12, 160);
  }

  bell() {
    this.tone(880, 0.28, 'sine', 0.24);
    this.tone(1320, 0.25, 'triangle', 0.16, null, 0.02);
  }

  snowThrow() {
    const jitter = 0.9 + Math.random() * 0.2;
    this.tone(420 * jitter, 0.09, 'sine', 0.13, 760 * jitter);
  }

  powerup() {
    [440, 554, 659, 880].forEach((n, i) => this.tone(n, 0.11, 'triangle', 0.18, null, i * 0.055));
  }

  squawk() {
    this.tone(540, 0.1, 'sawtooth', 0.16, 980, 0);
    this.tone(940, 0.24, 'sawtooth', 0.18, 370, 0.08);
    this.tone(680, 0.15, 'square', 0.08, 260, 0.14);
  }

  tick() {
    this.tone(940, 0.04, 'triangle', 0.11, 580);
  }

  combo() {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, i) => {
      this.tone(n, 0.16, 'triangle', 0.17, n * 1.03, i * 0.055);
      this.tone(n * 2, 0.1, 'sine', 0.07, null, i * 0.055 + 0.015);
    });
  }

  danceNote(idx) {
    const freqs = [330, 440, 554.37, 659.25];
    this.tone(freqs[idx % 4], 0.22, 'triangle', 0.22);
    this.tone(freqs[idx % 4] * 0.5, 0.22, 'sine', 0.12);
  }

  winFanfare() {
    const seq = [
      [523.25, 0],
      [659.25, 0.1],
      [783.99, 0.2],
      [1046.5, 0.32],
    ];
    seq.forEach(([f, d]) => this.tone(f, 0.22, 'triangle', 0.2, null, d));
  }

  loseTrombone() {
    const seq = [
      [349.23, 0, 0.22],
      [329.63, 0.22, 0.22],
      [311.13, 0.44, 0.22],
      [293.66, 0.66, 0.42],
    ];
    seq.forEach(([f, d, dur]) => this.tone(f, dur, 'sawtooth', 0.12, f * 0.94, d));
  }

  foul() {
    this.tone(180, 0.25, 'sawtooth', 0.18, 110);
  }
}

export const sfx = new SoundEngine();
