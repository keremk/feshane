// The boats of the night: the motorboats Avniye and İsmet, a lighter under load, rowing boats, the steam pinnace
// of the guard, and the steam ferry of the Haliç company asleep at its pier.
import * as T from 'three';
import { Build, ball, extrude, matrix, random, ring, skin, sweep, type Put, type V3 } from '../render/kit.ts';
import { finish, type Finish } from '../render/materials.ts';
import { Smoke } from '../render/smoke.ts';
import { waterLevel } from '../site.ts';
import { decks, solid } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { cargo } from '../render/models.ts';
import { painted } from './parts.ts';

interface Hull {
  long: number;
  beam: number;
  draft: number;
  free: number;
  bow: number;
  stern: number;
  // Width of the stern as part of the beam
  tran: number;
  rake?: number;
  full?: number;
}
const N = 80,
  M = 18;
function frame(h: Hull) {
  const mid = 0.46,
    half = (u: number) => (u > mid ? Math.pow(Math.max(0, 1 - Math.pow((u - mid) / (1 - mid), h.full ?? 2.3)), 0.85) : h.tran + (1 - h.tran) * (1 - Math.pow((mid - u) / mid, 2.6))) * (h.beam / 2),
    sheer = (u: number) => h.free + (u > mid ? h.bow * Math.pow((u - mid) / (1 - mid), 2) : h.stern * Math.pow((mid - u) / mid, 2)),
    keel = (u: number) => -h.draft + (u < 0.1 ? (0.1 - u) * 2.5 * h.draft : 0) + (u > 0.92 ? (u - 0.92) * 3 * h.draft : 0);
  const at = (u: number, v: number, inset = 0): V3 => {
    const a = (v * Math.PI) / 2,
      k = keel(u),
      s = sheer(u),
      flare = 1 - (1 - Math.pow(v, 0.8)) * Math.max(0, u - 0.6) * 0.9,
      y = k + (s - k) * (1 - Math.pow(Math.cos(a), 1.1)) + inset * 0.6 * (1 - v);
    return [Math.max(0, half(u) * Math.pow(Math.sin(a), 0.62) * flare - inset), y, (u - 0.5) * h.long + (h.rake ?? 0.4) * v * Math.pow(u, 8) - (h.rake ?? 0.4) * 0.3 * v * Math.pow(1 - u, 8)];
  };
  return { at, half, sheer };
}
// Strips between two heights on the side; "out" looks to the water
function plating(b: Build, h: Hull, v0: number, v1: number, f: Finish, tint: number, out = true, inset = 0) {
  const { at } = frame(h);
  for (const s of [-1, 1]) {
    const rows: V3[][] = [];
    for (let i = 0; i <= N; ++i) {
      const row: V3[] = [];
      for (let j = 0; j <= M; ++j) {
        const p = at(i / N, v0 + ((v1 - v0) * j) / M, inset);
        row.push([s * p[0], p[1], p[2]]);
      }
      rows.push(s > 0 === out ? row : row.reverse());
    }
    b.add(skin(rows), f, { tint });
  }
  // stern board
  if (h.tran > 0) {
    const pts: [number, number][] = [];
    for (let j = 0; j <= M; ++j) {
      const p = at(0, v0 + ((v1 - v0) * j) / M, inset);
      pts.push([p[0], p[1]]);
    }
    const z = at(0, 1)[2];
    b.add(extrude([...pts, ...pts.map(([x, y]): [number, number] => [-x, y]).reverse()], 0.05), f, { at: [0, 0, z - (out ? 0.02 : -0.03)], tint });
  }
}
function rail(b: Build, h: Hull, v: number, r: number, f: Finish, tint: number, lift = 0) {
  const { at } = frame(h);
  for (const s of [-1, 1]) b.add(sweep(Array.from({ length: N + 1 }, (_, i) => { const p = at(i / N, v); return [s * (p[0] + r * 0.3), p[1] + lift, p[2]] as V3; }), r, 10, N * 2), f, { tint });
}
function deck(b: Build, h: Hull, drop: number, f: Finish, tint: number, u0 = 0, u1 = 0.985) {
  const { half, sheer } = frame(h),
    rows: V3[][] = [];
  for (let i = 0; i <= N; ++i) {
    const u = u0 + ((u1 - u0) * i) / N,
      w = half(u) * 0.985 - 0.02,
      y = sheer(u) - drop,
      z = (u - 0.5) * h.long,
      row: V3[] = [];
    for (let j = 0; j <= 6; ++j) {
      const x = (j / 3 - 1) * w;
      row.push([x, y + 0.05 * (1 - Math.pow(x / Math.max(w, 0.1), 2)), z]);
    }
    rows.push(row.reverse());
  }
  b.add(skin(rows), f, { tint, uvTurn: false });
}
const script = (text: string, w: number, h: number, ink = '#d9d0b4') =>
  painted(w, h, (c, W, H) => {
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.font = `${H * 0.62}px "DecoType Naskh","Geeza Pro",serif`;
    c.fillText(text, W / 2, H * 0.5);
  }, { px: 512, alpha: true, rough: 0.8 });

