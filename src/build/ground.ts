// The land: hills from elevation data, the shore as it lay before the parks were filled in, and the quay of Feshane.
import * as T from 'three';
import terrain from '../data/terrain.json';
import { Build, random } from '../render/kit.ts';
import { finish, material, patch, type Finish } from '../render/materials.ts';
import { casts } from '../render/lamps.ts';
import { measured } from '../render/probes.ts';
import { atDepot, landmarks, opposite, quay, waterLevel } from '../site.ts';
import { solid } from '../render/walk.ts';
import { paintSoil, rough, rut } from './soil.ts';

type Grid = { x0: number; z0: number; s: number; nx: number; nz: number; h: number[] };
const { near, far, shore, shoreFar } = terrain as Record<string, Grid>;
function read(g: Grid, x: number, z: number) {
  const u = T.MathUtils.clamp((x - g.x0) / g.s, 0, g.nx - 1.001),
    v = T.MathUtils.clamp((z - g.z0) / g.s, 0, g.nz - 1.001),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = j * g.nx + i;
  return (g.h[k] * (1 - a) + g.h[k + 1] * a) * (1 - b) + (g.h[k + g.nx] * (1 - a) + g.h[k + g.nx + 1] * a) * b;
}
const inside = (g: Grid, x: number, z: number) => x > g.x0 + g.s && x < g.x0 + (g.nx - 2) * g.s && z > g.z0 + g.s && z < g.z0 + (g.nz - 2) * g.s;
// Metres inland from the shore of 1920; negative over water
export function inland(x: number, z: number) {
  let d = inside(shore, x, z) ? read(shore, x, z) - 24 : read(shoreFar, x, z) - 14;
  // At the factory the shore is the edge of the quay
  const a = T.MathUtils.smoothstep(x, -330, -230) * (1 - T.MathUtils.smoothstep(x, 110, 230));
  if (a > 0 && z < 160) d = T.MathUtils.lerp(d, quay.edge - z, a);
  if (Math.abs(x - landmarks.karaagac[0]) < 164 && Math.abs(z - landmarks.karaagac[1]) < 164) {
    const { along, depth } = atDepot(x, z);
    const q = 1 - T.MathUtils.smoothstep(0, 27, Math.max(Math.abs(along) - 109, Math.abs(depth) - 24));
    d += (6 - depth - d) * q;
  }
  return d;
}
export function landAt(x: number, z: number) {
  const d = inland(x, z);
  let h = inside(near, x, z) ? read(near, x, z) : read(far, x, z);
  h = Math.max(h, 0.4);
  // flat ground of the factory
  const flat = Math.max(0, 1 - Math.max(Math.max(-250 - x, x - 160, 0) / 90, Math.max(-98 - z, z - 58, 0) / 45));
  h = T.MathUtils.lerp(h, 0, Math.min(1, flat * 1.6));
  if (d < 0) return Math.max(-3.5, waterLevel - .4 + d * .12);
  // Restore small variations on the banks between elevation samples.
  const relief = (1 - smoothstep(.1, .9, flat)) * smoothstep(0, 42, d) *
    (1.76 * Math.sin(x * .042 + z * .017) * Math.sin(z * .039) + .61 * Math.sin(z * .132 + x * .088));
  let land = Math.min(h + relief, waterLevel + .35 + d * .16);
  if (Math.abs(x - landmarks.karaagac[0]) < 164 && Math.abs(z - landmarks.karaagac[1]) < 164) {
    const { along, depth } = atDepot(x, z);
    const q = smoothstep(0, 18, Math.max(Math.abs(along) - 110, Math.abs(depth) - 15));
    land = Math.min(land, T.MathUtils.lerp(opposite.level - .16, 8, q));
  }
  return land;
}
function sheet(x0: number, x1: number, z0: number, z1: number, s: number, hole?: [number, number, number, number], drop = 0) {
  const nx = Math.round((x1 - x0) / s),
    nz = Math.round((z1 - z0) / s),
    pos = new Float32Array((nx + 1) * (nz + 1) * 3),
    uv = new Float32Array((nx + 1) * (nz + 1) * 2),
    idx: number[] = [];
  for (let j = 0, k = 0; j <= nz; ++j)
    for (let i = 0; i <= nx; ++i, ++k) {
      const x = x0 + i * s,
        z = z0 + j * s;
      let level = landAt(x, z);
      // The 10, 25 and 50 m grids agree only at multiples of 50. Match
      // their boundary heights there, closing slivers of sky at the coast.
      if (s < 50) {
        const rimX = i === 0 || i === nx || (s === 25 && hole && (x === hole[0] || x === hole[1]) && z >= hole[2] && z <= hole[3]);
        const rimZ = j === 0 || j === nz || (s === 25 && hole && (z === hole[2] || z === hole[3]) && x >= hole[0] && x <= hole[1]);
        if (rimX) {
          const a = Math.floor(z / 50) * 50;
          level = T.MathUtils.lerp(landAt(x, a), landAt(x, a + 50), (z - a) / 50);
        } else if (rimZ) {
          const a = Math.floor(x / 50) * 50;
          level = T.MathUtils.lerp(landAt(a, z), landAt(a + 50, z), (x - a) / 50);
        }
      }
      pos.set([x, level - drop, z], k * 3);
      uv.set([x, z], k * 2);
      if (i < nx && j < nz) {
        const cx = x + s / 2,
          cz = z + s / 2;
        if (hole && cx > hole[0] && cx < hole[1] && cz > hole[2] && cz < hole[3]) continue;
        if (Math.max(inland(x, z), inland(x + s, z), inland(x, z + s), inland(x + s, z + s)) < -s) continue;
        const a = k,
          b = k + 1,
          c = k + nx + 1,
          d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const col = new Float32Array(pos.length).fill(1);
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  return g;
}
// A bed of stones or slabs that sinks and rises a little; its rims dive under the earth beside it
function bed(x0: number, x1: number, z0: number, z1: number, s: number, h: (x: number, z: number) => number, f: Finish): T.Object3D {
  // The apron is almost 300 m long. Bound each strip separately so looking
  // through the gate doesn't also draw the entire quay behind the camera.
  if (x1 - x0 > 24) {
    const strips = new T.Group();
    for (let x = x0; x < x1; x += 20) strips.add(bed(x, Math.min(x1, x + 20), z0, z1, s, h, f));
    return strips;
  }
  const nx = Math.round((x1 - x0) / s),
    nz = Math.round((z1 - z0) / s),
    g = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2),
    p = g.attributes.position as T.BufferAttribute;
  for (let i = 0; i < p.count; ++i) p.setY(i, h(p.getX(i), p.getZ(i)));
  // Derivatives across the strip boundaries keep wet reflections continuous.
  const normal = g.attributes.normal as T.BufferAttribute, v = new T.Vector3();
  for (let i = 0; i < p.count; ++i) {
    const x = p.getX(i), z = p.getZ(i);
    v.set(h(x - s, z) - h(x + s, z), 2 * s, h(x, z - s) - h(x, z + s)).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  const m = new T.Mesh(g, material(f));
  m.receiveShadow = true;
  m.renderOrder = 4;
  // The paving receives reflections. The coping stones hide it from
  // the water mirror and the puddles should not reflect their own bed.
  for (const l of [casts, measured]) m.layers.enable(l);
  return m;
}
const { smoothstep } = T.MathUtils;
export function ground(): T.Object3D {
  paintSoil();
  const all = new T.Group();
  const earth = (material(finish.earth) as T.MeshStandardMaterial).clone();
  patch(earth, { ...finish.earth, key: 'land', colour: 'if(vWP.y>1.5)pool=0.;{float g=smoothstep(1.2,4.,vWP.y)*smoothstep(.30,.62,n3(vWP*.021)*.6+n3(vWP*.09)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.60,.30),g);float sc=smoothstep(.56,.66,n3(vWP*.055+3.)*.6+n3(vWP*.31)*.4)*smoothstep(6.,22.,vWP.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.36,.20),sc);}' });
  const add = (g: T.BufferGeometry, m: T.Material, shadow = true) => {
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = shadow;
    mesh.renderOrder = 5;
    if (m === earth) mesh.layers.enable(1);
    mesh.layers.enable(measured);
    all.add(mesh);
    return mesh;
  };
  // the yard itself is made by hand
  const yard: [number, number, number, number] = [-240, 100, -100, 60];
  add(sheet(-500, 900, -350, 750, 10, yard), earth);
  add(sheet(-1300, 1700, -800, 1400, 25, [-500, 900, -350, 750]), earth, false);
  add(sheet(-5000, 4000, -2400, 4200, 50, [-1300, 1700, -800, 1400]), earth, false);
  // Low unevenness of the yard; the paved strip and the building stay level
  const wave = (x: number, z: number) => Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.sin(z * 0.41 + x * 0.09) * 0.05 + Math.sin(x * 1.1 + z * 0.7) * 0.018;
  const height = (x: number, z: number) => {
    const in1 = T.MathUtils.smoothstep(z, 1.2, 4) * (1 - T.MathUtils.smoothstep(z, quay.apron - 2.5, quay.apron - 0.4)) + T.MathUtils.smoothstep(-z, 66, 70);
    let h = -0.03 + (wave(x, z) + (rough(x * 0.7, z * 0.7) - 0.5) * 0.09 + (z > 3 && z < quay.apron ? rut(x, z) : 0)) * in1;
    if (z > quay.apron + 1 && x > quay.east - 1 && x < quay.west + 1) h = z > quay.edge - 0.6 ? -4.5 : -0.6;
    if (x < quay.east || x > quay.west) h = Math.min(h, landAt(x, z) + (z > 30 ? -0.4 : 0));
    return h;
  };
  // In tiles, so that only those in view are drawn: fine where one walks, coarse behind the buildings and under water,
  // and none beneath the floor of the hall
  const tile = (x0: number, x1: number, z0: number, z1: number, s: number) => {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0, Math.round((x1 - x0) / s), Math.round((z1 - z0) / s)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2),
      p = g.attributes.position as T.BufferAttribute,
      n = g.attributes.normal as T.BufferAttribute,
      uv = g.attributes.uv as T.BufferAttribute,
      v = new T.Vector3();
    for (let i = 0; i < p.count; ++i) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, height(x, z));
      v.set(height(x - s, z) - height(x + s, z), 2 * s, height(x, z - s) - height(x, z + s)).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      uv.setXY(i, x, z);
    }
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
    add(g, material(finish.earth));
  };
  for (let x = -240; x < 100; x += 20) {
    for (const z of [0, 10]) tile(x, x + 20, z, z + 10, 0.25);
    for (let z = -100; z < 60; z += 20) if ((z < 0 || z >= 20) && !(x >= -60 && x < 60 && z >= -60 && z < 0)) tile(x, x + 20, z, z + 20, 1);
  }

  const b = new Build('Quay'),
    { edge, apron, west, east } = quay,
    mid = (west + east) / 2,
    long = west - east,
    r = random(7);
  // paved apron
  all.add(bed(east, west, apron - 0.6, edge - 0.6, 0.25, (x, z) => (rough(x * 0.35, z * 0.35) - 0.5) * 0.05 * smoothstep(z, apron, apron + 2) * (1 - smoothstep(z, edge - 1.6, edge - 0.7)) - 0.13 * smoothstep(-z + (rough(x * 1.3, z * 1.3) - 0.5) * 1.6, -apron - 0.6, -apron + 0.6), finish.slabs));
  // coping stones along the water, each a little out of line
  for (let x = east; x < west; ) {
    const w = Math.min(1.3 + r() * 0.9, west - x);
    b.box(w - 0.025, 0.42, 0.72, finish.ashlar, { at: [x + w / 2, -0.17 + (r() - 0.5) * 0.045, edge - 0.33 + (r() - 0.5) * 0.05], turn: [0, (r() - 0.5) * 0.012, (r() - 0.5) * 0.012] }, 0.035);
    x += w;
  }
  for (const [x, s] of [[west, 1], [east, -1]] as const) for (let z = apron; z < edge - 0.8; z += 1.5) b.box(0.72, 0.42, 1.46, finish.ashlar, { at: [x - s * 0.33, -0.17 + (r() - 0.5) * 0.04, z + 0.75] }, 0.035);
  b.box(long - 0.5, 3.4, 0.6, finish.ashlar, { at: [mid, -2.05, edge - 0.45] });
  b.box(0.6, 3.4, edge - apron + 8, finish.ashlar, { at: [west - 0.4, -2.05, (edge + apron - 8) / 2] });
  b.box(0.6, 3.4, edge - apron + 8, finish.ashlar, { at: [east + 0.4, -2.05, (edge + apron - 8) / 2] });
  // weed and slime at the water line
  b.box(long - 0.3, 0.42, 0.05, finish.earth, { at: [mid, waterLevel + 0.12, edge - 0.125], tint: 0x4d5a30 });
  // road of setts from the gate to the water, and along the front of the buildings
  const sag = (x: number, z: number) => (rough(x * 0.6 + 20, z * 0.6) - 0.5) * 0.07 + (rough(x * 1.9, z * 1.9 + 8) - 0.5) * 0.025;
  all.add(
    bed(-5, 5, 0.1, apron + 0.4, 0.125, (x, z) => 0.035 + sag(x, z) * smoothstep(z, 0.4, 1.6) + 0.02 * Math.cos(x * 0.6) - 0.16 * smoothstep(Math.abs(x) + (rough(x * 1.5, z * 1.5) - 0.5) * 1.5, 3.9, 4.9) - 0.16 * smoothstep(z + (rough(x * 1.5, z * 1.5) - 0.5) * 1.2, apron - 0.9, apron + 0.2), finish.cobble),
    bed(-220, 80, 0.1, 4.2, 0.2, (x, z) => 0.012 + sag(x, z) * smoothstep(z, 0.4, 1.4) - 0.16 * smoothstep(z + (rough(x * 1.2, z * 1.2) - 0.5) * 1.9, 3.0, 4.1) - (Math.abs(x) < 4.4 ? 0.2 : 0), finish.cobble),
  );
  // iron mooring bollards and rings
  for (let x = east + 8; x < west; x += 14) {
    b.lathe([[0, 0], [0.24, 0], [0.24, 0.06], [0.15, 0.12], [0.13, 0.42], [0.21, 0.5], [0.22, 0.58], [0.14, 0.66], [0, 0.68]], finish.iron, { at: [x, 0.02, edge - 0.75], uv: 'keep', uvScale: 0.5 }, 18);
    solid(x - 0.2, x + 0.2, edge - 0.95, edge - 0.55, 0.7);
    b.add(new T.TorusGeometry(0.16, 0.022, 8, 20), finish.iron, { at: [x + 7, -0.45, edge + 0.0], turn: [0.18, 0, 0] });
  }
  // steps down to the water for the rowing boats
  for (let i = 0; i < 6; ++i) b.box(3.2, 0.26, 0.42, finish.ashlar, { at: [28, -0.1 - i * 0.24, edge + 0.2 + i * 0.36] }, 0.03);
  all.add(b.finish());
  return all;
}
