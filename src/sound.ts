// The sounds of the night, made in the browser: water under the quay, rain, wind, steps, creaking ropes, the stove,
// the staff of the night watchman far off, and the hot-bulb engine of Avniye that nobody could miss.
import * as T from 'three';
import { inHall } from './site.ts';

export class Sound {
  on = false;
  volume = 1.4;
  private a?: AudioContext;
  private out!: GainNode;
  private room!: ConvolverNode;
  private open!: BiquadFilterNode;
  private noise!: AudioBuffer;
  private beds: Record<string, { g: GainNode; f: BiquadFilterNode }> = {};
  private engine!: { g: GainNode; f: BiquadFilterNode; pan: StereoPannerNode; echo: GainNode };
  private beat = 0;
  private at: Record<string, number> = {};
  async toggle(on = !this.on) {
    this.on = on;
    if (on && !this.a) this.start();
    if (on) await this.a!.resume();
    this.out.gain.setTargetAtTime(on ? this.volume : 0, this.a!.currentTime, 0.25);
    return on;
  }
  level(v: number) {
    this.volume = v;
    if (this.on) this.out.gain.setTargetAtTime(v, this.a!.currentTime, 0.1);
  }
  private start() {
    const a = (this.a = new AudioContext()),
      len = a.sampleRate * 4;
    this.noise = a.createBuffer(1, len, a.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; ++i) d[i] = Math.random() * 2 - 1;
    this.out = a.createGain();
    this.out.gain.value = 0;
    const limit = a.createDynamicsCompressor();
    this.out.connect(limit).connect(a.destination);
    // Outside sounds pass this filter; under the roof it closes
    this.open = a.createBiquadFilter();
    this.open.type = 'lowpass';
    this.open.frequency.value = 18000;
    this.open.connect(this.out);
    const ir = a.createBuffer(2, a.sampleRate * 2.6, a.sampleRate);
    for (let c = 0; c < 2; ++c) {
      const q = ir.getChannelData(c);
      for (let i = 0; i < q.length; ++i) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2);
    }
    this.room = a.createConvolver();
    this.room.buffer = ir;
    const wet = a.createGain();
    wet.gain.value = 0.35;
    this.room.connect(wet).connect(this.out);
    const bed = (name: string, type: BiquadFilterType, f: number, q: number, inside = false) => {
      const s = a.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      s.playbackRate.value = 0.8 + Math.random() * 0.3;
      const flt = a.createBiquadFilter(),
        g = a.createGain();
      flt.type = type;
      flt.frequency.value = f;
      flt.Q.value = q;
      g.gain.value = 0;
      s.connect(flt).connect(g).connect(inside ? this.out : this.open);
      s.start(0, Math.random() * 3);
      this.beds[name] = { g, f: flt };
    };
    bed('water', 'bandpass', 420, 0.7);
    bed('lap', 'bandpass', 900, 1.6);
    bed('wind', 'lowpass', 260, 0.6);
    bed('rain', 'highpass', 2300, 0.3);
    bed('roof', 'bandpass', 1400, 0.5, true);
    bed('fire', 'bandpass', 700, 0.8);
    const g = a.createGain(),
      f = a.createBiquadFilter(),
      pan = a.createStereoPanner(),
      echo = a.createGain(),
      delay = a.createDelay(2),
      dull = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 3000;
    delay.delayTime.value = 0.86;
    dull.type = 'lowpass';
    dull.frequency.value = 520;
    echo.gain.value = 0.22;
    g.connect(f).connect(pan).connect(this.open);
    f.connect(delay).connect(dull).connect(echo).connect(this.open);
    this.engine = { g, f, pan, echo };
    this.beat = a.currentTime + 0.1;
  }
  private burst(t: number, long: number, gain: number, type: BiquadFilterType, freq: number, q: number, to: AudioNode, bend = 1) {
    const a = this.a!,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = this.noise;
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * bend), t + long);
    f.Q.value = q;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(f).connect(g).connect(to);
    s.start(t, Math.random() * 3, long + 0.05);
  }
  private tone(t: number, long: number, gain: number, f0: number, f1: number, to: AudioNode, type: OscillatorType = 'sine') {
    const a = this.a!,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + long + 0.05);
  }
  step(speed: number, eye: T.Vector3) {
    if (!this.on || !this.a) return;
    const t = this.a.currentTime,
      inside = inHall(eye.x, eye.y, eye.z),
      soft = !inside && eye.z > 4 && eye.z < 19 && Math.abs(eye.x) > 4.5,
      k = 0.05 + Math.min(0.09, speed * 0.02);
    this.burst(t, soft ? 0.12 : 0.06, k * (soft ? 0.8 : 1), 'bandpass', soft ? 480 : 1500 + Math.random() * 500, 0.9, this.out, 0.5);
    this.tone(t, 0.07, k * 0.9, 120, 60, this.out);
    if (inside) this.burst(t, 0.06, k * 1.2, 'bandpass', 1500, 0.9, this.room, 0.5);
  }
  tick(camera: T.Camera, loud: T.Vector3, w: { rain: number; wind: number }, dt: number) {
    const a = this.a;
    if (!a || !this.on) return;
    const now = a.currentTime,
      p = new T.Vector3().setFromMatrixPosition(camera.matrixWorld),
      inside = inHall(p.x, p.y, p.z),
      set = (name: string, v: number) => this.beds[name].g.gain.setTargetAtTime(v, now, 0.5),
      shore = Math.exp(-Math.max(0, 33 - p.z) / 16) * Math.exp(-Math.max(0, p.y - 2) / 22);
    this.open.frequency.setTargetAtTime(inside ? 650 + 2600 * Math.exp(-Math.hypot(p.x, p.z) / 9) : 18000, now, 0.3);
    set('water', 0.035 * shore + 0.006);
    set('lap', (0.018 + 0.016 * Math.sin(now * 0.9) * Math.sin(now * 0.37 + 1)) * shore);
    set('wind', 0.02 + w.wind * 0.014 + Math.sin(now * 0.21) * 0.006);
    set('rain', inside ? 0 : w.rain * 0.09);
    set('roof', inside ? w.rain * 0.16 : 0);
    set('fire', 0.05 * Math.exp(-Math.hypot(p.x - 21.2, p.z - 21.6) / 3));
    // The engine: one cylinder that now and then misses
    const d = p.distanceTo(loud),
      e = this.engine,
      side = new T.Vector3(1, 0, 0).transformDirection(camera.matrixWorld).dot(loud.clone().sub(p).normalize());
    e.g.gain.setTargetAtTime(Math.min(2.2, 40 / (d + 8)), now, 0.08);
    e.f.frequency.setTargetAtTime(600 + 5200 * Math.exp(-d / 70), now, 0.1);
    e.pan.pan.setTargetAtTime(side * 0.75, now, 0.1);
    if (this.beat < now) this.beat = now + 0.03;
    while (this.beat < now + 0.25) {
      const t = this.beat,
        miss = Math.random() < 0.05,
        k = miss ? 0.25 : 0.8 + Math.random() * 0.3;
      this.tone(t, 0.13, 0.85 * k, 88, 38, e.g);
      this.burst(t, 0.075, 0.6 * k, 'bandpass', 480, 0.8, e.g, 0.45);
      this.burst(t + 0.012, 0.03, 0.18 * k, 'highpass', 1800, 0.5, e.g);
      if (Math.random() < 0.018) this.burst(t + 0.05, 0.14, 1.5, 'lowpass', 1500, 0.6, e.g, 0.3);
      this.beat += (1 / 6.2) * (0.985 + Math.random() * 0.03);
    }
    const due = (name: string, every: number, f: () => void) => {
      this.at[name] = (this.at[name] ?? every * Math.random()) - dt;
      if (this.at[name] > 0) return;
      this.at[name] = every * (0.5 + Math.random());
      f();
    };
    // little waves against the stones and the hulls
    due('slap', 0.8, () => this.burst(now, 0.16 + Math.random() * 0.2, 0.09 * shore, 'bandpass', 380 + Math.random() * 500, 1.6, this.open, 1.7));
    // ropes and planks
    due('creak', 5, () => {
      if (shore < 0.1) return;
      const f = 210 + Math.random() * 160;
      for (let i = 0; i < 9; ++i) this.tone(now + i * (0.028 + Math.random() * 0.02), 0.03, 0.035 * shore, f * (1 + i * 0.03), f * 0.9, this.open, 'sawtooth');
    });
    due('crack', 0.35, () => this.burst(now, 0.015, 0.2 * Math.exp(-Math.hypot(p.x - 21.2, p.z - 21.6) / 4), 'highpass', 1600, 0.6, this.open));
    // the watchman strikes the paving with his iron-shod staff, streets away
    due('watch', 46, () => {
      for (const t of [0, 0.52, 1.9, 2.42]) {
        this.tone(now + t, 0.16, 0.022, 910, 860, this.open);
        this.burst(now + t, 0.05, 0.03, 'bandpass', 1500, 3, this.open);
      }
    });
    // water still falls from the roof after the rain
    if (inside) due('drip', 1.7, () => {
      const f = 900 + Math.random() * 900;
      this.tone(now, 0.05, 0.05, f, f * 1.7, this.room);
      this.tone(now, 0.05, 0.012, f, f * 1.7, this.out);
    });
  }
}
