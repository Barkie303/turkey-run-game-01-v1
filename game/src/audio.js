// Gobble Dash — every sound is synthesized with WebAudio.
// No audio files are shipped: each effect is a few oscillators and a filter,
// so the game stays silent on disk and noisy in play.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
  }

  ensure() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // The turkey's signature: two quick low gobbles.
  gobble() {
    this.tone(320, 0.09, 'sawtooth', 0.10, 180);
    setTimeout(() => this.tone(260, 0.12, 'sawtooth', 0.10, 150), 90);
  }

  flap() {
    this.tone(500, 0.08, 'triangle', 0.08, 900);
  }

  pickup() {
    this.tone(660, 0.07, 'sine', 0.12);
    setTimeout(() => this.tone(880, 0.09, 'sine', 0.12), 60);
    setTimeout(() => this.tone(1320, 0.12, 'sine', 0.10), 120);
  }

  // A short "spotted!" sting when the farmer locks on.
  spotted() {
    this.tone(196, 0.16, 'square', 0.09, 392);
    setTimeout(() => this.tone(392, 0.2, 'square', 0.08, 196), 140);
  }

  thud() {
    this.tone(140, 0.18, 'sine', 0.16, 55);
  }

  // Caught: a sad little descending phrase.
  caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.28, 'triangle', 0.12), i * 170));
  }

  // Escaped: a cheerful rising phrase.
  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.12), i * 130));
  }

  // A gentle music-box loop for the title screen and the run: plucked notes
  // over a soft bass, scheduled a bar at a time.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const melody = [523, 659, 784, 659, 587, 659, 784, 880];
    let step = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const f = melody[step % melody.length];
      this.tone(f, 0.5, 'sine', 0.045);
      if (step % 4 === 0) this.tone(f / 2, 0.9, 'sine', 0.035);
      step++;
    }, 340);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
