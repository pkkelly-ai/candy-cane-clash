class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(on) {
    this.enabled = on;
    if (on) this.unlock();
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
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
    this.tone(420, 0.09, 'sine', 0.13, 760);
  }

  powerup() {
    [440, 554, 659, 880].forEach((n, i) => this.tone(n, 0.11, 'triangle', 0.18, null, i * 0.055));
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
