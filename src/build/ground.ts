// The land: hills from elevation data, the shore as it lay before the parks were filled in, and the quay of Feshane.
import * as T from 'three';
import terrain from '../data/terrain.json';
import { Build, random } from '../render/kit.ts';
import { finish, material, patch } from '../render/materials.ts';
import { quay, waterLevel } from '../site.ts';
import { solid } from '../render/walk.ts';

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
  return d;
}
export function landAt(x: number, z: number) {
  const d = inland(x, z);
  let h = inside(near, x, z) ? read(near, x, z) : read(far, x, z);
  h = Math.max(h, 0.4);
  // flat ground of the factory
  const flat = Math.max(0, 1 - Math.max(Math.max(-250 - x, x - 160, 0) / 90, Math.max(-98 - z, 0) / 45));
  h = T.MathUtils.lerp(h, 0, Math.min(1, flat * 1.6));
  const rise = d < 0 ? Math.max(-3.5, waterLevel - 0.4 + d * 0.12) : Math.min(h, waterLevel + 0.35 + d * 0.16);
  return d < 0 ? rise : rise;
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
      pos.set([x, landAt(x, z) - drop, z], k * 3);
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
export function ground(): T.Object3D {
  const all = new T.Group();
  const earth = (material(finish.earth) as T.MeshStandardMaterial).clone();
  patch(earth, { ...finish.earth, key: 'land', colour: 'if(vWP.y>1.5)pool=0.;{float g=smoothstep(1.2,4.,vWP.y)*smoothstep(.30,.62,n3(vWP*.021)*.6+n3(vWP*.09)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.60,.30),g);float sc=smoothstep(.56,.66,n3(vWP*.055+3.)*.6+n3(vWP*.31)*.4)*smoothstep(6.,22.,vWP.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.36,.20),sc);}' });
  const add = (g: T.BufferGeometry, m: T.Material, shadow = true) => {
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = shadow;
    mesh.layers.enable(1);
    all.add(mesh);
    return mesh;
  };
  // the yard itself is made by hand
  const yard: [number, number, number, number] = [-240, 100, -100, 60];
  add(sheet(-500, 700, -350, 750, 10, yard), earth);
  add(sheet(-1300, 1700, -800, 1400, 25, [-500, 700, -350, 750]), earth, false);
  add(sheet(-5000, 4000, -2400, 4200, 100, [-1300, 1700, -800, 1400]), earth, false);
  const y = new T.PlaneGeometry(340, 160, 170, 160).rotateX(-Math.PI / 2).translate(-70, 0, -20);
  // Low unevenness of the yard; the paved strip and the building stay level
  const p = y.attributes.position as T.BufferAttribute,
    uv = y.attributes.uv as T.BufferAttribute;
  const wave = (x: number, z: number) => Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.sin(z * 0.41 + x * 0.09) * 0.05 + Math.sin(x * 1.1 + z * 0.7) * 0.018;
  for (let i = 0; i < p.count; ++i) {
    const x = p.getX(i),
      z = p.getZ(i),
      in1 = T.MathUtils.smoothstep(z, 1.2, 4) * (1 - T.MathUtils.smoothstep(z, quay.apron - 2.5, quay.apron - 0.4)) + T.MathUtils.smoothstep(-z, 66, 70);
    let h = -0.03 + wave(x, z) * in1;
    if (z > quay.apron + 1 && x > quay.east - 1 && x < quay.west + 1) h = z > quay.edge - 0.6 ? -4.5 : -0.6;
    if (x < quay.east || x > quay.west) h = Math.min(h, landAt(x, z) + (z > 30 ? -0.4 : 0));
    p.setY(i, h);
    uv.setXY(i, x, z);
  }
  y.computeVertexNormals();
  y.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  add(y, material(finish.earth));

  const b = new Build('Quay'),
    { edge, apron, west, east } = quay,
    mid = (west + east) / 2,
    long = west - east,
    r = random(7);
  // paved apron
  b.box(long, 0.5, edge - apron - 0.55, finish.slabs, { at: [mid, -0.25, (edge + apron - 0.55) / 2] });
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
  b.box(9, 0.3, apron - 1, finish.cobble, { at: [0, -0.125, apron / 2] });
  b.box(300, 0.3, 3.2, finish.cobble, { at: [-70, -0.135, 2.2] });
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
