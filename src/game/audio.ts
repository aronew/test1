// All sound is synthesised with WebAudio: no samples to load. Each effect is a few shaped noise bursts and tones.

import { settings } from './settings';

type Ctx = AudioContext;

export class Sfx {
  private ctx: Ctx | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private noiseBuf!: AudioBuffer;
  private last: Record<string, number> = {};
  get muted() { return settings.muted; }
  get volume() { return settings.volume; }

  /** Browsers only allow audio after a gesture; call this from the first key or click. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.16;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(comp).connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    // a small reverb send so the keep sounds like stone
    const conv = ctx.createConvolver();
    conv.buffer = this.impulse(1.7, 2.6);
    const send = ctx.createGain();
    send.gain.value = 0.2;
    this.sfx.connect(send).connect(conv).connect(this.master);
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.ambience();
  }

  private impulse(seconds: number, decay: number) {
    const ctx = this.ctx!, len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  setMuted(m: boolean) {
    settings.muted = m;
    this.level();
  }

  /** Louder or quieter, by `d` of the whole; touching it turns the sound back on. */
  turn(d: number) {
    settings.volume = Math.min(1, Math.max(0, Math.round((settings.volume + d) * 10) / 10));
    settings.muted = false;
    this.level();
  }

  private level() {
    settings.save();
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
  }

  // ---- building blocks ---------------------------------------------------------------------------------------------------