// A fender of old rope: hitched round and round a core, fat in the middle, an eye on top
function fender(b: Build, at: V3, r: number, h: number) {
  const n = Math.round(h / 0.03),
    p: [number, number][] = [[0, 0]];
  for (let i = 0; i < n; ++i)
    for (let k = 0; k < 4; ++k) {
      const t = (i + k / 4) / n;
      p.push([r * (0.45 + 0.55 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9)), 0.6)) + 0.0085 * Math.sin((k / 4) * Math.PI), t * h]);
    }
  p.push([0, h]);
  b.lathe(p, finish.cord, { at, tint: 0x5d4e38, turn: [0.03, at[2], 0.02] }, 18);
  b.add(ring(0.035, 0.011, 14, 7), finish.cord, { at: [at[0], at[1] + h + 0.02, at[2]], tint: 0x5d4e38 });
}
const load = (g: T.Object3D, name: string, places: Put[], level = 1) => g.add(cargo(name, places.map((p) => matrix(p)), level));
function motorboat(name: string, hullTint: number, stripe: number, chests: number, seed: number) {
  const h: Hull = { long: 15.5, beam: 4, draft: 1.05, free: 0.95, bow: 1.15, stern: 0.45, tran: 0.62, rake: 0.7 },
    b = new Build(name),
    r = random(seed),
    g = new T.Group(),
    f = finish.timber,
    { sheer, half, at } = frame(h);
  plating(b, h, 0, 0.62, f, 0x5a2a1c);
  plating(b, h, 0.62, 0.9, f, hullTint);
  plating(b, h, 0.9, 1, f, stripe);
  plating(b, h, 0.62, 1, f, 0x8a8069, false, 0.07);
  rail(b, h, 1, 0.055, f, 0x8a6f4c, 0.02);
  rail(b, h, 0.9, 0.045, f, 0x3b2c20);
  rail(b, h, 0.78, 0.05, f, 0x3b2c20);
  deck(b, h, 0.42, finish.boards, 0xb0a288);
  // stem post
  const stem: V3[] = [];
  for (let j = 0; j <= 8; ++j) stem.push([0, at(1, j / 8)[1], at(1, j / 8)[2] + 0.02]);
  stem.push([0, stem[8][1] + 0.35, stem[8][2] + 0.05]);
  b.add(sweep(stem, 0.075, 7), f, { tint: 0x3b2c20 });
  const y = (z: number) => sheer(z / h.long + 0.5) - 0.37;
  // hold with its coaming and load
  b.box(2.3, 0.34, 0.07, f, { at: [0, y(3) + 0.12, 3.1], tint: 0x6b553a });
  b.box(2.3, 0.34, 0.07, f, { at: [0, y(-0.6) + 0.15, -0.7], tint: 0x6b553a });
  for (const s of [-1, 1]) b.box(0.07, 0.34, 3.8, f, { at: [s * 1.13, y(1) + 0.15, 1.2], tint: 0x6b553a });
  b.box(2.2, 0.03, 3.7, finish.plain, { at: [0, y(1) + 0.01, 1.2], tint: 0x0b0a09 });
  if (chests) load(g, 'chest', Array.from({ length: chests }, (_, i) => ({ at: [-0.72 + (i % 3) * 0.7 + (r() - 0.5) * 0.06, y(1) + 0.02 + Math.floor(i / 9) * 0.44, 0.02 + (Math.floor(i / 3) % 3) * 1.18 + (r() - 0.5) * 0.06], turn: [0, Math.PI / 2 + (r() - 0.5) * 0.12, 0], scale: 0.94 })));
  // wheelhouse
  const wy = y(-4.9),
    paint = 0xa9a78f;
  b.box(2.0, 1.0, 2.3, finish.siding, { at: [0, wy + 0.5, -4.9], tint: paint });
  for (const [x, z] of [[-0.95, -6], [0.95, -6], [-0.95, -3.8], [0.95, -3.8], [0, -3.8], [-0.95, -4.9], [0.95, -4.9]]) b.box(0.1, 0.8, 0.1, f, { at: [x, wy + 1.38, z], tint: paint, uvTurn: true });
  b.box(2.02, 0.12, 2.32, f, { at: [0, wy + 1.03, -4.9], tint: 0x6b553a });
  b.box(2.5, 0.09, 2.9, finish.canvas, { at: [0, wy + 1.82, -4.85], tint: 0x807a68 }, 0.03);
  for (const s of [-1, 1]) b.box(0.01, 0.72, 2.1, finish.glass, { at: [s * 0.95, wy + 1.42, -4.9] });
  b.box(1.8, 0.72, 0.01, finish.glass, { at: [0, wy + 1.42, -3.8] });
  b.add(ring(0.32, 0.022, 24, 6), f, { at: [0, wy + 1.05, -4.1], turn: [-0.3, 0, 0], tint: 0x4a2f1c });
  for (let i = 0; i < 6; ++i) b.within({ at: [0, wy + 1.05, -4.1], turn: [-0.3, 0, i * 1.047] }, () => b.bar([0, 0, 0], [0.4, 0, 0], 0.013, f, { tint: 0x4a2f1c }, 5));
  // engine casing, exhaust with its silencer
  b.box(1.35, 0.55, 1.4, finish.boards, { at: [0, y(-2.5) + 0.3, -2.4], tint: 0x9a9078 }, 0.02);
  const ex: V3 = [0.42, y(-2.5) + 0.5, -2.75];
  b.rod(0.075, 2.1, finish.iron, { at: ex }, 14);
  b.rod(0.125, 0.75, finish.iron, { at: [ex[0], ex[1] + 0.35, ex[2]] }, 16);
  b.add(new T.CylinderGeometry(0.08, 0.08, 0.04, 14, 1, true), finish.ember, { at: [ex[0], ex[1] + 2.08, ex[2]], tint: 0x552211 });
  // mast, boom, stays
  const my = y(3.6);
  b.rod(0.09, 6.4, f, { at: [0, my, 3.55], tint: 0x9b7d54, uvTurn: true }, 12, 0.055);
  b.bar([0, my + 0.8, 3.4], [0.35, my + 3.5, -0.9], 0.05, f, { tint: 0x9b7d54 }, 10);
  b.bar([0, my + 6.1, 3.55], [0.35, my + 3.5, -0.9], 0.011, finish.cord, { tint: 0x40372a }, 5);
  b.bar([0, my + 6.2, 3.55], [0, sheer(1), h.long / 2 + 0.4], 0.011, finish.cord, { tint: 0x40372a }, 5);
  for (const s of [-1, 1]) for (const z of [2.6, 3.4]) b.bar([0, my + 5.7, 3.55], [s * half(z / h.long + 0.5), sheer(z / h.long + 0.5), z], 0.011, finish.cord, { tint: 0x40372a }, 5);
  b.bar([0.35, my + 3.45, -0.88], [0.35, my + 1.2, -0.88], 0.010, finish.cord, { tint: 0x40372a }, 5);
  b.add(ring(0.05, 0.014, 12, 6, 4.6), finish.iron, { at: [0.35, my + 1.12, -0.88] });
  // gear
  load(g, 'coil', [{ at: [0.55, y(4.7) + 0.04, 4.7], turn: [0, 2, 0], scale: 0.8 }, { at: [-0.7, y(-6.6) + 0.04, -6.7], turn: [0, 0.4, 0], scale: 0.7 }]);
  load(g, 'bucket', [{ at: [0.9, y(-1.4) + 0.03, -1.3], turn: [0, 1, 0], scale: 0.85 }]);
  load(g, 'heapB', [{ at: [-0.75, y(-1.6) + 0.02, -1.8], turn: [0, 1, 0], scale: [0.5, 0.8, 0.6] }], 0);
  b.bar([0, y(6) + 0.05, 6.1], [0, y(6) + 0.6, 6.1], 0.08, f, { tint: 0x4a3524 }, 8);
  b.add(sweep([[-0.25, y(6) + 0.3, 6.4], [0, y(6) + 0.1, 6.7], [0.25, y(6) + 0.3, 6.4]], 0.03, 6), finish.iron);
  for (const [s, z] of [[-1, -3], [-1, 1], [-1, 4], [1, -2], [1, 2.6]] as const) {
    const u = z / h.long + 0.5;
    fender(b, [s * (half(u) + 0.13), sheer(u) - 0.8, z], 0.12, 0.55);
    b.bar([s * (half(u) + 0.13), sheer(u) - 0.3, z], [s * half(u), sheer(u) + 0.05, z], 0.011, finish.cord, { tint: 0x40372a }, 5);
  }
  for (const n of ['lantern', 'lanternglass']) load(g, n, [{ at: [0.55, wy + 1.76 - 0.368, -4.5], turn: [0, 0.4, 0], scale: 1.25 }]);
  b.lathe([[0, 0], [0.008, 0.006], [0.011, 0.016], [0.009, 0.03], [0.004, 0.046], [0, 0.056]], finish.lamp, { at: [0.55, wy + 1.76 - 0.272, -4.5] }, 12);
  g.add(b.finish());
  for (const s of [-1, 1]) {
    const m = script(name, 1.5, 0.52),
      u = 0.83,
      a = at(u, 0.95),
      c = at(u + 0.05, 0.95);
    m.position.set(s * (a[0] + 0.035), a[1] - 0.05, a[2]);
    m.rotation.set(0, s > 0 ? Math.PI / 2 - Math.atan2(a[0] - c[0], c[2] - a[2]) : -Math.PI / 2 + Math.atan2(a[0] - c[0], c[2] - a[2]), 0);
    m.renderOrder = 2;
    g.add(m);
  }
  return { group: g, pipe: new T.Vector3(ex[0], ex[1] + 2.15, ex[2]), lamp: [0.55, wy + 1.5, -4.5] as V3 };
}
function lighter() {
  const h: Hull = { long: 17, beam: 5.4, draft: 0.9, free: 1.0, bow: 0.85, stern: 0.7, tran: 0.3, full: 3.4, rake: 0.8 },
    b = new Build('Mavna'),
    r = random(12);
  plating(b, h, 0, 0.62, finish.timber, 0x33261c);
  plating(b, h, 0.62, 1, finish.timber, 0x5c4a35);
  plating(b, h, 0.3, 1, finish.timber, 0x6f5f49, false, 0.09);
  rail(b, h, 1, 0.09, finish.timber, 0x6b5238, 0.03);
  rail(b, h, 0.8, 0.06, finish.timber, 0x2e2118);
  deck(b, h, 1.15, finish.boards, 0x8f8068);
  deck(b, h, 0.16, finish.boards, 0xa09274, 0.86, 0.98);
  deck(b, h, 0.16, finish.boards, 0xa09274, 0.01, 0.13);
  const boxes: Put[] = [];
  for (let k = 0; k < 3; ++k) for (let i = 0; i < 6; ++i) for (let j = 0; j < 3; ++j) if (k < 1 || r() < [1, 0.9, 0.35][k]) boxes.push({ at: [-1.33 + j * 1.33 + (r() - 0.5) * 0.07, -0.12 + k * 0.463, -1.3 + i * 0.64 + (r() - 0.5) * 0.05], turn: [0, (r() - 0.5) * 0.12 + (r() < 0.5 ? Math.PI : 0), 0] });
  b.add(sweep([[0, 1.5, -8.2], [0, 2.0, -7], [0, 2.1, -5.9]], 0.06, 7), finish.timber, { tint: 0x7a6040 });
  b.box(0.08, 1.7, 0.7, finish.timber, { at: [0, 0.6, -8.8], tint: 0x33261c });
  b.bar([0, 1.0, 7.4], [0, 1.95, 7.4], 0.11, finish.timber, { tint: 0x4a3524 }, 8);
  b.bar([0.7, 0.55, 3], [1.6, 1.3, 6.4], 0.05, finish.timber, { tint: 0x8d724b }, 8);
  for (const s of [-1, 1]) for (const z of [-4, 0, 4]) fender(b, [s * 2.8, 0.15, z], 0.15, 0.7);
  const g = b.finish();
  load(g, 'chest', boxes);
  load(g, 'pileC', [{ at: [0, -0.12, -4.3], turn: [0, 0.1, 0], scale: [1.35, 0.9, 1.1] }], 0);
  load(g, 'coil', [{ at: [-0.8, 1.42, 6.6], turn: [0, 1, 0], scale: 0.95 }]);
  load(g, 'barrel', [{ at: [1.4, -0.12, 3.4], scale: 0.8 }, { at: [-1.5, -0.12, 3.6], turn: [0, 2, 0], scale: 0.8 }]);
  return g;
}
function sandal(tint: number, stripe: number, seed: number, long = 5.4, oars = 2) {
  const slim = long > 7,
    h: Hull = { long, beam: slim ? 1.7 : 1.55, draft: 0.22, free: 0.42, bow: slim ? 0.65 : 0.34, stern: slim ? 0.5 : 0.16, tran: slim ? 0.05 : 0.42, rake: 0.35 },
    b = new Build('Sandal'),
    r = random(seed);
  plating(b, h, 0, 0.84, finish.timber, tint);
  plating(b, h, 0.84, 1, finish.timber, stripe);
  plating(b, h, 0.05, 1, finish.timber, 0x8f7d5d, false, 0.03);
  rail(b, h, 1, 0.028, finish.timber, 0x6b4e30, 0.01);
  const { half, sheer } = frame(h);
  for (const u of slim ? [0.2, 0.36, 0.52, 0.68, 0.82] : [0.16, 0.42, 0.66]) b.box(half(u) * 1.94, 0.03, 0.24, finish.timber, { at: [0, sheer(u) - 0.14, (u - 0.5) * long], tint: 0xa98e63 });
  b.box(0.7, 0.02, long * 0.6, finish.boards, { at: [0, -0.08, 0], tint: 0x8f7d5d });
  for (let i = 0; i < oars; ++i) {
    const s = i % 2 ? 1 : -1,
      z = -0.3 + Math.floor(i / 2) * 1.4;
    b.bar([s * 0.25, sheer(0.5) + 0.02, z - 1.5], [s * 0.38, sheer(0.5) + 0.05, z + 1.2], 0.022, finish.timber, { tint: 0xb79a6a }, 7);
    b.box(0.13, 0.014, 0.6, finish.timber, { at: [s * 0.4, sheer(0.5) + 0.055, z + 1.4], tint: 0xb79a6a });
    b.bar([s * half(0.5), sheer(0.5), z * 0.4], [s * half(0.5), sheer(0.5) + 0.12, z * 0.4], 0.014, finish.iron);
  }
  const g = b.finish();
  load(g, 'coil', [{ at: [0, -0.06, long * 0.33], turn: [0, r() * 6, 0], scale: 0.38 }], 2);
  if (!slim) load(g, 'bucket', [{ at: [0.15, -0.06, -long * 0.3], turn: [0, r() * 6, 0], scale: 0.7 }]);
  return g;
}
function pinnace() {
  const h: Hull = { long: 15.2, beam: 3.0, draft: 0.95, free: 0.85, bow: 0.55, stern: 0.12, tran: 0.35, rake: 0.05, full: 2.1 },
    b = new Build('Steam pinnace'),
    p = finish.paint,
    { sheer, half } = frame(h),
    y = (z: number) => sheer(z / h.long + 0.5);
  plating(b, h, 0, 0.6, p, 0x4d2620);
  plating(b, h, 0.6, 0.95, p, 0x5e666b);
  plating(b, h, 0.95, 1, p, 0xb5b19c);
  plating(b, h, 0.6, 1, p, 0x7f8482, false, 0.05);
  rail(b, h, 1, 0.04, finish.timber, 0x7a5a38, 0.01);
  deck(b, h, 0.06, finish.boards, 0xc0b294, 0.6, 0.98);
  deck(b, h, 0.62, finish.boards, 0xa99b80, 0.02, 0.6);
  // boiler casing, funnel, vents
  b.box(1.6, 0.72, 3.0, p, { at: [0, y(1) + 0.16, 0.7], tint: 0x5e666b }, 0.08);
  b.rod(0.24, 1.9, p, { at: [0, y(1) + 0.45, 1.3], tint: 0x9a9883 }, 20);
  b.lathe([[0.24, 0], [0.28, 0.03], [0.28, 0.3], [0.24, 0.33]], p, { at: [0, y(1) + 2.02, 1.3], tint: black }, 20);
  b.lathe([[0.245, 0], [0.262, 0.02], [0.262, 0.07], [0.245, 0.09]], finish.brass, { at: [0, y(1) + 1.0, 1.3] }, 20);
  for (const s of [-1, 1]) {
    b.rod(0.07, 0.6, finish.brass, { at: [s * 0.55, y(1) + 0.5, 2.0] }, 12);
    b.add(ball(0.13, 14, 10), finish.brass, { at: [s * 0.55, y(1) + 1.13, 2.05], scale: [1, 1, 0.8] });
    b.box(0.35, 0.05, 3.6, finish.timber, { at: [s * (half(0.25) - 0.25), y(-3.6) - 0.24, -3.6], tint: 0x9b7748 });
    for (const z of [-5.6, -3.7, -1.8]) b.bar([s * (half(z / h.long + 0.5) - 0.08), y(z), z], [s * (half(z / h.long + 0.5) - 0.12), y(z) + 1.35, z], 0.016, finish.brass);
  }
  // awning
  const rows: V3[][] = [];
  for (let i = 0; i <= 10; ++i) {
    const z = -6.1 + i * 0.47,
      w = half(z / h.long + 0.5) + 0.06;
    rows.push(Array.from({ length: 13 }, (_, j) => { const v = 1 - j / 6; return [v * w, y(z) + 1.36 + 0.24 * (1 - v * v) - Math.abs(Math.sin(i * 0.785)) * 0.03 - (Math.abs(v) > 0.99 ? 0.13 : 0), z] as V3; }));
  }
  b.add(skin(rows, false, true), finish.cloth, { tint: 0xa9a48e });
  // cabin forward, wheel, searchlight, gun mounting under cover
  b.box(1.5, 0.45, 1.7, p, { at: [0, y(4) + 0.12, 3.6], tint: 0x6b7274 }, 0.1);
  b.add(ring(0.24, 0.018, 24, 6), finish.timber, { at: [0, y(-0.8) + 0.5, -1.2], tint: 0x5a3a20 });
  b.add(new T.CylinderGeometry(0.19, 0.19, 0.26, 20).rotateX(Math.PI / 2), finish.brass, { at: [0, y(4) + 0.72, 3.9] });
  b.add(new T.CircleGeometry(0.175, 20), finish.glass, { at: [0, y(4) + 0.72, 4.032] });
  b.rod(0.04, 0.35, p, { at: [0, y(4) + 0.3, 3.9], tint: 0x5e666b });
  b.bar([0, y(-7.3), -7.3], [0, y(-7.3) + 1.7, -7.7], 0.018, finish.timber, { tint: 0x9b7748 });
  b.bar([0, y(6.9), 6.9], [0, y(6.9) + 1.3, 6.95], 0.015, finish.timber, { tint: 0x9b7748 });
  const g = b.finish();
  load(g, 'overgun', [{ at: [0, y(5.6) - 0.05, 5.6], scale: [0.42, 0.62, 0.62] }], 1);
  const flag = painted(1.1, 0.6, (c, W, H) => {
    c.fillStyle = '#c9c4b4';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#8c1f1c';
    c.fillRect(W * 0.46, 0, W * 0.08, H);
    c.fillRect(0, H * 0.44, W, H * 0.12);
    c.fillStyle = '#1b2547';
    c.fillRect(0, 0, W * 0.46, H * 0.44);
    c.lineWidth = H * 0.09;
    c.strokeStyle = '#c9c4b4';
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(W * 0.46, H * 0.44); c.moveTo(W * 0.46, 0); c.lineTo(0, H * 0.44);
    c.moveTo(W * 0.23, 0); c.lineTo(W * 0.23, H * 0.44); c.moveTo(0, H * 0.22); c.lineTo(W * 0.46, H * 0.22);
    c.stroke();
    c.lineWidth = H * 0.045;
    c.strokeStyle = '#8c1f1c';
    c.stroke();
  }, { px: 256 });
  // It hangs in the still night air
  const pos = (flag.geometry = new T.PlaneGeometry(1.1, 0.6, 16, 6)).attributes.position as T.BufferAttribute;
  for (let i = 0; i < pos.count; ++i) {
    const u = pos.getX(i) / 1.1 + 0.5,
      v = pos.getY(i);
    pos.setXYZ(i, Math.sin(u * 14 + v * 2) * 0.05 * u, v - u * u * 0.62, -u * 0.42);
  }
  flag.geometry.computeVertexNormals();
  flag.material.side = T.DoubleSide;
  flag.position.set(0, y(-7.3) + 1.38, -7.68);
  g.add(flag);
  return g;
}
const black = 0x161718;
function ferry() {
  const h: Hull = { long: 33, beam: 5.8, draft: 1.5, free: 1.35, bow: 0.7, stern: 0.35, tran: 0.35, rake: 0.3 },
    b = new Build('Haliç ferry'),
    p = finish.paint,
    { sheer, half } = frame(h);
  plating(b, h, 0, 0.55, p, 0x4d2620);
  plating(b, h, 0.55, 0.96, p, black);
  plating(b, h, 0.96, 1, p, 0xb7b099);
  deck(b, h, 0.05, finish.boards, 0xa09274);
  const y = 1.45;
  b.box(4.4, 2.25, 19, finish.siding, { at: [0, y + 1.12, -1], tint: 0xc7c2ae });
  for (const s of [-1, 1]) for (let i = 0; i < 14; ++i) {
    const z = -9.6 + i * 1.32;
    b.box(0.03, 0.85, 0.86, i % 5 === 2 ? finish.window : finish.plain, { at: [s * 2.205, y + 1.35, z], tint: i % 5 === 2 ? 0x8a5a30 : 0x14181a });
    b.box(0.05, 0.06, 0.95, finish.timber, { at: [s * 2.215, y + 0.9, z], tint: 0x6b4a2c });
    b.box(0.05, 2.2, 0.1, finish.timber, { at: [s * 2.23, y + 1.1, z + 0.66], tint: 0xa79f88, uvTurn: true });
  }
  b.box(5.6, 0.12, 24, finish.canvas, { at: [0, y + 2.32, -1], tint: 0x9a957f }, 0.03);
  b.box(2.6, 1.9, 2.4, finish.siding, { at: [0, y + 3.3, 6.2], tint: 0xb9b29a });
  b.box(3.2, 0.1, 3.0, finish.canvas, { at: [0, y + 4.3, 6.2], tint: 0x9a957f });
  for (const x of [-0.8, 0, 0.8]) b.box(0.6, 0.75, 0.03, finish.plain, { at: [x, y + 3.55, 7.41], tint: 0x14181a });
  b.rod(0.52, 6.2, p, { at: [0, y + 2.2, 1.6], tint: 0xb59a55 }, 24);
  b.lathe([[0.52, 0], [0.57, 0.04], [0.57, 1.0], [0.52, 1.04]], p, { at: [0, y + 7.4, 1.6], tint: black }, 24);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; ++i) b.bar([s * 2.7, y + 2.36, -12 + i * 1.45], [s * 2.7, y + 3.2, -12 + i * 1.45], 0.018, finish.iron, {}, 5);
    for (const k of [2.8, 3.2]) b.bar([s * 2.7, y + k, -12], [s * 2.7, y + k, 9.8], 0.016, finish.iron, {}, 5);
    for (const z of [-7, -2.5, 4]) b.bar([s * 0.4, y + 7.2, 1.6], [s * 2.4, y + 2.4, z], 0.012, finish.iron, {}, 4);
  }
  b.rod(0.09, 7, finish.timber, { at: [0, y, 11.5], tint: 0x9b7d54, uvTurn: true }, 10, 0.05);
  b.rod(0.08, 5.5, finish.timber, { at: [0, y + 2.2, -9.5], tint: 0x9b7d54, uvTurn: true }, 10, 0.05);
  void sheer;
  void half;
  return b.finish();
}

