// Synthesized sound effects via the Web Audio API (no audio files needed).

const SOUNDS = {
  move: [{ freq: 220, duration: 0.04, type: 'square', gain: 0.05 }],
  rotate: [{ freq: 440, to: 660, duration: 0.06, type: 'triangle', gain: 0.08 }],
  softDrop: [{ freq: 160, duration: 0.03, type: 'square', gain: 0.04 }],
  land: [{ freq: 120, to: 60, duration: 0.12, type: 'sawtooth', gain: 0.1 }],
  hardDrop: [
    { freq: 900, to: 80, duration: 0.15, type: 'sawtooth', gain: 0.1 },
    { freq: 60, duration: 0.2, type: 'sine', gain: 0.25 },
  ],
  clear: [
    { freq: 523, duration: 0.08, type: 'square', gain: 0.07, delay: 0 },
    { freq: 659, duration: 0.08, type: 'square', gain: 0.07, delay: 0.07 },
    { freq: 784, duration: 0.08, type: 'square', gain: 0.07, delay: 0.14 },
    { freq: 1047, duration: 0.16, type: 'square', gain: 0.07, delay: 0.21 },
  ],
  levelUp: [
    { freq: 392, to: 1568, duration: 0.4, type: 'triangle', gain: 0.1 },
  ],
  gameOver: [
    { freq: 440, to: 55, duration: 1.2, type: 'sawtooth', gain: 0.12 },
    { freq: 220, to: 40, duration: 1.2, type: 'square', gain: 0.06 },
  ],
};

export class SoundBoard {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Browsers only allow audio after a user gesture, so create the context lazily. */
  ensureContext() {
    if (!this.context) {
      const AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioContextClass) return null;
      this.context = new AudioContextClass();
    }
    if (this.context.state === 'suspended') this.context.resume();
    return this.context;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  play(name) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    for (const tone of SOUNDS[name] ?? []) this.playTone(ctx, tone);
  }

  playTone(ctx, { freq, to, duration, type, gain, delay = 0 }) {
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, start);
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    envelope.gain.setValueAtTime(gain, start);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
}
