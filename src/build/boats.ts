// The boats of the night: the motorboats Avniye and İsmet, a lighter under load, rowing boats, the steam pinnace
// of the guard, and the steam ferry of the Haliç company asleep at its pier.
import * as T from 'three';
import { Build, ball, matrix, random, ring, skin, sweep, type Put, type V3 } from '../render/kit.ts';
import { finish, type Finish } from '../render/materials.ts';
import { Smoke } from '../render/smoke.ts';
import { waterLevel } from '../site.ts';
import { decks, solid } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { cargo } from '../render/models.ts';
import { hawser, painted, wick } from './parts.ts';
import { stage } from './landing.ts';
import { helmsman } from './helm.ts';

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
// The bottom boards on an open boat sit below the waterline. Mark just
// the opening in the stencil so the sea cannot fill the boat. Keep the
// real depth of the boards and cargo for shadows, focus and haze.
const dry = new T.MeshBasicMaterial({
  depthWrite: false, colorWrite: false, side: T.DoubleSide,
  stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp,
});
function openHull(g: T.Group, h: Hull) {
  const { at } = frame(h);
  const rows = Array.from({ length: 41 }, (_, i): V3[] => {
    const [x, y, z] = at(i / 40, .944, .013);
    return [[x, y, z], [-x, y, z]];
  });
  const mask = new T.Mesh(skin(rows), dry);
  mask.name = 'Open hold';
  mask.renderOrder = 7;
  g.add(mask);
}

// Two bollards through the gunwale. The loose end of each warp follows
// the corresponding point on the moving boat, including pitch and roll.
function bitts(b: Build, h: Hull, side: number) {
  const { at } = frame(h);
  return [.084, .905].map((u): V3 => {
    const [x, y, z] = at(u, 1, .013), px = side * x;
    b.rod(.065, .31, finish.iron, { at: [px, y - .12, z] }, 10);
    b.rod(.097, .046, finish.iron, { at: [px, y + .169, z] }, 10);
    b.add(ring(.078, .019, 13, 6), finish.rope, { at: [px, y + .099, z], turn: [Math.PI / 2, 0, 0] });
    return [px, y + .09, z];
  });
}

