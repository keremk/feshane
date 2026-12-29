// The great weaving hall behind the gate: walls of rubble and brick, Belgian iron columns, saw-tooth roof.
import * as T from 'three';
import { Build, matrix, random, ball } from '../render/kit.ts';
import { finish, shared } from '../render/materials.ts';
import { archivolt, cornice, moulding, planks, sash, wall, type Opening } from './parts.ts';
import { solid } from '../render/walk.ts';
import type { Context } from '../world.ts';

export const X = 65.5,
  Z = -63,
  bayX = 5.24,
  bayZ = 5.2,
  tall = 4.75;
export const columnsX = Array.from({ length: 24 }, (_, i) => -X + bayX * (i + 1));
export const columnsZ = Array.from({ length: 11 }, (_, i) => -0.4 - bayZ * (i + 1));
const o = (x: number, w = 1.5, y = 1.15, top = 2.95): Opening => ({ x, y, top, w });
const frontX = Array.from({ length: 13 }, (_, i) => 12.45 + i * 4.08);

export function hall(c: Context) {
  const all = new T.Group(),
    b = new Build('Hall walls'),
    r = random(1839),
    timber = 0x3a2a20;
  // four sides, each drawn in the plane of the façade and turned into place
  const side = (long: number, xs: number[], doors: Opening[], put: { at: [number, number, number]; turn?: [number, number, number] }, name: string) =>
    b.within(put, () => {
      const holes = xs.map((x) => o(x));
      wall(b, -long / 2, long / 2, 0, tall, 0, 0.75, finish.rubble, [...holes, ...doors]);
      // string course between the arches, sills, surrounds
      const edges = [...holes, ...doors].map((h) => [h.x - h.w / 2 - 0.26, h.x + h.w / 2 + 0.26]).sort((p, q) => p[0] - q[0]);
      let at = -long / 2;
      for (const [e0, e1] of [...edges, [long / 2, long / 2]]) {
        if (name === 'front' && at < 10 && e0 > -10 && at > -11 && e0 < 13) {
          if (e0 - 10.05 > 0.1) b.box(e0 - 10.05, 0.2, 0.13, finish.stone, { at: [(e0 + 10.05) / 2, 2.95, 0.065] }, 0.015);
          if (-10.05 - at > 0.1) b.box(-10.05 - at, 0.2, 0.13, finish.stone, { at: [(at - 10.05) / 2, 2.95, 0.065] }, 0.015);
        } else if (e0 - at > 0.05) b.box(e0 - at, 0.2, 0.13, finish.stone, { at: [(e0 + at) / 2, 2.95, 0.065] }, 0.015);
        at = e1;
      }
      for (const h of [...holes, ...doors]) archivolt(b, h, 0.26, 0.11, 0, finish.stone);
      for (const h of holes) b.box(h.w + 0.24, 0.13, 0.36, finish.stone, { at: [h.x, h.y - 0.065, 0] }, 0.015);
      const run = (x0: number, x1: number) => {
        moulding(b, cornice(0.34, 0.24), x0, x1, tall - 0.04, 0, finish.stone);
        b.box(x1 - x0, 0.86, 0.5, finish.brick, { at: [(x0 + x1) / 2, tall + 0.7, -0.27] });
        for (let x = x0; x < x1 - 0.1; ) {
          const w = Math.min(1.1 + r() * 0.5, x1 - x);
          b.box(w - 0.012, 0.15, 0.68, finish.stone, { at: [x + w / 2, tall + 1.2 + (r() - 0.5) * 0.012, -0.26] }, 0.02);
          x += w;
        }
        // rain pipes
        for (let x = x0 + 6; x < x1 - 2; x += 12.24) {
          b.bar([x + 0.12, 0.2, 0.1], [x + 0.12, tall - 0.1, 0.1], 0.055, finish.iron, {}, 10);
          b.box(0.28, 0.22, 0.2, finish.iron, { at: [x + 0.12, tall - 0.12, 0.12] }, 0.02);
          for (const y of [0.9, 2.4, 3.8]) b.box(0.2, 0.05, 0.14, finish.iron, { at: [x + 0.12, y, 0.07] });
        }
      };
      if (name === 'front') {
        run(-long / 2, -10.05);
        run(10.05, long / 2);
      } else run(-long / 2, long / 2);
    });
  side(X * 2, [...frontX, ...frontX.map((x) => -x)], [{ x: 0, y: 0, top: 2.85, w: 2.5 }], { at: [0, 0, 0] }, 'front');
  const flank = Array.from({ length: 13 }, (_, i) => -24.5 + i * 4.08).filter((x) => Math.abs(x) > 2.5);
  side(-Z, flank, [{ x: 0, y: 0, top: 2.9, w: 2.9 }], { at: [X, 0, Z / 2], turn: [0, Math.PI / 2, 0] }, 'north');
  side(-Z, flank, [{ x: 0, y: 0, top: 2.9, w: 2.9 }], { at: [-X, 0, Z / 2], turn: [0, -Math.PI / 2, 0] }, 'south');
  side(X * 2, Array.from({ length: 31 }, (_, i) => -61.2 + i * 4.08), [], { at: [0, 0, Z], turn: [0, Math.PI, 0] }, 'back');
  // walls stop the walker; the passages stay free
  solid(-X, -1.2, -0.75, 0.03);
  solid(1.2, X, -0.75, 0.03);
  solid(-X, X, Z, Z + 0.75);
  for (const s of [-1, 1]) {
    solid(s * (X - 0.75), s * X, -30.1, 0);
    solid(s * (X - 0.75), s * X, Z, -32.9);
  }
  // doors of the flanks: wide, iron-clad, shut; the seal of the guard hangs on them
  for (const s of [-1, 1]) {
    b.within({ at: [s * (X - 0.35), 0, Z / 2], turn: [0, (s * Math.PI) / 2, 0] }, () => {
      for (const e of [-1, 1]) {
        b.box(1.42, 4.3, 0.06, finish.paint, { at: [e * 0.73, 2.15, 0], tint: 0x4a4f46 });
        for (let y = 0.3; y < 4.3; y += 0.78) {
          b.box(1.42, 0.07, 0.02, finish.iron, { at: [e * 0.73, y, 0.04] });
          for (let i = 0; i < 7; ++i) b.add(ball(0.016, 6, 5), finish.iron, { at: [e * 0.73 - 0.63 + i * 0.21, y, 0.055] });
        }
      }
      b.box(1.1, 0.1, 0.05, finish.iron, { at: [0, 1.35, 0.07] });
      b.add(new T.CylinderGeometry(0.05, 0.05, 0.02, 14).rotateX(Math.PI / 2), finish.lead, { at: [0.05, 1.18, 0.1] });
    });
    solid(s * (X - 0.5), s * (X - 0.2), -33, -30);
  }
  all.add(b.finish());

  // Windows. Some have lost panes, some are boarded up
  const places: T.Matrix4[] = [],
    shut: T.Matrix4[] = [];
  const put = (x: number, z: number, turn: number) => {
    const m = matrix({ at: [x, 0, z], turn: [0, turn, 0] });
    (r() < 0.13 ? shut : places).push(m);
  };
  for (const x of frontX) for (const s of [-1, 1]) put(s * x, 0, 0);
  for (const x of flank) {
    put(X, Z / 2 - x, Math.PI / 2);
    put(-X, Z / 2 + x, -Math.PI / 2);
  }
  for (let i = 0; i < 31; ++i) put(61.2 - i * 4.08, Z, Math.PI);
  const w = new Build('Windows');
  sash(w, { ...o(0, 1.5), y: 1.16 }, -0.42, finish.timber, timber, { rows: 3, bars: true });
  w.box(1.5, 0.05, 0.3, finish.stone, { at: [0, 1.16, -0.6] });
  all.add(w.instances(places));
  const q = new Build('Boarded windows');
  planks(q, 0, 1.17, 1.48, 2.5, -0.3, finish.boards, r, 0x9a8b74, 0.015);
  q.box(1.6, 0.14, 0.03, finish.boards, { at: [0, 1.7, -0.26], turn: [0, 0, 0.1] });
  q.box(1.6, 0.14, 0.03, finish.boards, { at: [0, 2.7, -0.26], turn: [0, 0, -0.06] });
  all.add(q.instances(shut));

  all.add(roof(), columns(c.ticks), floor());
  return all;
}

