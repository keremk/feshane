// The timber, piles and rowing boats in the Yıldız Albums inform the shore.
// The short stage at the old works is a possible handoff for the roof sequence.
import * as T from 'three';
import { Build, random, ring, sweep, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { decks, solid, solidTurned } from '../render/walk.ts';
import type { Stock } from '../render/models.ts';
import type { Context } from '../world.ts';
import { hang, hawser, leafSkin, planeLeaf } from './parts.ts';
import { rough } from './soil.ts';

export const stage = { centre: -123.85, side: 1.29, end: 38.76, board: .066 };
const half = Math.PI / 2;

export function landing(c: Context, stock: Stock) {
  const all = new T.Group(), b = new Build('Boat landing'), r = random(237),
    { centre, side, end, board } = stage;
  const pick = (a: number[]) => a[Math.floor(r() * a.length)],
    j = (a: number) => (r() - .5) * 2 * a,
    wood = () => pick([0x6d5f48, 0x7b6a51, 0xa59576, 0x786952, 0x908168, 0x8c785a]);
  const piling = (x: number, z: number, h: number, rad: number, lean: number, tied = false) => {
    b.within({ at: [x, 0, z], turn: [j(.024), j(.16), lean] }, () => {
      const collar = h - .127;
      b.rod(rad * 1.13, h + 2.82, finish.bark, { at: [0, -2.82, 0], tint: wood() }, 13, rad);
      // A black tidemark, a cut end, and the iron dog holding the split trunk together.
      b.rod(rad * 1.105, .68, finish.bark, { at: [0, -1.62, 0], tint: 0x383528 }, 13, rad * 1.055);
      b.rod(rad * .91, .004, finish.timber, { at: [0, h, 0], tint: 0x9b896f }, 13);
      b.rod(rad + .009, .064, finish.iron, { at: [0, collar, 0], tint: 0x805a44 }, 16);
      b.bar([0, collar + .032, rad + .003], [0, collar + .032, rad + .021], .018, finish.iron, {}, 6);
      if (tied) {
        const path: V3[] = [];
        for (let k = 0; k < 46; ++k) {
          const a = k * .398 + .32;
          path.push([(rad + .021) * Math.cos(a), .246 + .00252 * k + .009 * Math.sin(a), (rad + .022) * Math.sin(a)]);
        }
        b.add(sweep(path, .019, 7, 76), finish.rope);
      }
    });
  };
  // Broad planks across three longitudinal bearers. Avoid perfect repeats at the ends.
  for (const x of [centre - .99, centre, centre + .99])
    b.box(.154, .22, 6.12, finish.timber, { at: [x, -.133, 36.06], uvTurn: true, tint: 0x63533d });
  for (let i = 0; i < 30; i++) {
    const z = 33.112 + i * .203;
    b.box(2.346 + j(.041), .088, .192 + j(.005), finish.timber,
      { at: [centre + j(.02), board - .044 + j(.003), z], tint: wood(), turn: [j(.017), j(.002), j(.002)] }, .007);
    for (const d of [-.99, .99]) for (const s of [-1, 1]) {
      if (r() < .08) continue;
      b.rod(.011, .018, finish.iron, { at: [centre + d + j(.019), board - .015, z + .055 * s + j(.01)], tint: 0x915e3e }, 7);
    }
  }
  for (const z of [33.24, 35.94, end]) {
    b.box(2.97, .165, .16, finish.timber, { at: [centre, -.316, z], tint: wood() }, .008);
    for (const s of [-1, 1]) {
      const x = centre + side * s, high = s === 1 && z === 35.94;
      piling(x, z, high ? 2.55 : .65 + j(.078), .149, high ? 0 : j(.027), !high && z !== 33.24);
      b.bar([x, -.38, z], [x, -.38, z + .18], .038, finish.iron, {}, 6);
      if (z !== end) b.bar([x, -1.13, z], [x, -.31, z + 2.76], .052, finish.timber, { tint: wood() }, 6, .077);
      solid(x - .13, x + .13, z - .13, z + .13, high ? 2.55 : .63);
    }
  }
  decks.push({ x0: centre - 1.17, x1: centre + 1.17, z0: 32.26, z1: 39.05, y: board });
  // Swing the bracket out over the berth so the light reaches the skiff.
  const x = centre + side, z = 35.94;
  b.add(sweep([[x, 2.28, z], [x + .28, 2.36, z + .22], [x + .53, 2.37, z + .44], [x + .54, 2.25, z + .458], [x + .579, 2.265, z + .488]], .014, 8, 24), finish.iron);
  b.add(sweep([[x, 1.91, z], [x + .185, 2.16, z + .148], [x + .38, 2.37, z + .303]], .011, 7), finish.iron);
  for (const y of [1.91, 2.30]) b.rod(.166, .049, finish.iron, { at: [x, y - .018, z] }, 15);
  hang(b, c.lamps, [x + .553, 2.248, z + .466], 5.2, { reach: 13, color: 0xffc080, flicker: .097, overBoat: true });
  // A ladder and two iron hand holds where the men can step aboard.
  for (const s of [-1, 1]) {
    const x = centre + .36 * s;
    b.box(.063, 1.95, .094, finish.timber, { at: [x, -.95, 39.15], tint: wood(), uvTurn: true }, .006);
    b.add(sweep([[x, -.18, 39.15], [x, .35, 39.15], [x, .45, 39.055], [x, .39, 38.92], [x, .018, 38.87]], .017, 8, 24), finish.iron);
  }
  for (let y = -.18; y > -1.92; y -= .28)
    b.box(.77, .063, .095, finish.timber, { at: [centre, y, 39.204], tint: wood() }, .006);
  const coil = new Build('Loose painter');
  hawser(coil, [[-125.13, .273, 35.77], [-124.98, .16, 35.78], [-124.8, .092, 35.44],
    [-124.69, .092, 34.93], [-124.53, .096, 34.54], [-124.2, .092, 34.59], [-124.26, .095, 34.82],
    [-124.68, .132, 35.06], [-124.895, .094, 35.28], [-124.76, .093, 35.56], [-124.53, .09, 35.74]], .022);
  const hemp = coil.finish({ reflect: false, cast: false });
  c.views.push((eye) => { hemp.visible = !eye || Math.abs(eye.position.x - centre) + Math.abs(eye.position.z - 35) < 27; });
  stock.put('coil', { at: [centre + .61, board, 37.21], turn: [0, 3.8, 0], scale: .86 }, 0xa99674);
  stock.put('bucket', { at: [centre - .79, board, 37.77], turn: [0, .4, 0], scale: .78 }, 0x877967);
  stock.put('chest', { at: [centre + .58, board, 34.27], turn: [0, 1.48, 0] }, 0xcbb69d);
  solidTurned(centre + .58, 34.27, 1.31, .586, 1.48, .54);
  stock.put('chest', { at: [centre - 1.6, 0, 31.23], turn: [0, .37, 0] }, 0x88755e);
  solidTurned(centre - 1.6, 31.23, 1.32, .594, .37, .474);
  all.add(b.finish(), hemp);
  // Scattered fender piles along the wall, clear of the steps and gangways.
  const posts = new Build('Wharf piles');
  for (const x of [-187, -166, -155, -145.2, -133.6, -119, -107.3, -95.8, -82, -71, -56, -43.2,
    -39.4, -26.6, -18.58, -4.8, 1.84, 6, 20.48, 23.69, 38.25, 52.3, 62.6, 79.1]) {
    const h = .07 + r() ** 2 * .96, rad = .119 + .066 * r(), z = 33.124 + r() * .14;
    posts.within({ at: [x, 0, z], turn: [j(.043), j(.16), j(.071)] }, () => {
      posts.rod(rad * 1.15, h + 2.9, finish.bark, { at: [0, -2.9, 0], tint: wood() }, 11, rad);
      posts.rod(rad + .012, .075, finish.iron, { at: [0, h - .16, 0], tint: 0x6b4432 }, 12);
      if (r() < .4) posts.add(ring(.095, .015, 14, 6), finish.iron, { at: [0, h - .216, rad], turn: [.25, .17, j(.82)] });
    });
  }
  all.add(posts.finish());
  // Split and round timber. Short battens under the bottom course raise
  // the bark just off the wet stone. A loose log or two lies beside it.
  for (const [px, pz, t, w, count] of [[-176, 26.4, .14, 5.3, 6], [-132.9, 26.92, -.2, 4.65, 5],
    [-113.4, 29.94, -.05, 5.1, 4], [-94.7, 24, .12, 4.25, 6], [-46.98, 29.41, -.08, 4.58, 4], [53.5, 30.13, .23, 4.7, 3]]) {
    const stack = new Build('Round timber');
    const rad = .141, diameter = .282, dz = diameter * count, tie = w * .286;
    stack.within({ at: [px, 0, pz], turn: [0, t, 0] }, () => {
      for (const s of [-1, 1]) {
        stack.box(.14, .11, dz + .32, finish.timber, { at: [s * tie, .025, 0], tint: wood(), uvTurn: true });
        for (const f of [-1, 1])
          stack.box(.106, .28, .073, finish.timber, { at: [s * tie, .184, f * (dz / 2 + .05)], turn: [f * .105, 0, 0], tint: wood(), uvTurn: true });
      }
      for (let i = 0; i < count; ++i) for (let q = 0; q < count - i; ++q) {
        const y = .08 + rad + i * .239, z = (q - (count - i - 1) / 2) * diameter;
        const len = w + j(.52), x = j(.19), tip = rad + j(.013);
        stack.within({ at: [x, y, z], turn: [0, j(.016), half + j(.009)] }, () => {
          stack.rod(rad, len, finish.bark, { at: [0, -len / 2, 0], tint: wood() }, 11, tip);
          for (const s of [-1, 1]) {
            const h = s * len * .5, R = (s < 0 ? rad : tip);
            stack.rod(R * .9, .006, finish.timber, { at: [0, h - .003, 0], tint: 0xcaa776 }, 11);
            stack.rod(R * .62, .009, finish.timber, { at: [.013, h - .004, .005], tint: 0xb48c61 }, 12);
          }
        });
      }
      for (const s of [-1, 1]) {
        const x = tie * s + .18;
        stack.add(sweep([[x, .14, dz / 2], [x, .281, dz / 2], [x, .251 + .114 * count, dz * .27],
          [x, .103 + .24 * count, .087], [x, .12 + .24 * count, 0], [x, .103 + .24 * count, -.087],
          [x, .251 + .114 * count, -dz * .27], [x, .28, -dz / 2], [x, .133, -dz / 2],
          [x, .058, -.432 * dz], [x, .055, .43 * dz], [x, .14, dz / 2]], .016, 6, 42), finish.rope);
      }
    });
    solidTurned(px, pz, w + .42, dz + .2, t, .14 + count * .24);
    all.add(stack.finish());
  }
  return all;
}

// The surface is not a flat plane. Use the same height as the laid paving
// so the curled tips catch light without the leaves floating above the ground.
export function windfall() {
  const b = new Build('Leaves on the quay'), leaf = planeLeaf(), r = random(4782);
  for (const [cx, cz, n, extent] of [[10.9, 28.1, 36, 2.4], [7, 30.8, 24, 1.12], [4.1, 24.9, 39, 1.5], [-4.3, 23.2, 21, 4.8],
    [-13.4, 28.25, 26, 1.9], [19.9, 22.7, 55, 2.93], [26, 29, 68, 3.4], [-124.5, 30.78, 35, 1.87], [-110, 26, 68, 4.29],
    [-39, 29.4, 68, 3.6], [14.3, 26.3, 23, 1.64]]) {
    for (let k = 0; k < n; ++k) {
      const a = r() * 6.28, d = (r() ** 1.6 + .071) * extent;
      const x = cx + d * Math.cos(a), z = cz + d * Math.sin(a);
      if (z < 21 || z > 32.14) continue;
      const y = (rough(x * .35, z * .35) - .5) * .05 * (1 - T.MathUtils.smoothstep(z, 31.4, 32.3));
      const tint = new T.Color().setHSL(.041 + r() * .091, .27 + r() * .44, .21 + r() * .29);
      b.add(leaf, leafSkin, { at: [x, y + .002, z], turn: [0, r() * 6.28, 0], scale: .31 + r() * .48, tint });
    }
  }
  return b.finish({ cast: false, reflect: false });
}