  private noise(t: number, dur: number, gain: number, type: BiquadFilterType, f0: number, f1: number, q = 1, attack = 0.002) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    src.loopStart = Math.random();
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(Math.max(20, f0), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfx);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
  }

  private tone(t: number, dur: number, gain: number, type: OscillatorType, f0: number, f1: number, attack = 0.003) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(1, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private ambience() {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 4);
    g.connect(this.master);
    // wind through the breaches
    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuf;
    wind.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 320;
    bp.Q.value = 0.7;
    const wg = ctx.createGain();
    wg.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lg = ctx.createGain();
    lg.gain.value = 170;
    lfo.connect(lg).connect(bp.frequency);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.13;
    const lg2 = ctx.createGain();
    lg2.gain.value = 0.03;
    lfo2.connect(lg2).connect(wg.gain);
    wind.connect(bp).connect(wg).connect(g);
    // a low drone: two detuned voices a fifth apart
    for (const [f, v] of [[55, 0.05], [55.4, 0.04], [82.4, 0.022], [110.3, 0.012]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 190;
      const og = ctx.createGain();
      og.gain.value = v;
      o.connect(lp).connect(og).connect(g);
      o.start();
    }
    wind.start();
    lfo.start();
    lfo2.start();
  }

  // ---- the sounds ----------------------------------------------------------------------------------------------------------

  /** Plays a named effect. `v` scales its loudness, `p` its pitch. */
  play(name: string, v = 1, p = 1) {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // the same sound twice in one frame just adds mud
    if (now - (this.last[name] ?? -1) < 0.025) return;
    this.last[name] = now;
    const t = now + 0.001;
    const j = 0.94 + Math.random() * 0.12;
    p *= j;
    switch (name) {
      case 'swing':
        this.noise(t, 0.16, 0.32 * v, 'bandpass', 900 * p, 3600 * p, 1.6, 0.03);
        break;
      case 'swingHeavy':
        this.noise(t, 0.26, 0.42 * v, 'bandpass', 420 * p, 2600 * p, 1.3, 0.06);
        this.tone(t, 0.2, 0.1 * v, 'sine', 160 * p, 70 * p);
        break;
      case 'hit':
        this.noise(t, 0.09, 0.7 * v, 'lowpass', 5200 * p, 500, 0.8);
        this.tone(t, 0.14, 0.55 * v, 'sine', 190 * p, 55);
        this.noise(t + 0.01, 0.2, 0.32 * v, 'bandpass', 1500 * p, 380, 2.2);
        break;
      case 'hitHeavy':
        this.noise(t, 0.13, 0.9 * v, 'lowpass', 6500, 380, 0.7);
        this.tone(t, 0.3, 0.8 * v, 'sine', 150 * p, 38);
        this.noise(t + 0.015, 0.34, 0.4 * v, 'bandpass', 1100 * p, 240, 2);
        break;
      case 'kill':
        this.noise(t, 0.3, 0.6 * v, 'lowpass', 2600, 170, 1.2);
        this.noise(t + 0.03, 0.42, 0.42 * v, 'bandpass', 760 * p, 170, 3.5);
        this.tone(t, 0.42, 0.6 * v, 'sine', 120, 32);
        break;
      case 'squelch':
        this.noise(t, 0.12, 0.26 * v, 'bandpass', 1200 * p, 320, 4);
        break;
      case 'clang':
        for (const f of [1870, 2790, 4120, 5630]) this.tone(t, 0.3 + Math.random() * 0.2, 0.09 * v, 'square', f * p, f * p * 0.99, 0.001);
        this.noise(t, 0.05, 0.5 * v, 'highpass', 3000, 6000, 0.7);
        break;
      case 'step':
        this.noise(t, 0.05, 0.09 * v, 'lowpass', 900 * p, 180, 0.8);
        break;
      case 'jump':
        this.noise(t, 0.12, 0.12 * v, 'bandpass', 500 * p, 1500 * p, 1.2, 0.02);
        break;
      case 'jump2':
        this.noise(t, 0.14, 0.16 * v, 'bandpass', 800 * p, 2600 * p, 1.4, 0.02);
        this.tone(t, 0.12, 0.05 * v, 'sine', 420 * p, 760 * p);
        break;
      case 'land':
        this.noise(t, 0.1, 0.24 * v, 'lowpass', 700, 110, 0.8);
        this.tone(t, 0.1, 0.22 * v, 'sine', 110, 46);
        break;
      case 'slam':
        this.noise(t, 0.32, 0.8 * v, 'lowpass', 1800, 80, 0.8);
        this.tone(t, 0.4, 0.9 * v, 'sine', 120, 30);
        break;
      case 'roll':
        this.noise(t, 0.26, 0.2 * v, 'bandpass', 380 * p, 1300 * p, 1, 0.06);
        break;
      case 'draw':
        this.noise(t, 0.3, 0.07 * v, 'bandpass', 700, 1900, 5, 0.1);
        break;
      case 'bow':
        this.tone(t, 0.16, 0.24 * v, 'triangle', 330 * p, 150 * p, 0.001);
        this.noise(t, 0.14, 0.28 * v, 'bandpass', 2400 * p, 900, 1.6, 0.004);
        break;
      case 'gun':
        this.noise(t, 0.05, 1.0 * v, 'highpass', 1200, 500, 0.5, 0.001);
        this.noise(t, 0.42, 0.75 * v, 'lowpass', 4200, 160, 0.7, 0.001);
        this.tone(t, 0.26, 0.8 * v, 'sine', 180, 36, 0.001);
        break;
      case 'reload':
        this.noise(t, 0.03, 0.2 * v, 'highpass', 3600, 5000, 1);
        this.noise(t + 0.13, 0.04, 0.26 * v, 'bandpass', 2300, 1500, 3);
        break;
      case 'charge':
        this.tone(t, 0.34, 0.1 * v, 'sawtooth', 150, 620, 0.1);
        this.noise(t, 0.34, 0.12 * v, 'bandpass', 500, 3400, 3, 0.2);
        break;
      case 'cast':
        this.noise(t, 0.36, 0.4 * v, 'bandpass', 2600, 380, 1.2, 0.01);
        this.tone(t, 0.3, 0.2 * v, 'sawtooth', 520 * p, 110);
        break;
      case 'explode':
        this.noise(t, 0.6, 0.9 * v, 'lowpass', 3200, 70, 0.7, 0.002);
        this.tone(t, 0.55, 0.9 * v, 'sine', 100, 26, 0.002);
        this.noise(t, 0.12, 0.5 * v, 'highpass', 2000, 800, 0.6);
        break;
      case 'arrowHit':
        this.noise(t, 0.05, 0.3 * v, 'bandpass', 2300 * p, 900, 2);
        this.tone(t, 0.08, 0.16 * v, 'triangle', 260 * p, 120);
        break;
      case 'hurt':
        this.noise(t, 0.2, 0.7 * v, 'lowpass', 3000, 240, 1);
        this.tone(t, 0.3, 0.5 * v, 'sawtooth', 210, 62);
        break;
      case 'die':
        this.tone(t, 1.5, 0.6 * v, 'sawtooth', 160, 28, 0.01);
        this.noise(t, 1.3, 0.5 * v, 'lowpass', 2200, 60, 1);
        break;
      case 'alert':
        this.tone(t, 0.09, 0.14 * v, 'square', 640 * p, 920 * p);
        break;
      case 'telegraph':
        this.tone(t, 0.2, 0.1 * v, 'sawtooth', 300 * p, 760 * p, 0.05);
        break;
      case 'growl':
        this.tone(t, 0.32, 0.16 * v, 'sawtooth', 88 * p, 58 * p, 0.05);
        this.noise(t, 0.32, 0.12 * v, 'bandpass', 380, 210, 4, 0.06);
        break;
      case 'shard':
        this.tone(t, 0.12, 0.1 * v, 'sine', 1320 * p, 1980 * p, 0.002);
        break;
      case 'pickup':
        this.tone(t, 0.22, 0.2 * v, 'triangle', 523, 523);
        this.tone(t + 0.08, 0.24, 0.2 * v, 'triangle', 784, 784);
        this.tone(t + 0.16, 0.42, 0.22 * v, 'triangle', 1046, 1046);
        break;
      case 'chest':
        this.noise(t, 0.2, 0.36 * v, 'lowpass', 900, 190, 1);
        this.tone(t + 0.1, 0.52, 0.16 * v, 'triangle', 392, 392);
        this.tone(t + 0.19, 0.62, 0.16 * v, 'triangle', 587, 587);
        break;
      case 'heal':
        for (let i = 0; i < 4; i++) this.tone(t + i * 0.07, 0.5, 0.11 * v, 'sine', 440 * Math.pow(1.26, i), 440 * Math.pow(1.26, i));
        break;
      case 'tele':
        this.tone(t, 0.6, 0.22 * v, 'sine', 200, 1500, 0.05);
        this.noise(t, 0.6, 0.26 * v, 'bandpass', 380, 4600, 2, 0.1);
        break;
      case 'door':
        this.tone(t, 1.1, 0.4 * v, 'sine', 68, 44, 0.1);
        this.noise(t, 1.0, 0.36 * v, 'lowpass', 500, 90, 1, 0.1);
        break;
      case 'deny':
        this.tone(t, 0.1, 0.12 * v, 'square', 170, 130);
        break;
      case 'ui':
        this.tone(t, 0.07, 0.09 * v, 'triangle', 720, 900);
        break;
    }
  }
}
