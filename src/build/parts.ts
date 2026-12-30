// Pieces that many buildings share: walls with openings, mouldings, lanterns, lettering.
import * as T from 'three';
import { Build, extrude, sweep, type Put, type V3 } from '../render/kit.ts';
import { finish, patch, type Finish } from '../render/materials.ts';
import type { Lamps, Lamp } from '../render/lamps.ts';

export interface Opening {
  x: number;
  // Foot, start of the arch, and height of the arch above it
  y: number;
  top: number;
  w: number;
  rise?: number;
}
export function openingPath({ x, y, top, w, rise = w / 2 }: Opening, grow = 0, seg = 14): [number, number][] {
  const h = w / 2 + grow,
    out: [number, number][] = [[x - h, y - grow], [x + h, y - grow]];
  if (rise <= 0) out.push([x + h, top + grow], [x - h, top + grow]);
  else for (let i = 0; i <= seg; ++i) out.push([x + Math.cos((i / seg) * Math.PI) * h, top + Math.sin((i / seg) * Math.PI) * (rise + grow)]);
  return out;
}
// A wall in the plane of x and y; its face lies at z and its body goes back by "thick"
export function wall(b: Build, x0: number, x1: number, y0: number, y1: number, z: number, thick: number, f: Finish, holes: Opening[] = [], put: Put = {}) {
  const outline: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  b.add(extrude(outline, thick, holes.map((h) => openingPath(h))), f, { ...put, at: [put.at?.[0] ?? 0, put.at?.[1] ?? 0, z - thick] });
}
// A gable wall: rectangle with a point on it
export function gable(b: Build, x0: number, x1: number, y0: number, y1: number, peak: number, z: number, thick: number, f: Finish, holes: Opening[] = []) {
  b.add(extrude([[x0, y0], [x1, y0], [x1, y1], [(x0 + x1) / 2, peak], [x0, y1]], thick, holes.map((h) => openingPath(h))), f, { at: [0, 0, z - thick] });
}
// Profile given as [out, up]; it runs along x
export function moulding(b: Build, profile: [number, number][], x0: number, x1: number, y: number, z: number, f: Finish, tint?: number) {
  const g = extrude(profile.map(([o, u]) => [-o, u]), x1 - x0).rotateY(Math.PI / 2);
  b.add(g, f, { at: [x0, y, z], tint });
}
export const cornice = (h: number, out: number): [number, number][] => [
  [0, 0], [out * 0.22, 0], [out * 0.22, h * 0.16], [out * 0.36, h * 0.26], [out * 0.42, h * 0.42], [out * 0.62, h * 0.5], [out * 0.78, h * 0.56], [out * 0.8, h * 0.74], [out * 0.96, h * 0.82], [out, h * 0.9], [out, h], [-0.05, h],
];
// The stone band around the head of an arch
export function archivolt(b: Build, o: Opening, t: number, depth: number, z: number, f: Finish, foot = 0, seg = 20) {
  const r = o.w / 2,
    rise = o.rise ?? r;
  for (const [a, w, d] of [[0, t * 0.62, depth * 0.7], [t * 0.62, t * 0.38, depth]] as const) {
    const outer: [number, number][] = [],
      inner: [number, number][] = [];
    for (let i = 0; i <= seg; ++i) {
      const p = (i / seg) * Math.PI;
      outer.push([o.x + Math.cos(p) * (r + a + w), o.top + Math.sin(p) * (rise + a + w)]);
      inner.push([o.x + Math.cos(p) * (r + a), o.top + Math.sin(p) * (rise + a)]);
    }
    b.add(extrude([...outer, ...inner.reverse()], d), f, { at: [0, 0, z] });
    if (foot) for (const s of [-1, 1]) b.box(w, foot, d, f, { at: [o.x + s * (r + a + w / 2), o.top - foot / 2, z + d / 2] });
  }
}
// Timber window with a cross and a fan of bars in the arch, as they are at Feshane; panes may be missing
export function sash(b: Build, o: Opening, z: number, f: Finish, tint: number, opt: { rows?: number; missing?: number; bars?: boolean } = {}) {
  const { x, y, top, w, rise = w / 2 } = o,
    t = 0.075,
    d = 0.09,
    rows = opt.rows ?? 2,
    r = w / 2;
  const put = (px: number, py: number): Put => ({ at: [px, py, z], tint });
  b.box(t, top - y, d, f, put(x - r + t / 2, (y + top) / 2));
  b.box(t, top - y, d, f, put(x + r - t / 2, (y + top) / 2));
  b.box(t * 1.1, top - y, d, f, put(x, (y + top) / 2));
  b.box(w, t, d, f, put(x, y + t / 2));
  b.box(w, t * 1.3, d * 1.2, f, put(x, top));
  for (let i = 1; i < rows; ++i) b.box(w, t * 0.6, d * 0.7, f, put(x, y + ((top - y) * i) / rows));
  if (rise > 0) {
    const out: [number, number][] = [],
      inn: [number, number][] = [];
    for (let i = 0; i <= 16; ++i) {
      const p = (i / 16) * Math.PI;
      out.push([Math.cos(p) * r, Math.sin(p) * rise]);
      inn.push([Math.cos(p) * (r - t), Math.sin(p) * (rise - t)]);
    }
    b.add(extrude([...out, ...inn.reverse()], d), f, { at: [x, top, z - d / 2], tint });
    for (const a of [0.25, 0.5, 0.75]) b.bar([x, top, z], [x + Math.cos(a * Math.PI) * (r - 0.02), top + Math.sin(a * Math.PI) * (rise - 0.02), z], 0.02, f, { tint }, 4, 0.03);
  }
  b.add(new T.ShapeGeometry(new T.Shape(openingPath(o).map(([a, c]) => new T.Vector2(a, c)))), finish.glass, { at: [0, 0, z] });
  if (opt.bars) {
    for (let i = 1; i < 7; ++i) {
      const px = x - r + (w * i) / 7,
        k = Math.sqrt(Math.max(0, 1 - ((px - x) / r) ** 2));
      b.bar([px, y, z + 0.18], [px, top + rise * k, z + 0.18], 0.013, finish.iron, {}, 5);
    }
    for (let i = 1; i < 4; ++i) b.box(w, 0.035, 0.012, finish.iron, { at: [x, y + ((top - y) * i) / 3.4, z + 0.18] });
  }
}
export function planks(b: Build, x: number, y: number, w: number, h: number, z: number, f: Finish, r: () => number, tint = 0x8d8272, gap = 0.012, deep = 0.028) {
  const n = Math.max(1, Math.round(w / 0.19)),
    s = w / n;
  for (let i = 0; i < n; ++i) b.box(s - gap, h - r() * 0.03, deep, f, { at: [x - w / 2 + s * (i + 0.5), y + h / 2 + (r() - 0.5) * 0.02, z + (r() - 0.5) * 0.008], tint: new T.Color(tint).multiplyScalar(0.75 + r() * 0.45) });
}
// Hurricane lantern; the origin is the top of its handle
export function lantern(b: Build, at: V3, turn = 0, inside = false) {
  const iron = inside ? finish.paintIn : finish.paint;
  b.within({ at, turn: [0, turn, 0] }, () => {
    const t = 0x3b4038;
    b.add(sweep([[-0.075, -0.13, 0], [-0.07, -0.04, 0], [0, 0, 0], [0.07, -0.04, 0], [0.075, -0.13, 0]], 0.0035, 5), iron, { tint: t });
    b.lathe([[0, 0], [0.085, 0], [0.09, 0.012], [0.09, 0.05], [0.07, 0.066], [0.045, 0.07], [0.045, 0.088]], iron, { at: [0, -0.37, 0], tint: t }, 14);
    b.lathe([[0.046, 0], [0.05, 0.02], [0.034, 0.05], [0.052, 0.062], [0.03, 0.08], [0, 0.085]], iron, { at: [0, -0.165, 0], tint: t }, 14);
    b.lathe([[0.04, 0], [0.056, 0.04], [0.054, 0.08], [0.036, 0.122]], finish.glass, { at: [0, -0.286, 0] }, 14);
    b.lathe([[0, 0], [0.013, 0.012], [0.010, 0.035], [0, 0.058]], finish.lamp, { at: [0, -0.272, 0] }, 8);
    for (const s of [-1, 1]) b.add(sweep([[s * 0.085, -0.32, 0], [s * 0.098, -0.24, 0], [s * 0.088, -0.15, 0], [s * 0.04, -0.125, 0]], 0.007, 6), iron, { tint: t });
  });
}
// Lanterns that hang still are scanned ones; they are set in place together at the end
export const hung: { at: V3; turn: number; inside: boolean }[] = [];
// Retain the corners in local metres after Build combines all the wicks.
// The volume shader reads this attribute to intersect a ray with each lamp.
const flameBox = new T.BoxGeometry(.036, .054, .034);
flameBox.setAttribute('color', flameBox.getAttribute('position'));
export function wick(b: Build, at: V3) {
  b.add(flameBox, finish.wick, { at: [at[0], at[1] - .249, at[2]] });
}
export function hang(b: Build, lamps: Lamps, at: V3, power: number, o: Parameters<Lamps['add']>[2] & { turn?: number } = {}, inside = false): Lamp {
  hung.push({ at, turn: o.turn ?? at[0] * 3, inside });
  wick(b, at);
  return lamps.add([at[0], at[1] - 0.25, at[2]], power, { room: inside ? 1 : 0, lantern: true, ...o });
}
// A flat board with lettering or painting on it
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, o: { px?: number; rough?: number; metal?: number; room?: number; alpha?: boolean } = {}) {
  const k = (o.px ?? 512) / Math.max(w, h),
    c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  draw(c.getContext('2d')!, c.width, c.height);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new T.MeshStandardMaterial({ map, roughness: o.rough ?? 0.75, metalness: o.metal ?? 0, transparent: !!o.alpha, alphaTest: o.alpha ? 0.35 : 0 });
  patch(m, { wet: o.room ? 0 : 0.7, streaks: o.alpha ? 0 : 0.5, key: 'painted' });
  const mesh = new T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>(new T.PlaneGeometry(w, h), m);
  mesh.receiveShadow = true;
  mesh.layers.enable(1);
  return mesh;
}
// One plane of a roof, given counter-clockwise from the eaves. Tiles run up the slope.
export function slope(b: Build, p: V3[], f: Finish, tint?: number, scale = 1) {
  const v = p.map((q) => new T.Vector3(...q)),
    u = v[1].clone().sub(v[0]).normalize(),
    n = new T.Vector3().crossVectors(u, v[2].clone().sub(v[0])).normalize(),
    w = new T.Vector3().crossVectors(n, u),
    pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [];
  for (let i = 1; i + 1 < v.length; ++i)
    for (const q of [v[0], v[i], v[i + 1]]) {
      pos.push(q.x, q.y, q.z);
      nor.push(n.x, n.y, n.z);
      const d = q.clone().sub(v[0]);
      uv.push(d.dot(u), d.dot(w));
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  b.add(g, f, { uv: 'keep', tint, uvScale: scale });
}
// Hipped roof over a rectangle; hip = 0 makes gables. The ridge follows the longer side unless told otherwise
export function roofOver(b: Build, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, f: Finish, o: { along?: 'x' | 'z'; hip?: number; tint?: number; under?: Finish; gable?: { f: Finish; inset: number; tint?: number } } = {}) {
  const along = o.along ?? (x1 - x0 > z1 - z0 ? 'x' : 'z'),
    half = (along === 'x' ? z1 - z0 : x1 - x0) / 2,
    hip = (o.hip ?? 1) * half,
    t = y + rise;
  let a: V3, c: V3;
  if (along === 'x') {
    const z = (z0 + z1) / 2;
    [a, c] = [[x0 + hip, t, z], [x1 - hip, t, z]];
    slope(b, [[x0, y, z1], [x1, y, z1], c, a], f, o.tint);
    slope(b, [[x1, y, z0], [x0, y, z0], a, c], f, o.tint);
    if (hip) {
      slope(b, [[x1, y, z1], [x1, y, z0], c], f, o.tint);
      slope(b, [[x0, y, z0], [x0, y, z1], a], f, o.tint);
    }
  } else {
    const x = (x0 + x1) / 2;
    [a, c] = [[x, t, z1 - hip], [x, t, z0 + hip]];
    slope(b, [[x1, y, z1], [x1, y, z0], c, a], f, o.tint);
    slope(b, [[x0, y, z0], [x0, y, z1], a, c], f, o.tint);
    if (hip) {
      slope(b, [[x0, y, z1], [x1, y, z1], a], f, o.tint);
      slope(b, [[x1, y, z0], [x0, y, z0], c], f, o.tint);
    }
  }
  b.bar(a, c, 0.11, f, { tint: o.tint }, 8);
  const corner: [V3, V3][] = hip ? (along === 'x' ? [[[x0, y, z1], a], [[x0, y, z0], a], [[x1, y, z1], c], [[x1, y, z0], c]] : [[[x0, y, z1], a], [[x1, y, z1], a], [[x0, y, z0], c], [[x1, y, z0], c]]) : [];
  for (const [p, q] of corner) b.bar(p, q, 0.09, f, { tint: o.tint }, 6);
  if (o.gable && along === 'x') {
    const { f: g, inset: i, tint } = o.gable,
      z = (z0 + z1) / 2,
      k = t - 0.06;
    slope(b, [[x1 - i, y, z1 - 0.05], [x1 - i, y, z0 + 0.05], [x1 - i, k, z]], g, tint);
    slope(b, [[x0 + i, y, z0 + 0.05], [x0 + i, y, z1 - 0.05], [x0 + i, k, z]], g, tint);
  }
  // soffit
  b.box(x1 - x0, 0.12, z1 - z0, o.under ?? finish.timber, { at: [(x0 + x1) / 2, y - 0.042, (z0 + z1) / 2], tint: 0x6b5d4c });
}
export function chimney(b: Build, x: number, z: number, w: number, h: number, round = false) {
  const base = round ? h * 0.22 : 0;
  if (round) {
    b.box(w * 1.25, base, w * 1.25, finish.limewash, { at: [x, base / 2, z] });
    b.box(w * 1.5, 0.4, w * 1.5, finish.stone, { at: [x, base, z] }, 0.05);
    const shaft = new T.CylinderGeometry(w * 0.36, w * 0.52, h - base, 24, 1, true),
      uv = shaft.attributes.uv as T.BufferAttribute;
    for (let i = 0; i < uv.count; ++i) uv.setXY(i, uv.getX(i) * w * 2.8, uv.getY(i) * (h - base));
    b.add(shaft, finish.brick, { at: [x, base + (h - base) / 2, z], uv: 'keep' });
    b.lathe([[w * 0.36, 0], [w * 0.44, 0.3], [w * 0.44, 0.7], [w * 0.4, 1], [w * 0.3, 1]], finish.brick, { at: [x, h - 0.8, z] }, 24);
  } else {
    const g = new T.CylinderGeometry(w * 0.52, w * 0.72, h, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
    g.computeVertexNormals();
    b.add(g, finish.ashlar, { at: [x, h / 2, z] });
    b.box(w * 0.86, 0.45, w * 0.86, finish.stone, { at: [x, h - 0.7, z] }, 0.04);
    b.box(w * 0.94, 0.3, w * 0.94, finish.stone, { at: [x, h - 0.1, z] }, 0.04);
  }
}

// Three continuous hemp strands. Carry the frame along the line, so the
// twist follows the bend of a coil or the turn over a gunwale.
export function hawser(b: Build, points: V3[], radius: number) {
  const centre = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  centre.arcLengthDivisions = Math.max(640, points.length * 22);
  const length = centre.getLength(), steps = Math.ceil(length / (.77 * radius));
  const strands: T.Vector3[][] = [[], [], []];
  const normal = new T.Vector3(0, 1, 0), cross = new T.Vector3();
  if (Math.abs(centre.getTangentAt(0).y) > .9) normal.set(1, 0, 0);
  for (let k = 0; k <= steps; ++k) {
    const u = k / steps, tangent = centre.getTangentAt(u), p = centre.getPointAt(u);
    normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    cross.crossVectors(tangent, normal);
    strands.forEach((s, j) => {
      const t = 2 * Math.PI * (u * length / (radius * 10) + j / 3);
      s.push(p.clone().addScaledVector(normal, radius * .492 * Math.cos(t)).addScaledVector(cross, radius * .492 * Math.sin(t)));
    });
  }
  strands.forEach((s, i) => {
    const strand = new T.CatmullRomCurve3(s);
    strand.arcLengthDivisions = steps * 2;
    b.add(new T.TubeGeometry(strand, steps, radius * .55, 6), finish.rope, {
      tint: [0xe3c7a2, 0xccbba5, 0xffe6c1][i], uvScale: 1.93,
    });
  });
}

// A fallen plane leaf. Slightly cupped with five pointed lobes, reusable
// in the trees and on the stones.
export function planeLeaf() {
  const outline = [[0, -6], [-3, -5], [-8, -6], [-5, -2], [-10, 4], [-4, 3],
    [0, 11], [3, 3], [9, 5], [6, -1.5], [8, -5.5], [3, -5]];
  const p = [0, .0028, 0], idx: number[] = [];
  outline.forEach(([x, z], i) => {
    p.push(x * .01, .001 * Math.abs(x) + .0021 * Math.sin(z + x) + (z > 7 ? .014 : 0), z * .01);
    idx.push(0, i + 1, (i + 1) % outline.length + 1);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const leafSkin: Finish = { ...finish.canvas, bump: .62, both: true, wet: .69 };