const eaves = 5.0,
  ridge = 6.75;
// One tooth of the roof: a long tin slope and a short steep face of glass towards the north
function roof() {
  const depth = -Z - 1.5,
    zm = Z / 2,
    b = new Build('Roof'),
    slope = Math.hypot(4.1, ridge - eaves),
    a = Math.atan2(ridge - eaves, 4.1);
  b.box(slope + 0.1, 0.03, depth, finish.sheetIn, { at: [2.05, (eaves + ridge) / 2, zm], turn: [0, 0, a], uvTurn: true });
  b.box(slope + 0.12, 0.02, depth, finish.sheet, { at: [2.05 - 0.02, (eaves + ridge) / 2 + 0.05, zm], turn: [0, 0, a], uvTurn: true });
  b.box(0.3, 0.04, depth, finish.lead, { at: [4.14, ridge + 0.05, zm] });
  b.box(0.42, 0.14, depth, finish.sheet, { at: [5.16, eaves - 0.02, zm] });
  b.box(0.5, 0.03, depth, finish.sheetIn, { at: [5.2, eaves - 0.1, zm] });
  b.box(0.2, 0.1, depth, finish.timberIn, { at: [4.12, ridge - 0.03, zm], tint: 0x6b5a42 });
  // glazing with its bars
  const g = Math.hypot(1.04, ridge - eaves - 0.15),
    t = Math.atan2(1.04, ridge - eaves - 0.15);
  b.add(new T.PlaneGeometry(depth, g).rotateY(Math.PI / 2).rotateZ(t), finish.glass, { at: [4.62, (eaves + ridge) / 2 + 0.06, zm] });
  for (let z = Z + 0.75; z < -0.7; z += 0.65) b.bar([4.12, ridge, z], [5.12, eaves + 0.12, z], 0.017, finish.steelIn, {}, 4, 0.03);
  for (const f of [0.02, 0.5, 0.98]) b.box(0.05, 0.06, depth, finish.steelIn, { at: [4.12 + f, ridge - f * (ridge - eaves - 0.1), zm] });
  // light steel trusses on the column lines
  for (let i = 0; i <= 12; ++i) {
    const z = -0.4 - bayZ * i - (i === 0 ? 0.45 : 0),
      s = finish.steelIn,
      e = eaves - 0.12;
    b.bar([0, e, z], [bayX, e, z], 0.035, s, {}, 4, 0.05);
    b.bar([0, e, z], [4.1, ridge - 0.1, z], 0.03, s, {}, 4, 0.045);
    b.bar([bayX, e, z], [4.1, ridge - 0.1, z], 0.03, s, {}, 4, 0.045);
    b.bar([1.5, e, z], [1.5, eaves + 0.5, z], 0.016, s, {}, 4, 0.03);
    b.bar([2.9, e, z], [2.9, eaves + 1.05, z], 0.016, s, {}, 4, 0.03);
    b.bar([1.5, e, z], [2.9, eaves + 1.05, z], 0.014, s, {}, 4, 0.028);
    b.bar([2.9, e, z], [4.1, ridge - 0.1, z], 0.014, s, {}, 4, 0.028);
    b.box(0.3, 0.26, 0.012, s, { at: [4.06, ridge - 0.16, z] });
  }
  // purlins and the long beam from column to column
  for (const f of [0.12, 0.37, 0.62, 0.87]) b.box(0.055, 0.09, depth, finish.steelIn, { at: [4.1 * f, eaves + (ridge - eaves) * f - 0.09, zm] });
  b.box(0.12, 0.24, depth, finish.steelIn, { at: [bayX, eaves - 0.24, zm] });
  return b.instances(Array.from({ length: 25 }, (_, i) => matrix({ at: [-X + i * bayX, 0, 0] })));
}
function columns(ticks: Context['ticks']) {
  const b = new Build('Columns'),
    f = finish.column;
  // moulded foot, tapering shaft, the box that carried the line shaft, raised letters, and the head
  b.box(0.42, 0.05, 0.42, f, { at: [0, 0.025, 0] });
  b.lathe([[0.2, 0], [0.2, 0.05], [0.165, 0.09], [0.185, 0.13], [0.165, 0.17], [0.135, 0.2], [0.128, 0.24]], f, { at: [0, 0.05, 0] }, 12);
  b.rod(0.122, 3.0, f, { at: [0, 0.28, 0], uvScale: 1 }, 14, 0.112);
  b.box(0.3, 0.05, 0.34, f, { at: [0, 3.27, 0] }, 0.01);
  b.box(0.24, 0.62, 0.28, f, { at: [0, 3.6, 0] }, 0.012);
  b.box(0.3, 0.05, 0.34, f, { at: [0, 3.93, 0] }, 0.01);
  for (const s of [-1, 1]) {
    b.box(0.05, 0.56, 0.1, f, { at: [s * 0.14, 3.6, 0] }, 0.008);
    for (const y of [3.4, 3.8]) b.add(ball(0.018, 5, 3), f, { at: [s * 0.168, y, 0] });
  }
  b.rod(0.1, 0.62, f, { at: [0, 3.95, 0] }, 10, 0.096);
  b.lathe([[0.097, 0], [0.12, 0.02], [0.12, 0.05], [0.1, 0.07], [0.13, 0.15], [0.2, 0.2], [0.2, 0.24]], f, { at: [0, 4.42, 0] }, 10);
  const parts: T.Matrix4[][] = Array.from({ length: 8 }, () => []);
  for (const [i, x] of columnsX.entries())
    for (const z of columnsZ) {
      parts[Math.floor(i / 6) + (z < -22 ? 4 : 0)].push(matrix({ at: [x, 0, z] }));
      solid(x - 0.16, x + 0.16, z - 0.16, z + 0.16);
    }
  const all = new T.Group();
  for (const p of parts) all.add(b.instances(p, { reflect: false }));
  // From the yard, the walls hide all but the first rows
  ticks.push(() => {
    const e = shared.camera.value.elements,
      yard = e[14] > 0.5 && e[13] < 4.6;
    all.children.forEach((g, i) => (g.visible = !yard || (i < 4 && (e[14] < 40 || i === 1 || i === 2))));
  });
  return all;
}
function floor() {
  const b = new Build('Hall floor');
  b.box(X * 2 - 1.2, 0.2, -Z - 1.2, finish.floor, { at: [0, -0.1, Z / 2], uvScale: 1.9 });
  b.box(3, 0.22, 1.6, finish.floor, { at: [0, -0.1, -0.2], uvScale: 1.9 });
  return b.finish({ cast: false });
}
