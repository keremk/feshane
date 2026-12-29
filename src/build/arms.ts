// What the depot held: the arms of the Ottoman army after the armistice, and the things that lay around them.
import * as T from 'three';
import { Build, ball, extrude, matrix, random, ring, skin, sweep, type V3 } from '../render/kit.ts';
import { finish, type Finish } from '../render/materials.ts';
import { planks } from './parts.ts';

export const field = 0x4c5240,
  grey = 0x5a605c,
  khaki = 0x5b5236;

export function crate(b: Build, w: number, h: number, d: number, tint = 0xa08a66, inside = true, ropes = true) {
  const f = inside ? finish.timberIn : finish.timber,
    n = Math.max(2, Math.round(h / 0.15));
  for (let i = 0; i < n; ++i) {
    const y = (h / n) * (i + 0.5),
      t = new T.Color(tint).multiplyScalar(0.86 + ((i * 37) % 10) / 36);
    b.box(w, h / n - 0.006, d, f, { at: [0, y, 0], tint: t });
  }
  for (const s of [-1, 1]) {
    b.box(0.05, h, d + 0.026, f, { at: [s * (w / 2 - 0.07), h / 2, 0], tint });
    b.box(0.018, 0.06, d * 0.5, f, { at: [s * (w / 2 + 0.009), h * 0.6, 0], tint });
    if (ropes) b.add(sweep([[s * (w / 2 + 0.012), h * 0.62, -0.08], [s * (w / 2 + 0.04), h * 0.48, -0.05], [s * (w / 2 + 0.045), h * 0.46, 0.05], [s * (w / 2 + 0.012), h * 0.62, 0.08]], 0.008, 3, 5), finish.rope);
  }
  b.box(w + 0.012, 0.016, d + 0.012, f, { at: [0, h + 0.004, 0], tint });
}
// Ottoman Mauser of 1903, standing on its butt; the muzzle is up, the bolt looks towards +z
export function rifle(b: Build, inside = true) {
  const wood = inside ? finish.timberIn : finish.timber,
    st = inside ? finish.steelIn : finish.steel;
  b.add(extrude([[-0.062, 0], [0.048, 0], [0.03, 0.2], [0.004, 0.31], [0.0, 0.36], [0.022, 0.4], [0.022, 0.75], [0.013, 1.1], [-0.013, 1.1], [-0.02, 0.6], [-0.024, 0.42], [-0.03, 0.35]], 0.036).rotateY(-Math.PI / 2), wood, { at: [0.018, 0, 0], tint: 0x6e4a2c, uvTurn: true });
  b.rod(0.009, 0.82, st, { at: [0, 0.42, 0.012] }, 7);
  b.rod(0.013, 0.2, st, { at: [0, 0.38, 0.022] }, 7);
  b.bar([0, 0.42, 0.024], [0.055, 0.4, 0.04], 0.006, st, {}, 5);
  b.add(ball(0.012, 5, 4), st, { at: [0.058, 0.399, 0.041] });
  for (const y of [0.74, 1.02]) b.box(0.042, 0.018, 0.044, st, { at: [0, y, 0.002] });
  b.box(0.006, 0.02, 0.014, st, { at: [0, 1.23, 0.024] });
  b.add(sweep([[0, 0.12, -0.05], [0, 0.4, -0.075], [0, 0.72, -0.028]], 0.006, 3, 5), finish.leather);
}
export function rifleRack(b: Build, n: number) {
  const w = n * 0.115 + 0.1,
    f = finish.timberIn,
    t = 0x7d6a4e;
  for (const s of [-1, 1]) {
    b.box(0.07, 1.15, 0.07, f, { at: [s * (w / 2), 0.575, -0.12], tint: t, uvTurn: true });
    b.box(0.07, 0.08, 0.5, f, { at: [s * (w / 2), 0.04, 0.02], tint: t });
    b.bar([s * (w / 2), 0.1, 0.24], [s * (w / 2), 0.9, -0.1], 0.025, f, { tint: t }, 4, 0.025);
  }
  b.box(w, 0.09, 0.05, f, { at: [0, 1.0, -0.1], tint: t });
  b.box(w, 0.04, 0.24, f, { at: [0, 0.1, 0.04], tint: t });
}
export function wheel(b: Build, r: number, at: V3, o: { spokes?: number; wide?: number; tint?: number; inside?: boolean; tilt?: number } = {}) {
  const { spokes = 12, wide = 0.065, tint = field, inside } = o,
    p = inside ? finish.paintIn : finish.paint,
    ir = inside ? finish.ironIn : finish.iron;
  b.within({ at, turn: [0, 0, Math.PI / 2 + (o.tilt ?? 0)] }, () => {
    const h = wide / 2;
    b.lathe([[r - 0.085, -h], [r - 0.012, -h], [r - 0.012, h], [r - 0.085, h], [r - 0.085, -h]], p, { tint }, 32);
    b.lathe([[r - 0.012, -h - 0.004], [r, -h - 0.004], [r, h + 0.004], [r - 0.012, h + 0.004]], ir, {}, 32);
    b.lathe([[0, -0.15], [0.05, -0.15], [0.062, -0.07], [0.095, -0.05], [0.095, 0.05], [0.062, 0.07], [0.05, 0.17], [0, 0.17]], p, { tint }, 16);
    for (let i = 0; i < spokes; ++i) {
      const a = (i / spokes) * Math.PI * 2;
      b.bar([Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], [Math.cos(a) * (r - 0.07), 0, Math.sin(a) * (r - 0.07)], 0.02, p, { tint }, 7);
    }
  });
}
// 7.5 cm Krupp field gun; the armistice took its breech block, so one can look through the barrel
export function gun(b: Build, inside = false) {
  const p = inside ? finish.paintIn : finish.paint,
    ir = inside ? finish.ironIn : finish.iron,
    st = inside ? finish.steelIn : finish.steel,
    r = 0.65;
  for (const s of [-1, 1]) wheel(b, r, [s * 0.77, r, 0], { inside, tint: field });
  b.bar([-0.78, r, 0], [0.78, r, 0], 0.045, ir, {}, 12);
  b.within({ at: [0, 1.0, 0], turn: [-0.05, 0, 0] }, () => {
    b.add(new T.CylinderGeometry(0.052, 0.074, 1.75, 20, 1, true).rotateX(Math.PI / 2), st, { at: [0, 0.08, 0.95] });
    b.add(new T.CylinderGeometry(0.038, 0.038, 2.25, 16, 1, true).scale(-1, 1, 1).rotateX(Math.PI / 2), ir, { at: [0, 0.08, 0.7] });
    b.add(new T.RingGeometry(0.038, 0.052, 20), st, { at: [0, 0.08, 1.826] });
    b.add(new T.CylinderGeometry(0.085, 0.085, 0.42, 18).rotateX(Math.PI / 2), st, { at: [0, 0.08, 0.0] });
    b.box(0.2, 0.2, 0.26, st, { at: [0, 0.08, -0.28] }, 0.02);
    b.add(new T.CircleGeometry(0.05, 18).rotateY(Math.PI), finish.plain, { at: [0, 0.08, -0.412], tint: 0x050505 });
    b.box(0.17, 0.13, 1.45, p, { at: [0, -0.06, 0.45], tint: field }, 0.03);
  });
  // shield in two plates, with the slot for the sight
  b.box(1.24, 0.5, 0.012, p, { at: [0, 1.33, 0.3], turn: [-0.12, 0, 0], tint: field });
  b.box(1.32, 0.46, 0.012, p, { at: [0, 0.73, 0.3], tint: field });
  for (const s of [-1, 1]) {
    b.box(0.42, 0.16, 0.012, p, { at: [s * 0.41, 1.03, 0.3], tint: field });
    for (const y of [0.56, 0.9, 1.2, 1.5]) b.add(ball(0.013, 6, 4), p, { at: [s * 0.55, y, 0.31 - Math.max(0, y - 1.08) * 0.12], tint: field });
    b.bar([s * 0.2, 0.62, -0.05], [s * 0.1, 0.16, -1.75], 0.035, p, { tint: field }, 4, 0.06);
    b.box(0.3, 0.05, 0.3, p, { at: [s * 0.42, 0.78, -0.42], tint: field }, 0.02);
    b.bar([s * 0.42, 0.76, -0.42], [s * 0.2, 0.55, -0.2], 0.018, ir);
  }
  b.box(0.3, 0.34, 0.05, ir, { at: [0, 0.1, -1.78], turn: [0.25, 0, 0] });
  b.box(0.22, 0.05, 1.7, p, { at: [0, 0.36, -0.95], turn: [0.27, 0, 0], tint: field });
  b.add(ring(0.055, 0.014, 16, 6), ir, { at: [0, 0.13, -1.87], turn: [1.4, 0, 0] });
  b.add(ring(0.11, 0.011, 20, 6), ir, { at: [-0.17, 0.92, -0.16], turn: [0, 1.57, 0] });
}
// Ammunition wagon: chest on two wheels, its pole on the ground
export function wagon(b: Build) {
  const p = finish.paint,
    r = 0.65;
  for (const s of [-1, 1]) wheel(b, r, [s * 0.77, r, 0], {});
  b.bar([-0.78, r, 0], [0.78, r, 0], 0.04, finish.iron, {}, 10);
  b.box(1.18, 0.62, 0.62, p, { at: [0, 1.05, 0.02], tint: field }, 0.02);
  b.box(1.22, 0.05, 0.68, p, { at: [0, 1.385, 0.02], tint: field }, 0.015);
  for (const x of [-0.29, 0.29]) {
    b.box(0.54, 0.54, 0.02, p, { at: [x, 1.05, -0.3], tint: field });
    b.box(0.07, 0.035, 0.03, finish.iron, { at: [x + 0.2, 1.08, -0.32] });
  }
  b.bar([0, 0.62, 0.3], [0, 0.09, 2.95], 0.04, p, { tint: field }, 8);
  b.bar([-0.55, 0.42, 1.2], [0.55, 0.42, 1.2], 0.03, p, { tint: field }, 8);
  b.box(1.1, 0.03, 0.3, p, { at: [0, 0.5, 0.45], tint: field });
  b.bar([0, 0.62, -0.3], [0, 0.4, -0.9], 0.03, finish.iron);
}
// MG 08 on its sledge
export function maxim(b: Build) {
  const p = finish.paintIn,
    s1 = finish.steelIn;
  b.within({ at: [0, 0.52, 0.12] }, () => {
    b.add(new T.CylinderGeometry(0.055, 0.055, 0.72, 16).rotateX(Math.PI / 2), p, { at: [0, 0, 0.5], tint: grey });
    for (const z of [0.16, 0.84]) b.add(new T.CylinderGeometry(0.06, 0.06, 0.03, 16).rotateX(Math.PI / 2), finish.brass, { at: [0, 0, z] });
    b.add(new T.CylinderGeometry(0.014, 0.024, 0.12, 10).rotateX(Math.PI / 2), s1, { at: [0, 0, 0.92] });
    b.box(0.105, 0.18, 0.44, s1, { at: [0, 0.0, -0.08] }, 0.008);
    b.box(0.13, 0.05, 0.12, finish.brass, { at: [0, 0.01, 0.02] });
    b.box(0.03, 0.1, 0.02, s1, { at: [0, 0.13, -0.18] });
    for (const s of [-1, 1]) b.bar([s * 0.045, -0.05, -0.3], [s * 0.045, 0.06, -0.36], 0.013, finish.timberIn, { tint: 0x5e3b22 });
    b.add(ring(0.045, 0.01, 14, 6), s1, { at: [0.07, 0, -0.12], turn: [0, 1.57, 0] });
  });
  for (const s of [-1, 1]) {
    b.add(sweep([[s * 0.26, 0.03, -0.75], [s * 0.26, 0.02, 0.2], [s * 0.24, 0.05, 0.66], [s * 0.2, 0.2, 0.84]], 0.02, 6), p, { tint: grey });
    b.bar([s * 0.25, 0.04, -0.6], [s * 0.07, 0.42, -0.02], 0.016, p, { tint: grey });
    b.bar([s * 0.25, 0.04, 0.4], [s * 0.07, 0.42, 0.06], 0.016, p, { tint: grey });
  }
  b.box(0.18, 0.1, 0.28, p, { at: [0, 0.42, 0.02], tint: grey }, 0.01);
  b.box(0.54, 0.03, 0.09, p, { at: [0, 0.05, -0.55], tint: grey });
  b.box(0.3, 0.05, 0.18, finish.leather, { at: [0, 0.24, -0.5] });
}
export function shell(b: Build, cal = 0.15) {
  const r = cal / 2;
  b.lathe([[0, 0], [r, 0.004], [r, cal * 2.5], [r * 0.84, cal * 3.15], [r * 0.5, cal * 3.72], [r * 0.28, cal * 3.92], [0, cal * 3.95]], finish.paint, { tint: 0x51483a }, 9);
  b.lathe([[r * 1.035, 0.066], [r * 1.035, 0.089]], finish.brass, {}, 9);
}
export function barrel(b: Build, h = 0.86, r = 0.27) {
  b.lathe([[r * 0.8, 0], [r * 0.94, h * 0.2], [r, h * 0.5], [r * 0.94, h * 0.8], [r * 0.8, h], [r * 0.76, h], [r * 0.76, h - 0.03], [0, h - 0.03]], finish.timber, { tint: 0x7a6448, uvTurn: true }, 20);
  for (const [y, k] of [[0.06, 0.845], [0.2, 0.945], [0.8, 0.945], [0.94, 0.845]]) b.lathe([[r * k + 0.002, y * h - 0.018], [r * k + 0.006, y * h - 0.018], [r * k + 0.006, y * h + 0.018], [r * k + 0.002, y * h + 0.018]], finish.iron, {}, 20);
}
export function sack(b: Build, r: () => number, l = 0.55, put: { at: V3; turn?: V3 } = { at: [0, 0, 0] }) {
  const rows: V3[][] = [];
  for (let i = 0; i <= 8; ++i) {
    const u = i / 8,
      k = Math.pow(Math.sin(Math.min(1, Math.max(0, u * 0.94 + 0.03)) * Math.PI), 0.4),
      row: V3[] = [];
    for (let j = 0; j < 12; ++j) {
      const a = (j / 12) * Math.PI * 2;
      row.push([(u - 0.5) * l, Math.max(0, 0.085 + Math.sin(a) * 0.09 * k * (1 + (r() - 0.5) * 0.1)), Math.cos(a) * 0.17 * k * (1 + (r() - 0.5) * 0.1)]);
    }
    rows.push(row);
  }
  b.add(skin(rows.reverse(), true), finish.sack, { ...put, tint: new T.Color(0xffffff).multiplyScalar(0.75 + r() * 0.3) });
}
// Cloth thrown over a load w × d × h
export function draped(b: Build, w: number, d: number, h: number, f: Finish, tint: number, r: () => number, reach = 0.96, put: { at?: V3; turn?: V3 } = {}) {
  const n = 52,
    rows: V3[][] = [],
    ph = r() * 9,
    lump = r() * 9;
  const edge = (a: number, k: number): [number, number] => {
    const c = Math.cos(a),
      s = Math.sin(a),
      e = 5,
      q = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e);
    return [c * q * (w / 2 + k), s * q * (d / 2 + k)];
  };
  const add = (f1: (a: number) => V3) => rows.push(Array.from({ length: n }, (_, j) => f1((-j / n) * Math.PI * 2)));
  const top = (x: number, z: number) => h + Math.sin(x * 3.1 + lump) * 0.03 + Math.sin(z * 4.3 + lump * 2) * 0.03 + 0.05 * Math.sin(x * 1.1 + z * 1.7 + lump);
  for (const k of [0.02, 0.35, 0.7, 0.93]) add((a) => { const [x, z] = edge(a, 0); return [x * k, top(x * k, z * k), z * k]; });
  for (let i = 0; i <= 7; ++i) {
    const u = i / 7,
      y = 1 - u * reach;
    add((a) => {
      const fold = (Math.sin(a * 13 + ph) * 0.5 + Math.sin(a * 23 + ph * 2) * 0.3 + Math.sin(a * 5 + ph) * 0.4) * 0.075 * Math.pow(u, 0.8),
        [x, z] = edge(a, 0.02 + u * 0.1 + fold);
      return [x, Math.max(0.01, (h - 0.03) * y + (i === 7 ? Math.sin(a * 7 + ph) * 0.05 : 0)), z];
    });
  }
  b.add(skin(rows, true), f, { ...put, tint });
}
export function lashed(b: Build, w: number, d: number, h: number, n = 3) {
  for (let i = 0; i < n; ++i) {
    const x = ((i + 0.5) / n - 0.5) * w * 0.9;
    b.add(sweep([[x, 0.05, d / 2 + 0.2], [x, h * 0.7, d / 2 + 0.07], [x, h + 0.06, d / 2 - 0.05], [x + 0.03, h + 0.09, 0], [x, h + 0.06, -d / 2 + 0.05], [x, h * 0.7, -d / 2 - 0.07], [x, 0.05, -d / 2 - 0.2]], 0.011, 5, 26), finish.rope);
  }
}
export function coil(b: Build, r = 0.32, at: V3 = [0, 0, 0], turns = 5) {
  const pts: V3[] = [];
  for (let i = 0; i <= turns * 14; ++i) {
    const a = (i / 14) * Math.PI * 2;
    pts.push([Math.cos(a) * (r + Math.sin(i * 0.7) * 0.012), 0.02 + (i / 14) * 0.036, Math.sin(a) * (r + Math.cos(i * 0.5) * 0.012)]);
  }
  b.add(sweep(pts, 0.021, 6, pts.length * 2), finish.rope, { at });
}
export function brazier(b: Build) {
  for (let i = 0; i < 3; ++i) {
    const a = i * 2.094;
    b.bar([Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22], 0.013, finish.iron);
  }
  b.add(new T.CylinderGeometry(0.29, 0.23, 0.46, 18, 1, true), finish.iron, { at: [0, 0.56, 0] });
  b.add(new T.CylinderGeometry(0.28, 0.22, 0.45, 18, 1, true).scale(-1, 1, 1), finish.iron, { at: [0, 0.56, 0] });
  const r = random(44);
  for (let i = 0; i < 46; ++i) {
    const a = r() * 6.28,
      q = Math.sqrt(r()) * 0.24;
    b.add(new T.IcosahedronGeometry(0.035 + r() * 0.03, 0), r() < 0.5 ? finish.ember : finish.coal, { at: [Math.cos(a) * q, 0.68 + r() * 0.07, Math.sin(a) * q], turn: [r() * 3, r() * 3, 0] });
  }
  for (let i = 0; i < 14; ++i) {
    const a = (i / 14) * 6.283;
    b.box(0.03, 0.12, 0.006, finish.ember, { at: [Math.cos(a) * 0.263, 0.52, Math.sin(a) * 0.263], turn: [0, -a + Math.PI / 2, 0] });
  }
}
export function sentryBox(b: Build) {
  const r = random(3);
  b.box(1.02, 0.08, 1.02, finish.timber, { at: [0, 0.04, 0], tint: 0x6d6250 });
  for (const [x, z, t] of [[0, -0.46, 0], [-0.46, 0, Math.PI / 2], [0.46, 0, Math.PI / 2]] as const) b.within({ at: [x, 0.08, z], turn: [0, t, 0] }, () => planks(b, 0, 0, 0.94, 2.05, 0, finish.boards, r, 0x74705e, 0.004));
  for (const s of [-1, 1]) {
    b.box(0.07, 2.1, 0.07, finish.timber, { at: [s * 0.46, 1.1, 0.46], tint: 0x6d6250, uvTurn: true });
    b.box(1.28, 0.03, 0.78, finish.sheet, { at: [0, 2.33, s * 0.3], turn: [s * 0.55, 0, 0] });
  }
  b.box(0.92, 0.16, 0.03, finish.boards, { at: [0, 2.06, 0.47], tint: 0x74705e, uvTurn: true });
}
export const many = (n: number, f: (i: number) => Parameters<typeof matrix>[0]) => Array.from({ length: n }, (_, i) => matrix(f(i)));
