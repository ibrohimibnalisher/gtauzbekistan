import type { CarSpec } from './car/specs';
/** All sounds are synthesised here; no recordings are used. */
export class Audio {
  private c: AudioContext | null = null; private out!: GainNode; private eng: OscillatorNode[] = []; private engGain!: GainNode; private lp!: BiquadFilterNode; private rough!: GainNode; private tyre!: GainNode; private wind!: GainNode; private windF!: BiquadFilterNode; private horn!: GainNode; private roll!: GainNode; private nitro!: GainNode; private noise!: AudioBuffer; private town!: GainNode; private rain!: GainNode; private siren!: GainNode; private wail!: OscillatorNode; muted = false; private cyl = 4; private nextTick = 0;
  start(spec: CarSpec) {
    if (!this.c) { const C = window.AudioContext; if (!C) return; try { this.c = new C(); this.build(this.c); } catch { this.c = null; return; } }
    void this.c.resume(); this.cyl = spec.cylinders; const h = spec.cylinders === 3 ? [0, 0.55, 0.9, 0.5, 0.42, 0.2, 0.24, 0.1, 0.08] : spec.powerHp > 160 ? [0, 1, 0.42, 0.3, 0.12, 0.1, 0.05] : [0, 0.9, 0.62, 0.42, 0.3, 0.16, 0.13, 0.08];
    const w = this.c.createPeriodicWave(new Float32Array(h.length), Float32Array.from(h)); this.eng.forEach((o) => o.setPeriodicWave(w)); this.mute(this.muted);
  }
  private build(c: AudioContext) {
    const g = (v: number, to: AudioNode) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }, comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.out = g(0.8, comp);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hiss = (type: BiquadFilterType, f: number, q: number) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = g(0, this.out); s.connect(b).connect(v); s.start(0, Math.random()); return [v, b] as const; };
    this.engGain = g(0, this.out); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 600; this.lp.Q.value = 0.8; this.lp.connect(this.engGain);
    for (const [v, det] of [[0.34, 0], [0.2, 9], [0.22, -1200]] as const) { const o = c.createOscillator(); o.detune.value = det; o.connect(g(v, this.lp)); o.start(); this.eng.push(o); }
    [this.rough] = hiss('bandpass', 260, 0.7); [this.tyre] = hiss('bandpass', 1150, 5); [this.wind, this.windF] = hiss('bandpass', 500, 0.5); [this.roll] = hiss('lowpass', 210, 0.4); [this.nitro] = hiss('highpass', 2600, 0.6); [this.town] = hiss('lowpass', 320, 0.2); [this.rain] = hiss('bandpass', 1900, 0.35);
    this.siren = g(0, this.out); this.wail = c.createOscillator(); this.wail.type = 'triangle'; this.wail.connect(this.siren); this.wail.start();
    this.horn = g(0, this.out); for (const f of [405, 508]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 2100; o.connect(b).connect(this.horn); o.start(); }
  }
  mute(m: boolean) { this.muted = m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.c.currentTime, 0.05); }
  frame(o: { rpm: number; throttle: number; speed: number; slip: number; horn: boolean; blink: boolean; nitro: boolean; inside: boolean; idle: boolean; siren: number; /** How hard it rains, 0 to 1. */ rain: number }) {
    const c = this.c; if (!c) return; const t = c.currentTime, set = (p: AudioParam, v: number, k = 0.05) => p.setTargetAtTime(v, t, k), f = (o.rpm / 60) * (this.cyl / 2), mufflers = o.inside ? 0.55 : 1; set(this.rain.gain, o.rain * (o.idle ? 0.012 : 0.045) * (o.inside ? 0.8 : 1), 0.4);
    if (o.idle) { for (const g of [this.engGain, this.rough, this.tyre, this.wind, this.roll, this.horn, this.nitro, this.siren]) set(g.gain, 0); set(this.town.gain, 0.02, 0.6); return; }
    this.eng.forEach((e) => set(e.frequency, f, 0.03)); set(this.engGain.gain, (0.11 + 0.17 * o.throttle + o.rpm / 60000) * mufflers); set(this.lp.frequency, (240 + o.rpm * 0.12 + o.throttle * (500 + o.rpm * 0.28)) * mufflers); set(this.rough.gain, (0.012 + 0.05 * o.throttle) * (o.rpm / 4000) * mufflers);
    set(this.tyre.gain, Math.max(0, o.slip - 0.25) * 0.3 * Math.min(1, o.speed / 5)); set(this.wind.gain, Math.min(0.16, (o.speed / 50) ** 2 * 0.2)); set(this.windF.frequency, 300 + o.speed * 14); set(this.roll.gain, Math.min(0.2, o.speed * 0.007)); set(this.horn.gain, o.horn ? 0.09 : 0, 0.01); set(this.nitro.gain, o.nitro ? 0.07 : 0, 0.08); set(this.town.gain, 0.035, 0.5);
    set(this.siren.gain, o.siren * 0.13 * mufflers); set(this.wail.frequency, 760 + 260 * Math.sin(t * 5.5), 0.02);
    if (o.blink && t > this.nextTick) { this.click(1500, 0.05); this.click(1150, 0.05, 0.36); this.nextTick = t + 0.72; }
  }
  private click(f: number, v: number, at = 0) { const c = this.c!; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.03); }
  /** A new level. */
  fanfare() { this.chime([[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4], [1319, 0.4]]); }
  chime(notes = [[660, 0], [880, 0.13], [1108, 0.26]]) { if (!this.c) return; for (const [f, d] of notes) { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + d; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.13, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.52); } }
  /** A camera: mirror up, a puff of the flash, mirror down. */
  shutter() {
    const c = this.c; if (!c) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.noise; b.type = 'highpass'; b.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t); for (const [at, v] of [[0, 0.3], [0.14, 0.42]] as const) { g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.07); }
    s.connect(b).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + 0.3); this.click(1900, 0.14); this.click(980, 0.16, 0.14);
  }
  /** Two cars, or a car and a wall: a thud, the crunch of metal, and glass after a hard one. `near` is 1 beside the player and falls with the distance. */
  crash(v: number, near = 1) {
    const c = this.c; if (!c || near < 0.02) return; const t = c.currentTime;
    const hiss = (type: BiquadFilterType, from: number, to: number, q: number, loud: number, at: number, long: number) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(from, t + at); b.frequency.exponentialRampToValueAtTime(to, t + at + long); g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(loud * near, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + long); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + at + long + 0.05); };
    hiss('lowpass', 700 + v * 200, 90, 0.7, Math.min(0.9, 0.12 + v * 0.05), 0, 0.2 + Math.min(0.5, v * 0.03));
    if (v > 2) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.16); g.gain.setValueAtTime(Math.min(0.7, v * 0.05) * near, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.26); }
    // The metal folds in several short bursts.
    if (v > 3) for (let i = 0, at = 0; i < Math.min(6, v * 0.6); i++, at += 0.02 + Math.random() * 0.055) hiss('bandpass', 900 + Math.random() * 1900, 500, 3.5, Math.min(0.5, v * 0.035) / (1 + i * 0.35), at, 0.07 + Math.random() * 0.06);
    if (v > 5) { const n = Math.min(12, v); for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), at = t + 0.05 + Math.random() ** 1.6 * 0.75; o.frequency.value = 2600 + Math.random() * 5200; g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.035 * near, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05 + Math.random() * 0.1); o.connect(g).connect(this.out); o.start(at); o.stop(at + 0.2); } hiss('highpass', 5200, 3800, 0.6, 0.12, 0.03, 0.4); }
  }
}