export function boats(c: Context) {
  const all = new T.Group(),
    afloat: { g: T.Object3D; x: number; z: number; turn: number; k: number; s: number }[] = [];
  const moor = (g: T.Object3D, x: number, z: number, turn: number, k = 1) => {
    all.add(g);
    afloat.push({ g, x, z, turn, k, s: x * 1.7 + z });
    return g;
  };
  const avniye = motorboat('عونیه', 0x23384a, 0xb8ac84, 9, 1),
    ismet = motorboat('عصمت', 0x2d2c28, 0x7c2c20, 14, 2),
    HP = Math.PI / 2;
  // İsmet lies alongside, bow downstream, ready to leave the Haliç
  moor(ismet.group, 15, 36.2, -HP, 0.7);
  c.lamps.add(ismet.lamp, 1.6, { on: ismet.group, reach: 7 });
  moor(lighter(), -10, 36.9, HP, 0.35);
  moor(sandal(0x5b6a5c, 0xb9a878, 3), 29.5, 35.4, -HP + 0.08, 1.5);
  moor(sandal(0x6d4a30, 0xc2b594, 4), 36, 36.2, -HP - 0.12, 1.5);
  moor(sandal(0x33495a, 0xb8ac84, 5, 9.6, 4), 48, 35.6, HP, 1.1);
  moor(sandal(0x7c6a4c, 0x44301f, 6), -66, 35.2, HP + 0.1, 1.5);
  moor(sandal(0x46513f, 0xa8986c, 7), -150, 36, HP - 0.2, 1.4);
  const guard = moor(pinnace(), 69, 35.6, HP, 0.6);
  moor(ferry(), -322, 62, HP, 0.15);
  c.lamps.add([0, 2.0, -3.8], 1.8, { on: guard, reach: 8, flicker: 0.03 });
  // ropes to the bollards
  const ropes = new Build('Mooring ropes'),
    rope = (a: V3, d: V3) => ropes.add(sweep([a, [(a[0] * 2 + d[0]) / 3, Math.min(a[1], d[1]) - 0.12, (a[2] * 2 + d[2]) / 3], [(a[0] + d[0] * 2) / 3, Math.min(a[1], d[1]) - 0.1, (a[2] + d[2] * 2) / 3], d], 0.02, 6, 14), finish.rope);
  rope([4.2, 0.45, 32.3], [8.4, 0.75, 35.4]);
  rope([18.4, 0.45, 32.3], [21.6, 0.15, 35.1]);
  rope([-9.8, 0.45, 32.3], [-3.2, 0.55, 35.6]);
  rope([-24, 0.45, 32.3], [-17.4, 0.35, 35.6]);
  rope([32, 0.4, 32.3], [30.8, -0.6, 34.9]);
  rope([60.2, 0.45, 32.3], [63, -0.35, 34.9]);
  rope([74.2, 0.45, 32.3], [75.2, 0.05, 35.1]);
  rope([46.2, 0.45, 32.3], [44.6, -0.4, 35.2]);
  // planks from the quay to the decks
  for (const x of [13.6, -8.5]) ropes.box(0.5, 0.05, 3.3, finish.boards, { at: [x, 0.02, 33.8], turn: [0.045, 0.03, 0], tint: 0xa8997c }, 0.01);
  all.add(ropes.finish());
  // The plank and the deck of İsmet can be walked on
  decks.push({ x0: 13.2, x1: 14.05, z0: 32.3, z1: 35.0, y: -0.12 }, { x0: 11.8, x1: 15.8, z0: 34.95, z1: 37.4, y: -0.06 }, { x0: 9.4, x1: 22, z0: 34.45, z1: 38.05, y: -0.72 });
  solid(16.6, 18.2, 35.4, 37.0, 1, -2);
  solid(18.7, 21.1, 35.1, 37.3, 1.4, -2);
  solid(11.3, 11.6, 36.05, 36.35, 6, -2);

  // Avniye with her loud engine, turning off the quay
  all.add(avniye.group);
  c.lamps.add(avniye.lamp, 1.2, { on: avniye.group, reach: 6 });
  const smoke = new Smoke(70, { life: 9, size: 0.16, grow: 1.5, rise: 0.8, dark: 0.45, thick: 0.62 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  all.add(smoke.mesh);
  const pipe = new T.Vector3(),
    loud = c.loud;
  let turn = 1.2,
    beat = 0;
  const path = (a: number): [number, number] => [-12 + 118 * Math.cos(a), 88 + 34 * Math.sin(a) + 8 * Math.sin(a * 2)];
  c.ticks.push((time, dt) => {
    for (const { g, x, z, turn: t, k, s } of afloat) {
      g.position.set(x, waterLevel + Math.sin(time * 0.9 + s) * 0.03 * k + Math.sin(time * 1.43 + s * 2) * 0.018 * k, z + Math.sin(time * 0.31 + s) * 0.05 * k);
      g.rotation.set(Math.sin(time * 0.77 + s) * 0.006 * k, t + Math.sin(time * 0.23 + s) * 0.01 * k, Math.sin(time * 1.05 + s) * 0.018 * k, 'YXZ');
    }
    const [x, z] = path(turn),
      [x2, z2] = path(turn + 0.01),
      step = Math.hypot(x2 - x, z2 - z) / 0.01,
      head = Math.atan2(x2 - x, z2 - z);
    turn += (dt * 3.1) / step;
    const g = avniye.group;
    g.position.set(x, waterLevel + Math.sin(time * 1.1) * 0.04, z);
    g.rotation.set(-0.022 + Math.sin(time * 1.3) * 0.008, head, Math.sin(time * 0.9) * 0.02, 'YXZ');
    g.updateMatrixWorld();
    c.boats[0].set(x, z, head, 0.85);
    pipe.copy(avniye.pipe).applyMatrix4(g.matrixWorld);
    loud.copy(pipe);
    c.bow = head;
    beat += dt * 6.2;
    if (beat >= 1) {
      beat %= 1;
      smoke.puff(pipe.x, pipe.y, pipe.z, 0.6 + Math.random() * 0.4);
    }
  });
  return all;
}
