// The older works downstream of the hall, after the photograph taken from the Haliç in the late nineteenth century.
// All of it was pulled down later. What the photograph doesn't show (backs, insides) is inferred.
import * as T from 'three';
import { Build, matrix, random, ring, sweep } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { archivolt, chimney, cornice, gable, moulding, planks, roofOver, sash, slope, wall, type Opening } from './parts.ts';
import { solid } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { Smoke } from '../render/smoke.ts';
import { loft } from './loft.ts';

export function works(c: Context) {
  const all = new T.Group(),
    b = new Build('Old works'),
    w = new Build('Tall window'),
    r = random(1868),
    lime = finish.limewash,
    win: T.Matrix4[] = [];
  sash(w, { x: 0, y: 0, top: 2.35, w: 1.35 }, -0.3, finish.timber, 0x4b4439, { rows: 4, bars: true });
  const at = (x: number, y: number, z: number, turn = 0, s: number | [number, number, number] = 1) => win.push(matrix({ at: [x, y, z], turn: [0, turn, 0], scale: s }));

  // 1. The long wing of arched windows
  {
    const x0 = -206,
      x1 = -131.5,
      n = 24,
      step = (x1 - x0) / n,
      h = 4.9,
      holes: Opening[] = Array.from({ length: n }, (_, i) => ({ x: x0 + step * (i + 0.5), y: i === 15 ? 0 : 0.75, top: i === 15 ? 3.1 : 3.1, w: 1.35 }));
    wall(b, x0, x1, 0, h, 0, 0.6, lime, holes);
    holes.forEach((o, i) => {
      if (i === 15) {
        planks(b, o.x, 0, 1.32, 2.55, -0.25, finish.boards, r, 0x5a5a4e, 0.005, 0.05);
        b.box(1.4, 0.14, 0.2, finish.timber, { at: [o.x, 2.62, -0.25], tint: 0x6b6152 });
        sash(b, { ...o, y: 2.7, top: 3.1 }, -0.25, finish.timber, 0x4b4439, { rows: 1 });
        b.box(1.9, 0.16, 0.7, finish.stone, { at: [o.x, 0.06, 0.3] }, 0.02);
      } else {
        at(o.x, 0.75, 0);
        b.box(1.62, 0.12, 0.3, finish.stone, { at: [o.x, 0.69, 0.02] }, 0.015);
      }
      archivolt(b, o, 0.16, 0.05, 0, lime);
      b.box(0.42, h - 0.35, 0.09, lime, { at: [o.x + step / 2, (h - 0.35) / 2, 0.045] });
    });
    moulding(b, cornice(0.42, 0.3), x0 - 0.1, x1, h - 0.42, 0, lime);
    b.box(x1 - x0, 0.5, 0.12, lime, { at: [(x0 + x1) / 2, 0.25, 0.05] });
    wall(b, x0, x1, 0, h, -9.4, 0.6, lime, []);
    b.box(0.6, h, 10, lime, { at: [x0 + 0.3, h / 2, -5] });
    slope(b, [[x0 - 0.3, h + 0.02, 0.38], [x1, h + 0.02, 0.38], [x1, h + 1.75, -5], [x0 - 0.3, h + 1.75, -5]], finish.sheet);
    slope(b, [[x1, h + 0.02, -10.3], [x0 - 0.3, h + 0.02, -10.3], [x0 - 0.3, h + 1.75, -5], [x1, h + 1.75, -5]], finish.sheet);
    slope(b, [[x0, h, -10], [x0, h, 0], [x0, h + 1.7, -5]], lime);
    b.bar([x0 - 0.3, h + 1.77, -5], [x1, h + 1.77, -5], 0.08, finish.lead);
    b.bar([x0, h - 0.02, 0.42], [x1, h - 0.02, 0.42], 0.07, finish.sheet);
    solid(x0, x1, -10, 0.05);
  }
  // 2. The two-storey house of offices, its gable to the water
  {
    const x0 = -131.5,
      x1 = -116,
      z1 = 1.5,
      z0 = -44,
      h = 8.4,
      mid = (x0 + x1) / 2;
    const up = [-6, -3.6, -1.2, 1.2, 3.6, 6].map((d) => ({ x: mid + d, y: 5.1, top: 7.0, w: 1.0, rise: 0 })),
      down = [-5.4, -2.7, 2.7, 5.4].map((d) => ({ x: mid + d, y: 1.1, top: 3.1, w: 1.15, rise: 0 }));
    gable(b, x0, x1, 0, h + .19, h + 4.24, z1, .55, finish.washedBrick, [...up, ...down, { x: mid, y: 0, top: 3.0, w: 1.7, rise: 0 }]);
    for (const o of [...up, ...down]) {
      sash(b, o, z1 - 0.25, finish.timber, 0x59503f, { rows: 3 });
      b.box(o.w + 0.24, 0.1, 0.2, finish.stone, { at: [o.x, o.y - 0.05, z1 + 0.04] }, 0.012);
      b.box(o.w + 0.24, 0.18, 0.08, lime, { at: [o.x, o.top + 0.12, z1 + 0.03] });
    }
    planks(b, mid, 0.05, 1.66, 2.9, z1 - 0.3, finish.boards, r, 0x4d4f45, 0.005, 0.05);
    b.box(2.6, 0.18, 1.1, finish.stone, { at: [mid, 0.07, z1 + 0.5] }, 0.03);
    // Copper drainpipes, patched doors, raking bargeboards and a vent in
    // the gable. The gable closes both pitches behind the drip edge.
    b.box(1.97, .21, .19, finish.stone, { at: [mid, 3.08, z1 - .035] }, .016);
    for (const s of [-1, 1]) {
      const x = mid + s * 7.47;
      b.box(.58, 8.06, .146, lime, { at: [x, 4.12, z1 + .044] });
      b.box(6.6, .61, .22, finish.stone, { at: [mid + 4.1 * s, .286, z1 - .024] });
      b.box(7.86, .182, .23, lime, { at: [mid + s * 3.88, 8.155, z1 + .041] }, .013);
      b.bar([mid, 12.69, 2.248], [mid + 8.46 * s, 8.236, 2.248], .119, finish.timber, { tint: 0x56493a }, 6, .069);
      b.bar([mid, 12.621, 1.56], [mid + 7.86 * s, 8.483, 1.56], .115, lime, {}, 4, .11);
      b.add(sweep([[x, .24, 2.101], [x, .48, 1.738], [x, 1.29, 1.738], [x, 7.71, 1.738], [x + s * .54, 8, 1.738], [x + s * .77, 8.23, 1.738]], .077, 9, 32), finish.iron, { tint: 0x815341 });
      for (const y of [.8, 2.65, 4.49, 6.87, 7.51])
        b.rod(.089, .055, finish.iron, { at: [x, y, 1.738] });
      for (const y of [.59, 2.54])
        b.box(.613, .074, .034, finish.iron, { at: [mid + .535 * s, y, z1 - .264] });
      b.add(ring(.079, .013, 14, 6), finish.iron, { at: [mid + s * .156, 1.32, 1.26] });
    }
    b.add(ring(.685, .105, 40, 8), finish.stone, { at: [mid, 9.91, z1 + .078] });
    b.bar([mid, 9.91, z1], [mid, 9.91, z1 + .05], .667, finish.plain, { tint: 0x191313 }, 36);
    for (let k = -4; k <= 4; ++k)
      b.box(2 * Math.sqrt(.633 ** 2 - (k * .133) ** 2), .044, .123, finish.timber, {
        at: [mid, 9.91 + .133 * k, z1 + .111], turn: [.62, 0, 0], tint: 0x594631,
      });
    b.box(x1 - x0 + 0.1, 0.22, 0.1, lime, { at: [mid, 4.35, z1 + 0.04] });
    b.box(0.55, h, z1 - z0, lime, { at: [x0 + 0.28, h / 2, (z0 + z1) / 2] });
    b.box(0.55, h, z1 - z0, lime, { at: [x1 - 0.28, h / 2, (z0 + z1) / 2] });
    b.box(x1 - x0, h, 0.5, lime, { at: [mid, h / 2, z0] });
    for (let z = z1 - 4; z > z0; z -= 4.2)
      for (const [x, s] of [[x0, -1], [x1, 1]] as const)
        for (const y of x === x0 ? [6.1] : [1.6, 5.6]) b.within({ at: [x, 0, z], turn: [0, (s * Math.PI) / 2, 0] }, () => {
          b.box(1.1, 1.8, 0.05, finish.plain, { at: [0, y + 0.6, 0.0], tint: 0x15181a });
          sash(b, { x: 0, y: y - 0.3, top: y + 1.5, w: 1.1, rise: 0 }, 0.05, finish.timber, 0x59503f, { rows: 3 });
        });
    all.add(loft(c));
    // lantern on the ridge
    b.box(3.2, 1.7, 5.4, finish.siding, { at: [mid, h + 4.6, -16], tint: 0x8d8778 });
    roofOver(b, mid - 2.3, mid + 2.3, -19.4, -12.6, h + 5.4, 1.1, finish.tiles, {});
    for (const z of [-30, -6]) b.box(0.7, 1.9, 0.9, finish.brick, { at: [mid + 2.4, h + 3.7, z] });
    solid(x0, x1, z0, z1 + 0.05, 14);
  }
  // 3. The twin-gabled hall that comes forward towards the water
  {
    const x0 = -112,
      x1 = -73,
      z0 = -50,
      z1 = 6,
      h = 6.6,
      mid = (x0 + x1) / 2,
      half = (x1 - x0) / 2;
    const arcade: Opening[] = Array.from({ length: 10 }, (_, i) => ({ x: x0 + 2.4 + i * 3.8, y: 0.9, top: 3.6, w: 1.9 }));
    arcade[4].y = arcade[5].y = 0;
    wall(b, x0, x1, 0, h, z1, 0.65, lime, arcade);
    arcade.forEach((o, i) => {
      archivolt(b, o, 0.2, 0.08, z1, lime);
      if (i !== 4 && i !== 5) at(o.x, 0.9, z1, 0, [1.4, 1.147, 1]);
      else {
        planks(b, o.x, 0, 1.86, 3.6, z1 - 0.32, finish.boards, r, 0x565a4c, 0.006, 0.06);
        sash(b, { ...o, y: 3.55 }, z1 - 0.32, finish.timber, 0x4b4439, { rows: 1 });
        for (const y of [0.5, 1.8, 3.1]) b.box(1.8, 0.09, 0.03, finish.iron, { at: [o.x, y, z1 - 0.26] });
      }
      b.box(0.5, 4.6, 0.12, lime, { at: [o.x + 1.9, 2.3, z1 + 0.05] });
    });
    b.box(x1 - x0 + 0.2, 0.18, 0.2, lime, { at: [mid, 4.75, z1 + 0.08] }, 0.02);
    moulding(b, cornice(0.7, 0.45), x0 - 0.2, x1 + 0.2, h - 0.7, z1, lime);
    for (const s of [0, 1]) {
      const a = x0 + s * half;
      const pair: Opening[] = [-0.75, 0.75].map((d) => ({ x: a + half / 2 + d, y: h + 1.1, top: h + 2.3, w: 0.9 }));
      b.add(new T.ExtrudeGeometry(tri(a, a + half, h, h + 5, pair), { depth: 0.5, bevelEnabled: false }), lime, { at: [0, 0, z1 - 0.55] });
      for (const o of pair) sash(b, o, z1 - 0.3, finish.timber, 0x4b4439, { rows: 2 });
      roofOver(b, a - (s ? 0 : 0.4), a + half + (s ? 0.4 : 0), z0, z1 + 0.25, h - 0.02, 5.2, finish.sheet, { along: 'z', hip: 0 });
      for (const d of [-1, 1])
        b.bar([a + half / 2 + (s ? .2 : -.2), h + 5.16, z1 + .18], [a + half / 2 + d * half / 2, h + .056, z1 + .18], .192, finish.timber, { tint: 0x635443 }, 4, .24);
      // smoke louvre along the ridge
      b.box(1.8, 0.9, 34, finish.siding, { at: [a + half / 2, h + 5.3, -24], tint: 0x5b554a });
      roofOver(b, a + half / 2 - 1.3, a + half / 2 + 1.3, -41.5, -6.5, h + 5.75, 0.5, finish.sheet, { along: 'z', hip: 0 });
    }
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) {
      b.box(0.6, h, z1 - z0, lime, { at: [x - s * 0.3, h / 2, (z0 + z1) / 2] });
      b.within({ at: [x, 0, (z0 + z1) / 2], turn: [0, (s * Math.PI) / 2, 0] }, () => {
        moulding(b, cornice(0.7, 0.4), -28.2, 28.2, h - 0.7, 0, lime);
        b.box(56, 0.7, 0.05, finish.brick, { at: [0, h - 1.05, 0.02] });
        b.box(56, 0.12, 0.1, lime, { at: [0, 3.4, 0.05] });
        for (let u = -24; u <= 24; u += 8) {
          const o: Opening = { x: u, y: 3.6, top: 3.6, w: 1.9 };
          b.add(new T.CircleGeometry(0.95, 18, 0, Math.PI), finish.plain, { at: [u, 3.6, 0.012], tint: 0x101416 });
          archivolt(b, o, 0.18, 0.08, 0, lime);
          for (const k of [0.25, 0.5, 0.75]) b.bar([u, 3.6, 0.04], [u + Math.cos(k * Math.PI) * 0.94, 3.6 + Math.sin(k * Math.PI) * 0.94, 0.04], 0.018, finish.timber, { tint: 0x4b4439 }, 4, 0.03);
          b.box(1.9, 0.06, 0.06, finish.timber, { at: [u, 3.62, 0.04], tint: 0x4b4439 });
        }
      });
    }
    b.box(x1 - x0, h, 0.6, lime, { at: [mid, h / 2, z0] });
    solid(x0, x1, z0, z1 + 0.05, 13);
  }
  // 4. Workshops behind, under tiled hips with raised vents
  for (const [x0, x1, z0, z1, h] of [[-214, -176, -52, -20, 6.2], [-172, -138, -58, -22, 6.6], [-112, -74, -84, -56, 6]] as const) {
    b.box(x1 - x0, h, z1 - z0, lime, { at: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2] });
    roofOver(b, x0 - 0.7, x1 + 0.7, z0 - 0.7, z1 + 0.7, h, 4.6, finish.tiles);
    const mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2;
    b.box(9, 1.3, 2.6, finish.siding, { at: [mx, h + 4.6, mz], tint: 0x77705f });
    roofOver(b, mx - 5.2, mx + 5.2, mz - 2, mz + 2, h + 5.2, 1.1, finish.tiles);
    solid(x0, x1, z0, z1, 12);
  }
  chimney(b, -151, -14.5, 4.0, 31);
  chimney(b, -94, -53.5, 3.8, 34, true);
  const coal = new Smoke(58, { life: 24, size: 1.3, grow: 7.6, rise: 1.92, dark: .79, thick: .29 },
    c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  all.add(coal.stream([-94, 34.1, -53.5, .76]));
  solid(-153.5, -148.5, -17, -12, 30);

  // 5. The wall towards the road, and the ends of the yard
  const fence = (x0: number, z0: number, x1: number, z1: number, h = 3.1) => {
    const long = Math.hypot(x1 - x0, z1 - z0),
      turn = -Math.atan2(z1 - z0, x1 - x0);
    b.within({ at: [x0, 0, z0], turn: [0, turn, 0] }, () => {
      b.box(long, h + 0.6, 0.55, finish.rubble, { at: [long / 2, h / 2 - 0.3, 0] });
      for (let x = 0; x < long; x += 1.4) b.box(Math.min(1.38, long - x), 0.14, 0.72, finish.stone, { at: [x + Math.min(1.38, long - x) / 2, h + 0.06 + (r() - 0.5) * 0.02, 0] }, 0.03);
    });
    solid(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, 5);
  };
  fence(-222, -92, 100, -92);
  fence(-222, -92, -222, 6);
  fence(-222, 6, -222, 31);
  fence(100, -92, 100, -28);
  fence(100, -18, 100, 31.5);
  all.add(b.finish(), w.instances(win));
  return all;
}
function tri(x0: number, x1: number, y: number, peak: number, holes: Opening[]) {
  const s = new T.Shape([new T.Vector2(x0, y), new T.Vector2(x1, y), new T.Vector2((x0 + x1) / 2, peak)]);
  s.holes = holes.map((o) => {
    const pts: T.Vector2[] = [new T.Vector2(o.x - o.w / 2, o.y), new T.Vector2(o.x + o.w / 2, o.y)];
    for (let i = 0; i <= 12; ++i) pts.push(new T.Vector2(o.x + (Math.cos((i / 12) * Math.PI) * o.w) / 2, o.top + (Math.sin((i / 12) * Math.PI) * o.w) / 2));
    return new T.Path(pts);
  });
  return s;
}