// Strips between two heights on the side; "out" looks to the water
function plating(b: Build, h: Hull, v0: number, v1: number, f: Finish, tint: number, out = true, inset = 0) {
  const { at } = frame(h);
  const rowsAcross = Math.max(2, Math.ceil(M * Math.abs(v1 - v0)));
  for (const s of [-1, 1]) {
    const rows: V3[][] = [];
    for (let i = 0; i <= N; ++i) {
      const row: V3[] = [];
      for (let j = 0; j <= rowsAcross; ++j) {
        const p = at(i / N, v0 + ((v1 - v0) * j) / rowsAcross, inset);
        row.push([s * p[0], p[1], p[2]]);
      }
      rows.push(s > 0 === out ? row : row.reverse());
    }
    b.add(skin(rows), f, { tint });
  }
  // Follow the rake of the stern all the way down. A flat transom at the
  // height of the rail leaves a triangular gap by the waterline.
  if (h.tran > 0) {
    const rows: V3[][] = [];
    for (let j = 0; j <= rowsAcross; ++j) {
      const [x, y, z] = at(0, v0 + ((v1 - v0) * j) / rowsAcross, inset);
      const row: V3[] = [[x, y, z], [-x, y, z]];
      rows.push(out ? row : row.reverse());
    }
    b.add(skin(rows), f, { tint });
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
function load(g: T.Object3D, name: string, places: Put[], level = 1) {
  const at = places.map(p => matrix(p)), close = cargo(name, at, level);
  g.add(close);
  if (level >= 2 || !/^(chest|coil|heapB|pileC|barrel)$/.test(name)) return;
  const far = cargo(name, at, 2);
  // Hold contents are screened by the hull in water reflections.
  close.children.forEach(p => p.layers.disable(1));
  far.children.forEach(p => {
    p.layers.set(0);
    p.castShadow = false;
  });
  g.add(far);
  close.userData.cargoProxy = far;
}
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
    lightX = seed === 1 ? -.51 : .55, lightZ = seed === 1 ? -4.16 : -4.5,
    paint = 0xa9a78f;
  // Open the wheelhouse down to the deck. A solid pedestal under the
  // windows left the figure and wheel sticking through a table top.
  for (const z of [-3.8, -6]) b.box(1.86, 1.04, .1, finish.siding, { at: [0, wy + .487, z], tint: paint });
  for (const x of [-.95, .95]) {
    b.box(.1, 1.05, 2.30, finish.siding, { at: [x, wy + .48, -4.9], tint: paint });
    b.box(.16, .12, 2.32, f, { at: [x, wy + 1.03, -4.9], tint: 0x6b553a });
    for (const z of [-3.98, -4.87, -5.924]) b.box(.05, 1.02, .112, f, { at: [x * 1.074, wy + .47, z], tint: 0x756953 });
  }
  for (const z of [-3.8, -6])
    b.box(1.98, .12, .164, f, { at: [0, wy + 1.03, z], tint: 0x6b553a });
  b.box(.75, .12, .258, finish.timberIn, { at: [0, wy + 1.01, -3.952], tint: 0x564738 });
  b.bar([0, wy + 1.05, -3.89], [0, wy + 1.05, -4.14], .055, finish.brass, {}, 10);
  b.box(1.64, .11, .38, finish.timberIn, { at: [0, wy + .52, -5.763], tint: 0x615441 });
  b.box(1.82, .099, 2.18, finish.boardsIn, { at: [0, wy + .043, -4.9], tint: 0x57493c, uvTurn: true });
  for (const [x, z] of [[-0.95, -6], [0.95, -6], [-0.95, -3.8], [0.95, -3.8], [0, -3.8], [-0.95, -4.9], [0.95, -4.9]]) b.box(0.1, 0.8, 0.1, f, { at: [x, wy + 1.38, z], tint: paint, uvTurn: true });
  b.box(2.5, 0.09, 2.9, finish.canvas, { at: [0, wy + 1.82, -4.85], tint: 0x807a68 }, 0.03);
  for (const z of [-3.855, -5.984]) {
    b.box(2.12, .079, .169, f, { at: [0, wy + 1.747, z], tint: 0x665038 });
    b.box(1.95, .058, .123, f, { at: [0, wy + 1.095, z], tint: 0x59422e });
  }
  for (const x of [-.95, .95]) {
    b.box(.125, .071, 2.32, f, { at: [x, wy + 1.733, -4.9], tint: 0x59432e });
    b.box(.051, .64, .066, f, { at: [x, wy + 1.414, -4.43], tint: paint });
    b.box(.051, .64, .066, f, { at: [x, wy + 1.414, -5.512], tint: paint });
    b.box(.11, .047, 2.36, f, { at: [x, wy + 1.105, -4.9], tint: paint });
    b.box(.052, .078, 2.89, f, { at: [x * 1.31, wy + 1.796, -4.85], tint: 0x59432e }, .012);
    b.box(.135, .88, .098, f, { at: [x * 1.101, wy + .507, -5.41], tint: 0x624b37 }, .008);
  }
  b.box(1.83, .67, .015, finish.glass, { at: [0, wy + 1.421, -6.01] });
  b.box(.071, .67, .065, f, { at: [0, wy + 1.43, -6], tint: paint });
  for (const s of [-1, 1]) b.box(0.01, 0.72, 2.1, finish.glass, { at: [s * 0.95, wy + 1.42, -4.9] });
  b.box(1.8, 0.72, 0.01, finish.glass, { at: [0, wy + 1.42, -3.8] });
  b.add(ring(0.32, 0.022, 24, 6), f, { at: [0, wy + 1.05, -4.1], turn: [-0.3, 0, 0], tint: 0x4a2f1c });
  for (let i = 0; i < 6; ++i) b.within({ at: [0, wy + 1.05, -4.1], turn: [-0.3, 0, i * 1.047] }, () => b.bar([0, 0, 0], [0.4, 0, 0], 0.013, f, { tint: 0x4a2f1c }, 5));
  // engine casing, exhaust with its silencer
  b.box(1.35, 0.55, 1.4, finish.boards, { at: [0, y(-2.5) + 0.3, -2.4], tint: 0x9a9078 }, 0.02);
  const ex: V3 = [0.42, y(-2.5) + 0.5, -2.75];
  b.rod(0.075, 2.1, finish.iron, { at: ex }, 14);
  b.rod(0.125, 0.75, finish.iron, { at: [ex[0], ex[1] + 0.35, ex[2]] }, 16);
  b.add(new T.CylinderGeometry(0.08, 0.08, 0.04, 14, 1, true), finish.iron, { at: [ex[0], ex[1] + 2.08, ex[2]], tint: 0x584e45 });
  // mast, boom, stays
  const my = y(3.6);
  b.rod(0.09, 6.4, f, { at: [0, my, 3.55], tint: 0x9b7d54, uvTurn: true }, 12, 0.055);
  b.bar([0, my + 0.8, 3.51], [0.35, my + 3.5, -0.9], 0.061, f, { tint: 0x9b7d54 }, 10);
  for (const y of [.72, .87, 5.79, 6.08])
    b.rod(y < 2 ? .112 : .085, .066, finish.iron, { at: [0, my + y, 3.55] });
  b.bar([0, my + 6.1, 3.55], [0.35, my + 3.5, -0.9], 0.016, finish.cord, { tint: 0x40372a }, 6);
  b.add(ball(.089), f, { at: [.325, my + 3.43, -.861], tint: 0x664a32, scale: [.93, 1.55, .91] });
  b.bar([.30, my + 3.42, -.85], [.073, my + 1.51, 3.55], .013, finish.cord, { tint: 0x493828 });
  b.bar([0, my + 6.2, 3.55], [0, sheer(1), h.long / 2 + 0.4], 0.011, finish.cord, { tint: 0x40372a }, 5);
  for (const s of [-1, 1]) for (const z of [2.6, 3.4]) b.bar([0, my + 5.7, 3.55], [s * half(z / h.long + 0.5), sheer(z / h.long + 0.5), z], 0.011, finish.cord, { tint: 0x40372a }, 5);
  b.bar([.35, my + 3.45, -.88], [.35, my + 1.2, -.88], .012, finish.cord, { tint: 0x40372a }, 6);
  b.rod(.028, .092, finish.iron, { at: [.35, my + 1.145, -.88] }, 8);
  b.add(ring(.055, .016, 18, 6, 4.85), finish.iron, { at: [.35, my + 1.1, -.88], turn: [0, 1.25, 1.48] });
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
  for (const n of ['lantern', 'lanternglass']) load(g, n, [{ at: [lightX, wy + 1.76 - .368, lightZ], turn: [0, .4, 0], scale: 1.25 }]);
  wick(b, [lightX, wy + 1.76, lightZ]);
  g.userData.ties = bitts(b, h, -1);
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
  return { group: g, pipe: new T.Vector3(ex[0], ex[1] + 2.15, ex[2]), lamp: [lightX, wy + 1.5, lightZ] as V3, cabin: wy };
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
  const ties = bitts(b, h, 1), g = b.finish();
  g.userData.ties = ties;
  openHull(g, h);
  load(g, 'chest', boxes);
  load(g, 'pileC', [{ at: [0, -0.12, -4.3], turn: [0, 0.1, 0], scale: [1.35, 0.9, 1.1] }], 0);
  load(g, 'coil', [{ at: [-0.8, 1.42, 6.6], turn: [0, 1, 0], scale: 0.95 }]);
  load(g, 'barrel', [{ at: [1.4, -0.12, 3.4], scale: 0.8 }, { at: [-1.5, -0.12, 3.6], turn: [0, 2, 0], scale: 0.8 }]);
  return g;
}
function sandal(tint: number, stripe: number, seed: number, long = 5.4, oars = 2, laden = false) {
  const slim = long > 7,
    h: Hull = { long, beam: slim ? 1.7 : 1.55, draft: 0.22, free: 0.42, bow: slim ? 0.65 : 0.34, stern: slim ? 0.5 : 0.16, tran: slim ? 0.05 : 0.42, rake: 0.35 },
    b = new Build('Sandal'),
    r = random(seed);
  plating(b, h, 0, 0.84, finish.timber, tint);
  plating(b, h, 0.84, 1, finish.timber, stripe);
  plating(b, h, 0.05, 1, finish.timber, 0x8f7d5d, false, 0.03);
  rail(b, h, 1, 0.028, finish.timber, 0x6b4e30, 0.01);
  const { half, sheer, at } = frame(h);
  for (const u of slim ? [0.2, 0.36, 0.52, 0.68, 0.82] : laden ? [.16, .32, .69] : [0.16, 0.42, 0.66])
    b.box(half(u) * 1.84, 0.039, 0.24, finish.timber, { at: [0, sheer(u) - 0.14, (u - 0.5) * long], tint: 0xa98e63 }, .005);
  b.box(0.77, 0.04, long * 0.6, finish.boards, { at: [0, -0.08, 0], tint: 0x8f7d5d, uvTurn: true });
  for (let i = 1; i < 12; ++i) {
    const u = i / 13;
    for (const s of [-1, 1]) {
      const rib: V3[] = [];
      for (let j = 0; j <= 6; j++) {
        const [x, y, z] = at(u, .11 + j * .143, .044);
        rib.push([s * x, y, z]);
      }
      b.add(sweep(rib, .024, 5, 8), finish.timber, { tint: 0x674932 });
    }
  }
  const ties = [.047, .923].map((u): V3 => {
    const z = long * (u - .5), y = sheer(u);
    b.box(half(u) * 2.04, .052, .15, finish.timber, { at: [0, y - .018, z], tint: 0x765437 });
    b.rod(.044, .24, finish.timber, { at: [0, y - .114, z], tint: 0x493122 }, 10);
    b.rod(.058, .026, finish.timber, { at: [0, y + .111, z], tint: 0x493122 }, 10);
    return [0, y + .068, z];
  });
  for (let i = 0; i < oars; ++i) {
    const s = i % 2 ? 1 : -1,
      z = -0.3 + Math.floor(i / 2) * 1.4;
    b.bar([s * 0.25, sheer(0.5) + 0.02, z - 1.5], [s * 0.38, sheer(0.5) + 0.05, z + 1.2], 0.022, finish.timber, { tint: 0xb79a6a }, 7);
    b.box(0.13, 0.014, 0.6, finish.timber, { at: [s * 0.4, sheer(0.5) + 0.055, z + 1.4], tint: 0xb79a6a });
    b.bar([s * half(0.5), sheer(0.5), z * 0.4], [s * half(0.5), sheer(0.5) + 0.12, z * 0.4], 0.014, finish.iron);
  }
  // Both oars are shipped inboard to make room for the cases.
  if (laden) for (const s of [-1, 1]) {
    const timber = s > 0 ? 0xb59a72 : 0x857359;
    const a = sheer(.32) - .099, d = sheer(.69) - .099;
    const y = (z: number) => a + (z + .18 * long) * (d - a) / (.37 * long);
    b.bar([s * .382, y(-1.36), -1.36], [s * .389, y(1.37), 1.37], .023, finish.timber, { tint: timber }, 9, .034);
    b.bar([s * .388, y(.84), .84], [s * .39, y(1.39), 1.39], .029, finish.paint, { tint: stripe }, 9, .038);
    b.box(.148, .027, .654, finish.timber, { at: [s * .39, y(1.462), 1.462], turn: [-(d - a) / 2, 0, -.1 * s], tint: timber }, .009);
  }
  const g = b.finish();
  g.userData.ties = ties;
  openHull(g, h);
  load(g, 'coil', [{ at: [0, -0.06, long * 0.265], turn: [0, r() * 6, 0], scale: 0.38 }], 2);
  if (laden) {
    load(g, 'chest', [{ at: [0, -.06, 0], turn: [0, 1.56, 0], scale: .94 }, { at: [.002, .375, -.055], turn: [0, 1.614, 0], scale: .94 }]);
    const rope = new Build('Skiff lashings');
    for (const z of [-.23, .155]) {
      hawser(rope, [[-.235, -.03, z], [-.254, .369, z], [-.242, .74, z - .02],
        [-.217, .804, z - .024], [-.112, .807, z - .012], [.125, .807, z + .01],
        [.217, .802, z + .022], [.242, .751, z + .023], [.252, .32, z], [.234, -.03, z]], .016);
    }
    const cord = rope.finish({ reflect: false, cast: false });
    g.userData.lashing = cord;
    g.add(cord);
  }
  else if (!slim) load(g, 'bucket', [{ at: [0.15, -0.06, -long * 0.245], turn: [0, r() * 6, 0], scale: 0.7 }]);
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
  const ties = bitts(b, h, 1), g = b.finish();
  g.userData.ties = ties;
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
  c.lamps.add(ismet.lamp, 1.6, { on: ismet.group, reach: 7, lantern: true });
  const barge = moor(lighter(), -10, 36.9, HP, 0.35);
  const first = moor(sandal(0x5b6a5c, 0xb9a878, 3), 29.5, 35.4, -HP + 0.08, 1.5);
  const second = moor(sandal(0x6d4a30, 0xc2b594, 4), 36, 36.2, -HP - 0.12, 1.5);
  const longboat = moor(sandal(0x33495a, 0xb8ac84, 5, 9.6, 4), 48, 35.6, HP, 1.1);
  const workboat = moor(sandal(0x7c6a4c, 0x44301f, 6), -66, 35.2, HP + 0.1, 1.5);
  const dinghy = moor(sandal(0x46513f, 0xa8986c, 7), -150, 36, HP - 0.2, 1.4);
  const skiff = moor(sandal(0x61392d, 0xcebd92, 81, 5.4, 0, true), stage.centre + 2.47, 36.83, .052, 1.39);
  const tender = moor(sandal(0x546556, 0x973b2e, 83), stage.centre - 2.57, 36.94, Math.PI - .074, 1.41);
  const guard = moor(pinnace(), 69, 35.6, HP, 0.6);
  moor(ferry(), -322, 62, HP, 0.15);
  c.lamps.add([0, 2.0, -3.8], 1.8, { on: guard, reach: 8, flicker: 0.03 });
  const ropes = new Build('Eyes and gangways');
  const ties: { boat: T.Object3D; local: T.Vector3; anchor: T.Vector3; sag: number; radius: number }[] = [];
  const tie = (boat: T.Object3D, bow: 0 | 1, x: number, sag = .19, pile?: number) => {
    const radius = Math.abs(boat.userData.ties[0][2]) > 5 ? 1 : .76;
    const z = pile ?? 32.25, y = pile ? .31 : .397;
    if (!pile && !ties.some(t => t.anchor.x === x)) for (let k = 0; k < 3; k++) ropes.add(ring(.148, .019, 22, 7), finish.rope, {
      at: [x, y - .044 * k, z], turn: [HP - .02, 0, .051],
    });
    ties.push({ boat, anchor: new T.Vector3(x, y, z + (pile ? 0 : .118)),
      local: new T.Vector3().fromArray(boat.userData.ties[bow]), sag, radius });
  };
  tie(ismet.group, 1, 4, .37);
  tie(ismet.group, 0, 18);
  tie(barge, 1, -10, .29);
  tie(barge, 0, -24, .26);
  tie(first, 0, 32, .069);
  tie(second, 0, 46, .18);
  tie(longboat, 0, 46, .108);
  tie(guard, 0, 60, .12);
  tie(guard, 1, 74, .091);
  tie(workboat, 1, -66, .108);
  tie(dinghy, 0, -150, .125);
  for (const [boat, side, bow] of [[skiff, 1, 1], [tender, -1, 0]] as const) {
    const x = stage.centre + side * stage.side;
    tie(boat, bow, x, .09, stage.end);
    tie(boat, bow ? 0 : 1, x, .14, 33.24);
  }
  // Affine transforms shear a single curved rope between the two end
  // points. All lines move with the hulls in one instanced draw.
  const unit = new Build('Mooring lines');
  unit.add(sweep([[0, 0, 0], [1, -.178, 0], [2, -.178, 0], [3, 0, 0]], .021, 8, 24), finish.rope);
  const warps = unit.instances(ties.map(() => new T.Matrix4()), { cast: false });
  const lines = warps.children[0] as T.InstancedMesh;
  const delta = new T.Vector3(), transform = new T.Matrix4();
  const tieLines = () => {
    ties.forEach(({ boat, local, anchor, sag, radius }, i) => {
      delta.copy(local).applyQuaternion(boat.quaternion).add(boat.position).sub(anchor);
      const { x, y, z } = delta, across = radius / Math.hypot(x, z);
      transform.set(x / 3, 0, -z * across, anchor.x, y / 3, sag / .2, 0, anchor.y,
        z / 3, 0, x * across, anchor.z, 0, 0, 0, 1);
      lines.setMatrixAt(i, transform);
    });
    lines.instanceMatrix.needsUpdate = true;
  };
  lines.boundingSphere = new T.Sphere(new T.Vector3(-39, 0, 35), 125);
  all.add(warps);
  // planks from the quay to the decks
  for (const x of [13.6, -8.5]) ropes.box(0.5, 0.05, 3.3, finish.boards, { at: [x, 0.02, 33.8], turn: [0.045, 0.03, 0], tint: 0xa8997c }, 0.01);
  all.add(ropes.finish());
  // The plank and the deck of İsmet can be walked on
  decks.push({ x0: 13.2, x1: 14.05, z0: 32.3, z1: 35.0, y: -0.12 }, { x0: 11.8, x1: 15.8, z0: 34.95, z1: 37.4, y: -0.06 }, { x0: 9.4, x1: 22, z0: 34.45, z1: 38.05, y: -0.72 });
  solid(16.6, 18.2, 35.4, 37.0, 1, -2);
  solid(18.7, 21.1, 35.1, 37.3, 1.4, -2);
  solid(11.3, 11.6, 36.05, 36.35, 6, -2);

  // Avniye with her loud engine, turning off the quay
  avniye.group.add(helmsman(c, avniye.cabin));
  // She casts into the lamp atlas and a local sun map as she moves.
  // Keep the map of stationary shadows free of her starting silhouette.
  avniye.group.traverse(o => { o.castShadow = false; });
  all.add(avniye.group);
  c.lamps.add(avniye.lamp, 1.2, { on: avniye.group, reach: 6, lantern: true });
  const smoke = new Smoke(170, { life: 9, size: .129, grow: 1.87, rise: 1.02, dark: .8, thick: .387 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  all.add(smoke.mesh);
  const pipe = new T.Vector3(), previous = new T.Object3D();
  // Allow the 15 m launch room to turn and the tracking camera room to
  // pass on her shoreward side. Distance along the course is in metres.
  const course = new T.CatmullRomCurve3([
    [31, 127], [-26, 125], [-85, 130], [-109, 127], [-125, 115], [-130, 97], [-125, 80], [-111, 69],
    [-84, 65], [-35, 67], [21, 64], [70, 65], [92, 70], [105, 84], [107, 101], [99, 117], [79, 125],
  ].map(([x, z]) => new T.Vector3(x, 0, z)), true);
  course.arcLengthDivisions = 2048;
  const length = course.getLength(), sample = new T.Vector3();
  const along = (distance: number) => course.getPointAt(T.MathUtils.euclideanModulo(distance, length) / length, sample);
  const speed = 3.1;
  // Use the shot clock for the hull, her exhaust strokes and the wake. Each
  // take then has the same blocking at every display and shutter sample rate.
  function place(g: T.Object3D, time: number) {
    const distance = time * speed;
    const { x, z } = along(distance);
    const { x: ax, z: az } = along(distance - 4.5);
    const { x: bx, z: bz } = along(distance + 4.5);
    g.position.set(x, waterLevel + Math.sin(time * 1.1) * 0.04, z);
    g.rotation.set(-0.022 + Math.sin(time * 1.3) * 0.008, Math.atan2(bx - ax, bz - az), Math.sin(time * 0.9) * 0.02, 'YXZ');
    g.updateMatrixWorld();
  }
  const exhaust = (time: number) => {
    place(previous, time);
    return pipe.copy(avniye.pipe).applyMatrix4(previous.matrixWorld);
  };
  c.ticks.push((time) => {
    for (const { g, x, z, turn: t, k, s } of afloat) {
      g.position.set(x, waterLevel + Math.sin(time * 0.9 + s) * 0.03 * k + Math.sin(time * 1.43 + s * 2) * 0.018 * k, z + Math.sin(time * 0.31 + s) * 0.05 * k);
      g.rotation.set(Math.sin(time * 0.77 + s) * 0.006 * k, t + Math.sin(time * 0.23 + s) * 0.01 * k, Math.sin(time * 1.05 + s) * 0.018 * k, 'YXZ');
    }
    tieLines();
    const g = avniye.group;
    place(g, time);
    // Sample the launch's own course at 12 m intervals, including at the
    // start of a shot. The wake follows the turn even after a camera cut.
    for (let i = 0; i < c.trail.length; ++i) {
      const p = along(time * speed - 12 * i);
      c.trail[i].set(p.x, p.z);
    }
    c.launch.copy(g.matrixWorld);
    c.boats[0].set(g.position.x, g.position.z, g.rotation.y, 0.85);
    c.boats[1].set(ismet.group.position.x, ismet.group.position.z, ismet.group.rotation.y, 0);
    c.boats[2].set(skiff.position.x, skiff.position.z, skiff.rotation.y, skiff.position.y);
    c.boats[3].set(tender.position.x, tender.position.z, tender.rotation.y, tender.position.y);
    c.loud.copy(avniye.pipe).applyMatrix4(g.matrixWorld);
    c.bow = g.rotation.y;
    smoke.trail(time, 6.2 * 3, exhaust);
  });
  const loads: [T.Object3D, T.Object3D][] = [];
  all.traverse(o => {
    if (o.userData.cargoProxy) loads.push([o, o.userData.cargoProxy]);
  });
  const centre = new T.Vector3();
  c.views.push(eye => {
    const far = eye && (24 * Math.max(1, eye.projectionMatrix.elements[0] * .53)) ** 2;
    skiff.userData.lashing.visible = !eye || skiff.position.distanceToSquared(eye.position) < far!;
    for (const [full, simple] of loads) {
      const detailed = !eye || centre.setFromMatrixPosition(full.matrixWorld).distanceToSquared(eye.position) < far!;
      simple.visible = !detailed;
      // Shadow cameras keep the original load even during a distant shot.
      for (const p of full.children) detailed ? p.layers.enable(0) : p.layers.disable(0);
    }
  });
  return all;
}
