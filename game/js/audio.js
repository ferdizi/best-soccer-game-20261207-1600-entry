// Synthesized sound effects: no audio files, everything is WebAudio.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (e) { /* headless or blocked: play silent */ }
  }
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* ignore */ }
  }
  noiseBurst(dur, vol, cutoff) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = cutoff || 900;
      f.Q.value = 0.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch (e) { /* ignore */ }
  }
  kick() { this.tone(150, 0.09, 'sine', 0.5, 55); this.noiseBurst(0.05, 0.15, 500); }
  pass() { this.tone(520, 0.06, 'triangle', 0.22, 380); }
  bounce() { this.tone(220, 0.05, 'sine', 0.15, 140); }
  click() { this.tone(880, 0.04, 'square', 0.08, 660); }
  whistle(long) {
    const d = long ? 0.7 : 0.28;
    this.tone(2350, d, 'square', 0.12);
    this.tone(2470, d, 'square', 0.07);
  }
  cheer() {
    this.noiseBurst(1.4, 0.5, 1100);
    this.noiseBurst(1.0, 0.3, 700);
    this.tone(523, 0.5, 'triangle', 0.08, 784);
  }
}
