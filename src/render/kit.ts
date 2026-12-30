// Geometry kit. Everything in the scene is assembled from code: parts are placed into a Build,
// and a Build merges them into one mesh per material, so a detailed object costs few draw calls.
import * as T from 'three';
import { material, type Finish } from './materials.ts';
import { casts } from './lamps.ts';
import { measured } from './probes.ts';

export type V3 = [number, number, number];
export interface Put {
  at?: V3;
  turn?: V3;
  scale?: V3 | number;
  tint?: number | T.Color;
  // Keep the part's own uv instead of projecting metres on its faces
  uv?: 'box' | 'keep';
  uvScale?: number;
  uvTurn?: boolean;
}
const m4 = new T.Matrix4(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  p = new T.Vector3(),
  s = new T.Vector3(),
  nrm = new T.Matrix3(),
  v = new T.Vector3(),
  n = new T.Vector3(),
  c = new T.Color();

export function matrix(put: Put = {}, out = new T.Matrix4()) {
  const { at = [0, 0, 0], turn = [0, 0, 0], scale = 1 } = put;
  e.set(turn[0], turn[1], turn[2], 'YXZ');
  s.set(...(typeof scale === 'number' ? ([scale, scale, scale] as V3) : scale));
  return out.compose(p.set(...at), q.setFromEuler(e), s);
}

class Store {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
}

export class Build {
  private stores = new Map<Finish, Store>();
  private stack: T.Matrix4[] = [new T.Matrix4()];
  name: string;
  constructor(name = '') {
    this.name = name;
  }
  get top() {
    return this.stack[this.stack.length - 1];
  }
  // Place several parts in the frame of a larger one
  within(put: Put, fill: () => void) {
    this.stack.push(this.top.clone().multiply(matrix(put)));
    fill();
    this.stack.pop();
    return this;
  }
  add(geo: T.BufferGeometry, finish: Finish, put: Put = {}) {
    let st = this.stores.get(finish);
    if (!st) this.stores.set(finish, (st = new Store()));
    const world = m4.copy(this.top).multiply(matrix(put, new T.Matrix4())),
      sc = put.scale ?? 1,
      sx = typeof sc === 'number' ? sc : sc[0],
      sy = typeof sc === 'number' ? sc : sc[1],
      sz = typeof sc === 'number' ? sc : sc[2],
      us = put.uvScale ?? 1,
      keep = put.uv === 'keep',
      { position, normal, uv, color } = geo.attributes as Record<string, T.BufferAttribute>,
      idx = geo.index,
      count = idx ? idx.count : position.count,
      flip = world.determinant() < 0;
    nrm.getNormalMatrix(world);
    c.set(put.tint ?? 0xffffff);
    // Parts begin at another place in the texture, so neighbours don't look alike
    const seed = (Math.abs(Math.sin((put.at?.[0] ?? 0) * 12.99 + (put.at?.[1] ?? 0) * 78.23 + (put.at?.[2] ?? 0) * 37.72 + st.pos.length) * 43758.5453) % 1) * (finish.free ? 7 : 0);
    for (let i = 0; i < count; i += 3) {
      for (let k = 0; k < 3; ++k) {
        const j = i + (flip ? 2 - k : k),
          a = idx ? idx.getX(j) : j;
        v.fromBufferAttribute(position, a);
        n.fromBufferAttribute(normal, a);
        const lx = v.x * sx,
          ly = v.y * sy,
          lz = v.z * sz;
        if (keep && uv) st.uv.push(uv.getX(a) * us, uv.getY(a) * us);
        else {
          // the face normal picks the plane
          const a0 = idx ? idx.getX(i) : i,
            nx = Math.abs(normal.getX(a0)),
            ny = Math.abs(normal.getY(a0)),
            nz = Math.abs(normal.getZ(a0));
          let U: number, V: number;
          if (ny > nx && ny > nz) [U, V] = [lx, lz];
          else if (nx > nz) [U, V] = [lz, ly];
          else [U, V] = [lx, ly];
          if (put.uvTurn) [U, V] = [V, U];
          st.uv.push(U * us + seed, V * us + seed * 0.37);
        }
        v.applyMatrix4(world);
        n.applyMatrix3(nrm).normalize();
        st.pos.push(v.x, v.y, v.z);
        st.nor.push(n.x, n.y, n.z);
        if (color) st.col.push(c.r * color.getX(a), c.g * color.getY(a), c.b * color.getZ(a));
        else st.col.push(c.r, c.g, c.b);
      }
    }
    return this;
  }
  box(w: number, h: number, d: number, finish: Finish, put: Put = {}, bevel = 0) {
    return this.add(bevel ? bevelled(w, h, d, bevel) : boxOf(w, h, d), finish, put);
  }
  // Upright cylinder, standing on its foot
  rod(r: number, h: number, finish: Finish, put: Put = {}, seg = 12, top = r) {
    return this.add(cylinder(r, top, h, seg), finish, put);
  }
  // A bar between two points
  bar(a: V3, b: V3, r: number, finish: Finish, put: Put = {}, seg = 8, square = 0) {
    const A = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(A),
      len = d.length(),
      m = new T.Matrix4().compose(A, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1));
    this.stack.push(this.top.clone().multiply(m));
    if (square) this.add(boxOf(r * 2, len, square * 2), finish, { ...put, at: [0, len / 2, 0] });
    else this.add(cylinder(r, r, len, seg), finish, put);
    this.stack.pop();
    return this;
  }
  lathe(points: [number, number][], finish: Finish, put: Put = {}, seg = 20) {
    return this.add(latheOf(points, seg), finish, put);
  }
  geometries() {
    const out: [Finish, T.BufferGeometry][] = [];
    for (const [f, st] of this.stores) {
      const g = weld(st);
      g.computeBoundingSphere();
      out.push([f, g]);
    }
    return out;
  }
  finish(opt: { cast?: boolean; receive?: boolean; reflect?: boolean } = {}) {
    const g = new T.Group();
    g.name = this.name;
    for (const [f, geo] of this.geometries()) {
      const mesh = new T.Mesh(geo, material(f));
      dress(mesh, f, opt);
      g.add(mesh);
    }
    return g;
  }
  instances(places: T.Matrix4[], opt: { cast?: boolean; receive?: boolean; reflect?: boolean; tints?: T.Color[] } = {}) {
    const g = new T.Group();
    g.name = this.name;
    if (!places.length) return g;
    for (const [f, geo] of this.geometries()) {
      const mesh = new T.InstancedMesh(geo, material(f), places.length);
      places.forEach((m, i) => mesh.setMatrixAt(i, m));
      if (opt.tints) opt.tints.forEach((t, i) => mesh.setColorAt(i, t));
      mesh.computeBoundingSphere();
      dress(mesh, f, opt);
      g.add(mesh);
    }
    return g;
  }
}
// Triangles that share a corner share its vertex, which saves the graphics card more than half its work
function weld(st: { pos: number[]; nor: number[]; uv: number[]; col: number[] }) {
  const n = st.pos.length / 3,
    w = 11,
    all = new Float32Array(n * w),
    bits = new Uint32Array(all.buffer);
  for (let i = 0; i < n; ++i) {
    const o = i * w;
    // + 0 turns minus zero into zero
    for (let k = 0; k < 3; ++k) {
      all[o + k] = st.pos[i * 3 + k] + 0;
      all[o + 3 + k] = Math.round(st.nor[i * 3 + k] * 4096) / 4096 + 0;
      all[o + 8 + k] = st.col[i * 3 + k] + 0;
    }
    all[o + 6] = st.uv[i * 2] + 0;
    all[o + 7] = st.uv[i * 2 + 1] + 0;
  }
  let size = 1024;
  while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1),
    index = new Uint32Array(n);
  let used = 0;
  for (let i = 0; i < n; ++i) {
    const o = i * w;
    let h = 2166136261;
    for (let k = 0; k < w; ++k) h = Math.imul(h ^ bits[o + k], 16777619) ^ (h >>> 15);
    let at = (h ^ (h >>> 13)) & (size - 1);
    for (;;) {
      const j = table[at];
      if (j < 0) {
        table[at] = used;
        bits.copyWithin(used * w, o, o + w);
        index[i] = used++;
        break;
      }
      let k = 0;
      while (k < w && bits[j * w + k] === bits[o + k]) ++k;
      if (k === w) {
        index[i] = j;
        break;
      }
      at = (at + 1) & (size - 1);
    }
  }
  const g = new T.BufferGeometry(),
    both = new T.InterleavedBuffer(all.slice(0, used * w), w);
  g.setAttribute('position', new T.InterleavedBufferAttribute(both, 3, 0));
  g.setAttribute('normal', new T.InterleavedBufferAttribute(both, 3, 3));
  g.setAttribute('uv', new T.InterleavedBufferAttribute(both, 2, 6));
  g.setAttribute('color', new T.InterleavedBufferAttribute(both, 3, 8));
  g.setIndex(new T.BufferAttribute(used < 65536 ? new Uint16Array(index) : index, 1));
  return g;
}
// Layer 1 also appears in the mirror of the water
function dress(mesh: T.Mesh, f: Finish, opt: { cast?: boolean; receive?: boolean; reflect?: boolean }) {
  mesh.castShadow = (opt.cast ?? true) && !f.glass && f.glow === undefined;
  mesh.receiveShadow = opt.receive ?? true;
  if (opt.reflect ?? true) mesh.layers.enable(1);
  // what throws the shadows of lamps, and what light bounces from
  if (mesh.castShadow) mesh.layers.enable(casts);
  if (!f.glass && f.glow === undefined) mesh.layers.enable(measured);
  mesh.matrixAutoUpdate = false;
  if (f.glass) mesh.renderOrder = 5;
  if (f.glow && mesh.material instanceof T.ShaderMaterial && mesh.material.transparent) mesh.renderOrder = -1;
}

