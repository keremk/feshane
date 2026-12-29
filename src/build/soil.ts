// What lies on the ground of the yard: where it is trodden to mud, where wheels have cut it, where leaves gather and
// where grass has come through since the looms stopped. One map serves the shader, the shape of the ground and the plants.
import * as T from 'three';
import { shared } from '../render/materials.ts';

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
// Smooth noise, 0 to 1, one hill per metre
export function fuzz(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = x - i,
    b = z - j,
    u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
export const rough = (x: number, z: number) => fuzz(x, z) * 0.55 + fuzz(x * 2.3 + 9, z * 2.3) * 0.3 + fuzz(x * 5.1, z * 5.1 + 4) * 0.15;
const { clamp } = T.MathUtils;
// From 0 at a to 1 at b, either way round
const step = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// The ways of the lorries: points on the ground, driven many times
const ways: [number, number][][] = [
  [[0, 34], [0.2, 24], [-1.2, 17], [-4.6, 13], [-10, 11], [-18, 11.8], [-30, 14.4], [-52, 15.8], [-90, 15.2], [-130, 13.4], [-212, 12.4]],
  [[0, 24], [2.2, 17], [7, 13], [14, 11.4], [23, 11.8], [32, 10.6], [40, 11.8], [60, 12.4], [84, 12]],
  [[-8, 9], [-4, 15.5], [2, 19.5], [9, 23], [15, 25.5]],
  [[31, 8.2], [24, 14.6], [14, 17.4], [4, 20]],
];
const lane = 0.72;
// Distance to the nearest wheel, and to the middle of the nearest way
export function wheels(x: number, z: number): [number, number] {
  let w = 99,
    m = 99;
  for (const p of ways)
    for (let i = 0; i + 1 < p.length; ++i) {
      const [ax, az] = p[i],
        [bx, bz] = p[i + 1],
        dx = bx - ax,
        dz = bz - az,
        l = dx * dx + dz * dz,
        t = clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1),
        d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      m = Math.min(m, d);
      w = Math.min(w, Math.abs(d - lane));
    }
  return [w, m];
}
export const road = (x: number, z: number) => Math.abs(x) < 4.6 && z < 20;
export function soil(x: number, z: number) {
  const n = rough(x * 0.45, z * 0.45),
    n2 = rough(x * 1.7 + 40, z * 1.7),
    [w, m] = wheels(x, z),
    track = step(0.42 + n2 * 0.25, 0.12, w) * step(2.6, 1.4, m),
    // the middle of the way, trodden by boots
    foot = step(4.2 + n * 2, 1, m) * 0.7,
    wall = step(2.6, 0.2, z + (n2 - 0.5) * 2),
    fence = x < -4 ? step(1.3, 0.2, Math.abs(z - 18.4 + (n - 0.5) * 1.4)) : 0,
    quay = step(26, 32.5, z + (n - 0.5) * 3) * 0.4,
    edge = road(x, z) ? step(3.2, 4.5, Math.abs(x) + (n2 - 0.5) * 1.6) : 0,
    mud = clamp(0.35 + (n - 0.5) * 0.9 + foot * 0.6 + edge * 0.9 - quay * 0.8 + (z > 18 && z < 21 ? 0.35 : 0) + (Math.abs(x) > 4.4 ? step(1.9, 3.9, z + (n2 - 0.5) * 2.4) * 0.8 : 0), 0, 1),
    leaf = clamp(wall * 0.9 + fence * 0.8 + step(0.62, 0.8, rough(x * 0.8 + 70, z * 0.8)) * 0.7 - foot * 0.6, 0, 1),
    lush = clamp(step(0.36, 0.58, rough(x * 0.23 + 11, z * 0.31 + 5)) + fence + wall * 0.35 - foot * 1.6 - track, 0, 1),
    grass = z > 19.2 || (road(x, z) && Math.abs(x) < 4.2) ? step(0.55, 0.75, n2) * step(0.55, 0.7, n) * 0.35 * (1 - foot) : lush;
  return { mud, track, leaf, grass };
}
export function rut(x: number, z: number) {
  const [w, m] = wheels(x, z),
    n = rough(x * 0.9 + 3, z * 0.9),
    k = step(2.6, 1.4, m) * step(0.2, 0.5, rough(x * 0.21, z * 0.21 + 30));
  // pressed in under the wheel, squeezed up beside it
  return k * (-0.085 * Math.exp(-((w / 0.13) ** 2)) + 0.03 * Math.exp(-(((w - 0.27) / 0.1) ** 2))) * (0.5 + n);
}
export function paintSoil() {
  const w = 1216,
    h = 144,
    d = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; ++j)
    for (let i = 0; i < w; ++i) {
      const s = soil(-216 + ((i + 0.5) / w) * 304, -1 + ((j + 0.5) / h) * 36);
      d.set([s.mud * 255, s.track * 255, s.leaf * 255, s.grass * 255], (j * w + i) * 4);
    }
  const t = new T.DataTexture(d, w, h);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  shared.splat.value = t;
}