const cache = new Map<string, T.BufferGeometry>();
function kept(key: string, make: () => T.BufferGeometry) {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
}
export const boxOf = (w: number, h: number, d: number) => kept(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
export const cylinder = (r0: number, r1: number, h: number, seg = 12) => kept(`c${r0},${r1},${h},${seg}`, () => new T.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0));
export const latheOf = (pts: [number, number][], seg = 20) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
export const ball = (r: number, a = 12, b = 8) => kept(`s${r},${a},${b}`, () => new T.SphereGeometry(r, a, b));
export const ring = (r: number, t: number, a = 24, b = 8, arc = Math.PI * 2) => kept(`t${r},${t},${a},${b},${arc}`, () => new T.TorusGeometry(r, t, b, a, arc));

// A box whose edges catch the light
export function bevelled(w: number, h: number, d: number, b: number) {
  return kept(`v${w},${h},${d},${b}`, () => {
    const g = new T.BufferGeometry(),
      pos: number[] = [],
      x = w / 2,
      y = h / 2,
      z = d / 2,
      quad = (a: V3, b1: V3, c1: V3, d1: V3) => pos.push(...a, ...b1, ...c1, ...a, ...c1, ...d1);
    const X = x - b,
      Y = y - b,
      Z = z - b;
    // faces
    quad([-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]);
    quad([X, -Y, -z], [-X, -Y, -z], [-X, Y, -z], [X, Y, -z]);
    quad([x, -Y, Z], [x, -Y, -Z], [x, Y, -Z], [x, Y, Z]);
    quad([-x, -Y, -Z], [-x, -Y, Z], [-x, Y, Z], [-x, Y, -Z]);
    quad([-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]);
    quad([-X, -y, -Z], [X, -y, -Z], [X, -y, Z], [-X, -y, Z]);
    // edges
    quad([X, -Y, z], [x, -Y, Z], [x, Y, Z], [X, Y, z]);
    quad([-x, -Y, Z], [-X, -Y, z], [-X, Y, z], [-x, Y, Z]);
    quad([x, -Y, -Z], [X, -Y, -z], [X, Y, -z], [x, Y, -Z]);
    quad([-X, -Y, -z], [-x, -Y, -Z], [-x, Y, -Z], [-X, Y, -z]);
    quad([-X, Y, z], [X, Y, z], [X, y, Z], [-X, y, Z]);
    quad([X, Y, -z], [-X, Y, -z], [-X, y, -Z], [X, y, -Z]);
    quad([x, Y, Z], [x, Y, -Z], [X, y, -Z], [X, y, Z]);
    quad([-x, Y, -Z], [-x, Y, Z], [-X, y, Z], [-X, y, -Z]);
    quad([-X, -y, Z], [X, -y, Z], [X, -Y, z], [-X, -Y, z]);
    quad([X, -y, -Z], [-X, -y, -Z], [-X, -Y, -z], [X, -Y, -z]);
    quad([X, -y, Z], [X, -y, -Z], [x, -Y, -Z], [x, -Y, Z]);
    quad([-X, -y, -Z], [-X, -y, Z], [-x, -Y, Z], [-x, -Y, -Z]);
    // corners
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const t: V3[] = [
            [sx * x, sy * Y, sz * Z],
            [sx * X, sy * y, sz * Z],
            [sx * X, sy * Y, sz * z],
          ];
          if (sx * sy * sz < 0) t.reverse();
          pos.push(...t[0], ...t[1], ...t[2]);
        }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  });
}
export function extrude(points: [number, number][], depth: number, holes: [number, number][][] = [], curve = 8) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  shape.holes = holes.map((h) => new T.Path(h.map(([x, y]) => new T.Vector2(x, y))));
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: curve });
}
export function sweep(points: V3[], r: number, seg = 6, steps = points.length * 4, closed = false) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((q1) => new T.Vector3(...q1)), closed), steps, r, seg, closed);
}
// Surface through a grid of points; the front is where the rows turn counter-clockwise
export function skin(rows: V3[][], closed = false, both = false) {
  const pos: number[] = [],
    uv: number[] = [];
  for (let i = 0; i + 1 < rows.length; ++i)
    for (let j = 0; j + 1 < rows[i].length + (closed ? 1 : 0); ++j) {
      const k = (j + 1) % rows[i].length,
        a = rows[i][j],
        b = rows[i][k],
        c1 = rows[i + 1][k],
        d = rows[i + 1][j];
      pos.push(...a, ...b, ...c1, ...a, ...c1, ...d);
      for (let t = 0; t < 6; ++t) uv.push(0, 0);
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g = smooth(g);
  if (!both) return g;
  // The back is the same surface, turned over
  const n = pos.length / 3,
    nor = g.attributes.normal.array as Float32Array,
    p2 = new Float32Array(n * 6),
    n2 = new Float32Array(n * 6);
  p2.set(pos);
  n2.set(nor);
  for (let i = 0; i < n; ++i)
    for (let k = 0; k < 3; ++k) {
      p2[(n + i) * 3 + k] = pos[(n - 1 - i) * 3 + k];
      n2[(n + i) * 3 + k] = -nor[(n - 1 - i) * 3 + k];
    }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(p2, 3));
  out.setAttribute('normal', new T.BufferAttribute(n2, 3));
  return out;
}
// Normals shared by corners in the same place, unless the faces meet at a sharp angle
export function smooth(g: T.BufferGeometry, crease = 0.6) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  const { position, normal } = g.attributes,
    at = new Map<string, number[]>(),
    out = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; ++i) {
    const key = `${Math.round(position.getX(i) * 500)},${Math.round(position.getY(i) * 500)},${Math.round(position.getZ(i) * 500)}`;
    (at.get(key) ?? at.set(key, []).get(key)!).push(i);
  }
  const a = new T.Vector3(),
    b = new T.Vector3(),
    sum = new T.Vector3();
  for (const list of at.values())
    for (const i of list) {
      a.fromBufferAttribute(normal, i);
      sum.set(0, 0, 0);
      for (const j of list) if (a.dot(b.fromBufferAttribute(normal, j)) > crease) sum.add(b);
      sum.normalize();
      out.set([sum.x, sum.y, sum.z], i * 3);
    }
  g.setAttribute('normal', new T.BufferAttribute(out, 3));
  return g;
}
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
