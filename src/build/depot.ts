// Inside the weaving hall. The store was filled in a hurry in the winter of the armistice and nobody has put it in order
// since: racks that gave way, rifles in heaps, guns pushed in as they came, chests broken open to be counted. Armstrong
// found the arms in such a depot rusting, "piled in heaps". At the far end stand the looms of the factory.
import * as T from 'three';
import { Build, matrix, random, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { Stock } from '../render/models.ts';
import { fibres } from '../render/dust.ts';
import { solid, solidTurned } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { hang, painted } from './parts.ts';
import { bayX, bayZ, columnsX, columnsZ } from './hall.ts';
import { board } from './yard.ts';

const { PI } = Math;
export function depot(c: Context) {
  const all = new T.Group(),
    b = new Build('Depot'),
    r = random(1921),
    near = new Stock({ inside: true }),
    deep = new Stock({ inside: true }),
    // straw, paper, cartridges: gone from a few steps away, and too thin to throw shadows
    litter = new Stock({ inside: true, cast: false, far: [2.2, 7], end: 26 });
  const row = (i: number) => columnsZ[i],
    mid = (i: number) => 2.62 + bayX * (i + 0.5),
    j = (k: number) => (r() - 0.5) * 2 * k,
    pick = <A>(list: readonly A[]) => list[Math.floor(r() * list.length)],
    old = () => new T.Color().setHSL(0.07 + r() * 0.04, 0.12 + r() * 0.2, 0.62 + r() * 0.26);

  // --- Rifles
  // One that lies: "along" is the way the muzzle points, "up" how much it rises, "roll" the side it lies on
  const lying = (x: number, y: number, z: number, along: number, up = 0, roll = r() < 0.7 ? PI / 2 : -PI / 2) =>
    matrix({ at: [x, y, z], turn: [PI / 2 - up, along, 0] }).multiply(matrix({ turn: [0, roll + j(0.25), 0] })).multiply(matrix({ at: [0, -0.62, 0] }));
  const heap = (x: number, z: number, n: number, wide: number, along: number, high: number) => {
    for (let i = 0; i < n; ++i) {
      const k = i / n,
        q = Math.sqrt(r()) * wide * (1 - k * 0.55),
        a = r() * PI * 2;
      near.put('rifle', lying(x + Math.cos(a) * q, 0.035 + k * high + r() * 0.03, z + Math.sin(a) * q * 0.7, along + j(0.35 + k * 0.5) + (r() < 0.3 ? PI : 0), j(0.05) + (k > 0.3 ? j(0.14) : 0)), old());
    }
  };
  // Leaning in a rack: the barrel in its notch, the butt forward
  const upright = (m: T.Matrix4, i: number, slack: number) =>
    m.clone().multiply(matrix({ at: [(i - 8.5) * 0.115 + j(0.006), 0.128, -0.004 + r() * 0.02], turn: [-0.1 - r() * 0.012, 0, j(slack)] })).multiply(matrix({ turn: [0, PI + j(0.22), 0] }));
  for (let l = 0; l < 3; ++l) for (let k = 0; k < 5; ++k) for (let q = 0; q < 2; ++q) for (const s of [-1, 1]) {
    const x = mid(l) + s * 0.23 + j(0.05),
      z = row(k) - 1.42 - q * 2.42,
      fate = l === 0 && k === 0 && q === 0 ? 0 : l === 1 && k === 0 && q === 1 && s < 0 ? 0.8 : r();
    if (fate < 0.66) {
      const m = matrix({ at: [x, 0, z + j(0.08)], turn: [j(0.012), (s * PI) / 2 + j(0.05), 0] }),
        full = fate < 0.12 ? 0.98 : 0.35 + r() * 0.6;
      near.put('rack', m, old());
      for (let i = 0; i < 18; ++i) if (r() < full) near.put('rifle', upright(m, i, 0.018), old());
      // a few more leant against those in front
      if (r() < 0.45) for (let i = 0, n = 2 + r() * 5; i < n; ++i) near.put('rifle', matrix({ at: [x + s * (0.42 + r() * 0.1), 0.004, z - 0.9 + r() * 1.8], turn: [0, s * PI * 0.5 + j(0.2), 0] }).multiply(matrix({ turn: [-0.3 - r() * 0.05, 0, j(0.1)] })).multiply(matrix({ turn: [0, PI + j(0.6), 0] })), old());
    } else if (fate < 0.76) {
      // the rail broke, and they slid down
      const m = matrix({ at: [x, 0, z], turn: [0, (s * PI) / 2 + j(0.1), 0] });
      near.put('rackb', m, old());
      for (let i = 0; i < 9; ++i) near.put('rifle', upright(m, i, 0.05), old());
      heap(x + s * 0.55, z - 0.5, 9, 0.5, j(0.5), 0.1);
    } else if (fate < 0.86) {
      // this one fell on its face
      near.put('rack', matrix({ at: [x + s * 0.35, 0.17, z], turn: [1.42 + j(0.05), (s * PI) / 2 + j(0.25), 0] }), old());
      heap(x + s * 0.95, z, 20, 0.62, (s * PI) / 2, 0.2);
    } else if (fate < 0.94) {
      heap(x + s * 0.2, z, 34, 0.7, PI / 2 + j(0.4), 0.42);
      if (r() < 0.6) litter.put(`wreck${Math.floor(r() * 3)}`, { at: [x + s * 0.7, 0, z + j(0.5)], turn: [0, r() * 6, 0] }, old());
    }
    if (s > 0) solid(mid(l) - 0.6, mid(l) + 0.6, z - 1.15, z + 1.15, 1.3);
  }
  // rifles set against the columns, forgotten there
  for (const [i, k, n] of [[12, 0, 3], [13, 1, 5], [12, 2, 4], [14, 0, 2], [13, 3, 6], [11, 2, 2], [10, 1, 3]] as const)
    for (let q = 0; q < n; ++q) {
      const a = 0.6 + q * 0.42 + j(0.12);
      near.put('rifle', matrix({ at: [columnsX[i] + Math.sin(a) * 0.36, 0.004, row(k) + Math.cos(a) * 0.36], turn: [0, a, 0] }).multiply(matrix({ turn: [-0.24 - r() * 0.04, 0, j(0.06)] })).multiply(matrix({ turn: [0, PI + j(0.8), 0] })), old());
    }
  heap(7.75, -10.4, 26, 0.75, 0.5, 0.26);
  heap(3.6, -15.2, 14, 0.6, 1.1, 0.12);
  heap(8.1, -20.4, 40, 0.9, 1.4, 0.5);
  heap(13.0, -8.9, 30, 0.8, -0.3, 0.36);
  for (const [x, z] of [[7.75, -10.4], [8.1, -20.4], [13, -8.9]]) solid(x - 0.6, x + 0.6, z - 0.5, z + 0.5, 0.4);

  // --- Field guns, pushed in as they came
  const guns: [number, number, number, string, number?][] = [
    [-5.0, -8.0, 1.32, 'gun'], [-5.7, -13.1, 1.78, 'gun', 1], [-4.95, -18.7, 1.16, 'gun'], [-5.6, -23.9, -1.32, 'gun'], [-5.2, -29.1, 1.66, 'gun'],
    [-10.5, -7.5, 2.02, 'gun'], [-10.7, -13.9, 1.12, 'gunb'], [-10.3, -18.4, -1.72, 'gun'], [-11.1, -24.2, 1.5, 'gun', 1], [-10.2, -29.6, 0.86, 'gun'],
  ];
  for (const [x, z, t, kind, cover] of guns) {
    const m = kind === 'gunb' ? matrix({ at: [x, 0, z], turn: [0.02, t, 0] }).multiply(matrix({ at: [0, 0.03, 0], turn: [0, 0, -0.4] })).multiply(matrix({ at: [0.0, -0.3, 0] })) : matrix({ at: [x, 0, z], turn: [j(0.02), t, j(0.012)] });
    near.put(kind, m, old());
    if (cover) near.put('overgun', matrix({ at: [x, 0.02, z], turn: [0, t, 0] }), 0x8d8468);
    solidTurned(x, z, 1.85, 3.7, t, 1.4);
  }
  // the wheel that came off, barrels on battens, spare wheels against the columns
  near.put('wheel', { at: [-9.0, 0.07, -15.4], turn: [0, 0.4, PI / 2 - 0.06] }).put('chest', { at: [-11.35, 0, -14.5], turn: [0, 0.5, 0] }, 0x9a8a70);
  for (const [i, k, a] of [[11, 1, 0.5], [10, 2, 2.4], [9, 0, 1.2], [10, 4, -0.7]] as const) near.put('wheel', matrix({ at: [columnsX[i] + Math.cos(a) * 0.4, 0.63, row(k) - Math.sin(a) * 0.4], turn: [0, a, 0] }).multiply(matrix({ turn: [r() * 3, 0, 0.24] })), old());
  for (let i = 0; i < 5; ++i) near.put('tube', { at: [-8.0 + j(0.05) + (i % 3) * 0.31, i > 2 ? 0.24 : 0.07, -19.4 + j(0.25)], turn: [0, j(0.09), 0] }, old());
  for (const z of [-20.2, -18.6]) b.box(1.5, 0.07, 0.11, finish.timberIn, { at: [-7.7, 0.035, z], turn: [0, 0.05, 0], tint: 0x7d6a4e });
  solid(-8.4, -6.9, -20.0, -17.5, 0.5);
  near.put('chain', { at: [-3.5, 0, -10.2], turn: [0, 1, 0] }).put('chain', { at: [-8.6, 0, -9.9], turn: [0, 2.2, 0] }).put('coil', { at: [-3.4, 0, -21.6], turn: [0, 2, 0] }, 0xb0a48a).put('coil', { at: [-7.6, 0, -26.2], turn: [0, 4, 0], scale: 0.9 }, 0x9c9078);
  near.put('heapA', { at: [-7.9, 0, -11.9], turn: [0, 0.6, 0] }, 0x877d63).put('heapB', { at: [-3.1, 0, -16.5], turn: [0, 2.6, 0] }, 0x7b7358).put('heapB', { at: [2.35, 0, -7.4], turn: [0, 1.4, 0] }, 0x857c66);

  // --- Machine guns, thrown together in one corner
  for (let i = 0; i < 17; ++i) {
    const x = -mid(2) - 1.5 + (i % 3) * 1.45 + j(0.2),
      z = row(0) - 1.2 - Math.floor(i / 3) * 1.75 + j(0.25),
      way = r();
    if (way < 0.66) near.put('maxim', { at: [x, 0, z], turn: [0, PI / 2 + j(0.5) + (way < 0.12 ? PI : 0), 0] }, old());
    else near.put('maxim', matrix({ at: [x, 0.24, z], turn: [0, r() * 6, 0] }).multiply(matrix({ turn: [0, 0, way < 0.84 ? 1.42 : -1.5] })), old());
  }
  near.put('maxim', matrix({ at: [-mid(2) - 0.6, 0.47, row(0) - 5.1], turn: [0.1, 0.7, 0.18] }), old());
  solid(-mid(2) - 2.1, -mid(2) + 2, row(0) - 11.3, row(0) - 0.7, 0.8);

  // --- Chests, stacked as high as one reaches, by people who did not care
  const stack = (s: Stock, kind: 'chest' | 'crate', x: number, z: number, nx: number, ny: number, nz: number, turn = 0) => {
    const [w, h, d] = kind === 'chest' ? [1.29, 0.462, 0.56] : [0.87, 0.334, 0.44],
      m = matrix({ at: [x, 0, z], turn: [0, turn, 0] }),
      wood = new T.Color().setHSL(0.085, 0.16, 0.6 + r() * 0.2);
    for (let i = 0; i < nx; ++i) for (let q = 0; q < nz; ++q) {
      const top = Math.max(1, ny - Math.floor(r() * r() * 4));
      let dx = j(0.05),
        dz = j(0.04),
        t = j(0.05);
      for (let k = 0; k < top; ++k) {
        dx += j(0.03);
        dz += j(0.025);
        t += j(0.05);
        const last = k === top - 1,
          hidden = i > 0 && i < nx - 1 && q > 0 && q < nz - 1 && k < ny - 4,
          p = m.clone().multiply(matrix({ at: [(i - (nx - 1) / 2) * w + dx, k * h, (q - (nz - 1) / 2) * d + dz], turn: [0, t + (last && r() < 0.3 ? j(0.5) : 0) + (r() < 0.5 ? PI : 0), 0] }));
        if (hidden) continue;
        if (last && r() < 0.16) {
          s.put(kind === 'chest' ? 'chestopen' : 'tray', p, wood);
          if (r() < 0.6) s.put(kind === 'chest' ? 'chestlid' : 'lid', p.clone().multiply(matrix({ at: [0.1, h - 0.03, d * 0.5], turn: [0.9 + j(0.2), 0, 0] })), wood);
        } else s.put(kind, p, wood);
      }
    }
    solidTurned(x, z, nx * w, nz * d, turn, ny * h);
  };
  for (let l = 0; l < 4; ++l) for (let k = 5; k < 10; ++k) for (const s of [-1, 1]) {
    const x = s * mid(l) + j(0.25),
      z = row(k) - bayZ / 2 + j(0.2),
      f = r();
    if (f < 0.3) stack(deep, 'chest', x, z, 2, 3 + Math.floor(r() * 4), 5, j(0.08));
    else if (f < 0.6) stack(deep, 'crate', x, z, 3 + Math.floor(r() * 2), 3 + Math.floor(r() * 5), 5, j(0.1));
    else if (f < 0.76) (deep.put(pick(['pileA', 'pileB'] as const), { at: [x, 0, z], turn: [0, j(0.3) + (r() < 0.5 ? PI : 0), 0] }, pick([0x8a8064, 0x77704f, 0x959078])), solidTurned(x, z, 3.2, 2.4, 0, 1.5));
    else if (f < 0.88) {
      // one stack has come down
      for (let i = 0; i < 9; ++i) deep.put(r() < 0.5 ? 'crate' : 'tray', matrix({ at: [x + j(1.5), 0.18 + (i > 5 ? 0.2 : 0), z + j(1.1)], turn: [j(0.5), r() * 6, j(0.6)] }).multiply(matrix({ at: [0, -0.17, 0] })), old());
      deep.put('wreck2', { at: [x, 0, z + 1.1], turn: [0, r() * 6, 0] }, old()).put('wreck0', { at: [x - 1.2, 0, z - 0.7], turn: [0, r() * 6, 0] }, old());
      solid(x - 1.6, x + 1.6, z - 1.2, z + 1.2, 0.6);
    } else {
      for (let i = 0; i < 7; ++i) deep.put(pick(['barrel', 'barrelb', 'cask'] as const), { at: [x - 1.4 + (i % 3) * 0.8 + j(0.1), 0, z - 0.7 + Math.floor(i / 3) * 0.8 + j(0.1)], turn: [0, r() * 6, 0], scale: 0.85 }, 0xb8ab98);
      solid(x - 1.8, x + 1.2, z - 1.1, z + 1.3, 0.9);
    }
  }
  for (let l = 3; l < 6; ++l) for (let k = 0; k < 5; ++k) if (r() < 0.75) stack(deep, r() < 0.5 ? 'chest' : 'crate', -mid(l) + j(0.3), row(k) - 2.6, 2, 2 + Math.floor(r() * 5), 5, j(0.1));
  for (let l = 3; l < 5; ++l) for (let k = 0; k < 5; ++k) if (r() < 0.7) stack(deep, 'crate', mid(l) + j(0.3), row(k) - 2.6, 3, 2 + Math.floor(r() * 5), 5, j(0.12));
  // what the raiders have already carried to the door
  stack(near, 'chest', 4.7, -2.5, 1, 2, 3, 0.16);
  stack(near, 'chest', -4.4, -2.7, 1, 3, 2, -0.12);
  stack(near, 'crate', 7.7, -2.3, 3, 3, 2, 0.08);
  // opened on the floor, to see what is inside
  near.put('chestopen', { at: [1.75, 0, -5.5], turn: [0, 1.25, 0] }, 0xaa9c84).put('chestlid', { at: [2.42, 0.03, -4.6], turn: [0.03, 0.6, 0] }, 0xaa9c84);
  for (let i = 0; i < 6; ++i) near.put('rifle', lying(1.75 + j(0.05), 0.3 + i * 0.035, -5.5 + j(0.08), 1.25 + PI / 2 + j(0.04), 0), old());
  near.put('chest', { at: [-1.85, 0, -8.7], turn: [0, 1.8, 0] }, 0x9d8d74).put('crate', { at: [-1.9, 0.465, -8.6], turn: [0, 1.5, 0] }, 0xa89880);
  near.put('tray', { at: [2.1, 0, -11.6], turn: [0, 0.4, 0] }, 0xa09078).put('lid', matrix({ at: [1.65, 0.12, -11.1], turn: [-1.0, 0.5, 0] }), 0xa09078);
  solidTurned(1.75, -5.5, 1.25, 0.5, 1.25, 0.5);
  solidTurned(-1.85, -8.7, 1.25, 0.5, 1.8, 0.8);
  solid(1.7, 2.5, -11.85, -11.35, 0.4);

  // --- Heavy shells, some standing, some rolled away
  for (const [x0, z0, nx, nz] of [[-mid(3) - 1.6, -2.0, 14, 5], [mid(3) - 1.8, -2.0, 15, 5], [-36, -2.2, 20, 6], [34, -2.2, 20, 6]] as const) {
    for (let i = 0; i < nx; ++i) for (let q = 0; q < nz; ++q) {
      const f = r();
      if (f < 0.12) continue;
      near.put('shell', f < 0.9 ? { at: [x0 + i * 0.2 + j(0.02), 0.045, z0 - q * 0.2 + j(0.02)], turn: [0, r() * 6, 0] } : matrix({ at: [x0 + i * 0.2, 0.12, z0 - q * 0.2 - 0.1], turn: [PI / 2, r() * 6, 0] }), old());
    }
    for (let i = 0; i < 6; ++i) near.put('shell', matrix({ at: [x0 + r() * nx * 0.2, 0.078, z0 - nz * 0.2 - 0.25 - r() * 0.8], turn: [PI / 2, r() * 6, 0] }), old());
    b.box(nx * 0.2 + 0.2, 0.045, nz * 0.2 + 0.2, finish.boardsIn, { at: [x0 + (nx - 1) * 0.1, 0.022, z0 - (nz - 1) * 0.1], turn: [0, 0.01, 0], tint: 0x7d6a4e });
    solid(x0 - 0.2, x0 + nx * 0.2, z0 - nz * 0.2, z0 + 0.2, 0.7);
  }

  // --- The looms, half of them under sheets that slip
  for (let l = 5; l < 12; ++l) for (let q = 0; q < 20; ++q) {
    const x = mid(l) + j(0.06),
      z = row(0) - 1.3 - Math.floor(q / 2) * bayZ - (q % 2) * 2.55,
      f = r();
    if (z < -61 || (l === 11 && z < -28 && z > -36) || f < 0.05) continue;
    const t = q % 2 ? PI : 0;
    if (f < 0.44) deep.put('loom', { at: [x, 0, z], turn: [0, t, 0] }, old());
    else deep.put(f < 0.72 ? 'loomA' : 'loomB', { at: [x, 0, z], turn: [0, t + j(0.04), 0], scale: [1, 0.98 + r() * 0.12, 0.86] }, new T.Color().setHSL(0.11, 0.08 + r() * 0.1, 0.42 + r() * 0.2));
    solid(x - 1.35, x + 1.35, z - 0.95, z + 0.95, 1.4);
  }
  // --- Bales of cloth for uniforms, sacks and barrels at the other end
  for (let l = 6; l < 12; ++l) for (let k = 0; k < 10; ++k) {
    if (r() < 0.32 || (l === 11 && k > 3 && k < 7)) continue;
    const x = -mid(l) + j(0.3),
      z = row(k) - 2.6 + j(0.2),
      f = r();
    if (f < 0.3) deep.put(pick(['pileA', 'pileB', 'pileC'] as const), { at: [x, 0, z], turn: [0, r() * 6, 0] }, pick([0x8a8064, 0x77704f, 0x959078]));
    else if (f < 0.75)
      for (let i = 0; i < 11; ++i) {
        const h = i < 6 ? 0 : i < 10 ? 1 : 2,
          n = i < 6 ? i : i < 10 ? i - 6 : 0;
        if (r() < 0.12) continue;
        deep.put(`bale${Math.floor(r() * 3)}`, { at: [x - 1.05 + (n % 3) * 1.05 + (h ? 0.4 : 0) + j(0.08), h * 0.55, z - 0.4 + Math.floor(n / 3) * 0.78 + j(0.08)], turn: [j(0.03), j(0.12) + (r() < 0.5 ? PI : 0), j(0.03)] }, pick([0xd8ccb4, 0xb9ab8c, 0xa39678, 0x8f8a76]));
      }
    else for (let i = 0; i < 16; ++i) deep.put(`sack${Math.floor(r() * 4)}`, { at: [x - 0.9 + (i % 4) * 0.6 + j(0.06), Math.floor(i / 8) * 0.17, z - 0.3 + (Math.floor(i / 4) % 2) * 0.42 + j(0.05)], turn: [0, j(0.3) + (r() < 0.5 ? PI : 0), 0], scale: 1.15 }, 0xc2b498);
    solid(x - 1.6, x + 1.6, z - 1.1, z + 1.1, 1.2);
  }

  // --- The desk of the storekeeper beside the entrance, a bench where breech blocks were taken out
  const dm = matrix({ at: [-6.7, 0, -3.1], turn: [0, 0.32, 0] });
  near.put('desk', dm).put('chair', dm.clone().multiply(matrix({ at: [0.15, 0, -0.86], turn: [0, 0.5, 0] }))).put('chair', matrix({ at: [-5.1, 0.2, -4.35], turn: [0, 2.1, 0] }).multiply(matrix({ turn: [-1.5, 0, 0] })), 0xbfae9a);
  hang(b, c.lamps, [-7.22, 1.15, -2.78], 2.2, { room: 1, reach: 8 }, true);
  solidTurned(-6.7, -3.1, 1.6, 1.3, 0.32, 0.9);
  near.put('bench', { at: [-10.4, 0, -1.5], turn: [0, PI, 0] }, 0xb8a78e).put('crate', { at: [-12.3, 0, -1.6], turn: [0, 0.3, 0] }).put('tray', { at: [-8.7, 0, -1.55], turn: [0, 1.4, 0] }, 0x9f9076).put('bucket', { at: [-9.5, 0, -2.5], turn: [0, 2, 0] }).put('bucket', { at: [3.4, 0.17, -13.6], turn: [0.0, 1, 1.5] });
  for (let i = 0; i < 26; ++i) {
    const on = i < 9,
      x = on ? -11.2 + i * 0.13 + j(0.02) : -8.9 + j(0.26),
      z = on ? -1.42 + j(0.07) : -1.55 + j(0.13);
    b.within({ at: [x, on ? 0.97 : 0.1 + (i - 9) * 0.013, z], turn: [on ? 0 : j(0.8), j(0.6), on ? 0 : j(0.8)] }, () => {
      b.box(0.1, 0.19, 0.085, finish.gunSteel, {}, 0.012);
      b.lathe([[0, 0], [0.04, 0], [0.042, 0.006], [0.03, 0.01], [0, 0.01]], finish.gunSteel, { at: [0, 0.02, 0.042], turn: [PI / 2, 0, 0] }, 18);
      b.lathe([[0, 0], [0.006, 0], [0.006, 0.02], [0, 0.02]], finish.brass, { at: [0, 0.02, 0.05], turn: [PI / 2, 0, 0] }, 10);
      if (on) b.box(0.045, 0.07, 0.0015, finish.plain, { at: [0.012, -0.03, 0.047], turn: [0, 0, j(0.5)], tint: 0xc9bd9d });
    });
  }
  solid(-11.7, -8.3, -2.0, -0.9, 1);
  // a ladder left against the beam, tools, a barrow
  near.put('barrow', { at: [2.0, 0, -18.4], turn: [0, 2.7, 0] }).put('spade', matrix({ at: [2.35, 0, -10.95], turn: [0, 0.3, 0] }).multiply(matrix({ turn: [-0.2, 0, 0] })));
  solid(1.6, 2.5, -19.2, -17.6, 0.6);

  // The tally has reached the second rack. Two packing cases make a low
  // work surface here, with a portable light just above the rifle stocks.
  near.put('chest', { at: [7.03, 0, -10.52], turn: [0, -.19, 0] }, 0xa59575);
  near.put('chest', { at: [6.98, .464, -10.49], turn: [0, -.11, 0] }, 0x7d735f);
  solidTurned(7, -10.5, 1.3, .56, -.15, 1.36);
  hang(b, c.lamps, [6.747, 1.271, -10.48], 1.75, { reach: 6.7, flicker: .08, turn: .57 }, true);
  // The covers fit between the iron straps on the lid.
  const book = new Build('Tally book'), tally = new T.Group();
  book.box(.191, .009, .275, finish.leatherIn, { at: [0, .0045, 0], tint: 0x523d2b }, .003);
  book.box(.178, .008, .26, finish.plain, { at: [.002, .013, 0], tint: 0xbbab80 }, .001);
  const sheet = painted(.178, .26, (ctx, W, H) => {
    const r = random(28);
    ctx.fillStyle = '#d5c7a6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#4d302ac4';
    for (const x of [.093, .424, .653, .86]) ctx.fillRect(W * x, 0, 1.4, H);
    for (let j = 0; j < 20; ++j) {
      ctx.fillStyle = '#39404b80';
      const y = H * (.084 + j * .045);
      ctx.fillRect(0, y, W, 1.1);
      if (j > 13) continue;
      ctx.strokeStyle = '#352622c9';
      ctx.lineWidth = 2;
      for (const x of [.12, .463, .704]) {
        const n = Math.floor(r() * 5 + 1);
        for (let i = 0; i < n; ++i) {
          ctx.beginPath();
          ctx.moveTo(W * x + i * 7, y - 4);
          ctx.lineTo(W * x + i * 7 + r() * 5, y - 16 + r() * 3);
          ctx.stroke();
        }
      }
    }
  }, { px: 512, room: 1 });
  sheet.position.set(.002, .0174, 0);
  sheet.rotation.x = -PI / 2;
  sheet.layers.set(0);
  book.bar([-.065, .021, .016], [.052, .021, .084], .004, finish.timberIn, { tint: 0x8e5525 }, 6);
  book.bar([.052, .021, .084], [.066, .021, .092], .004, finish.plain, { tint: 0xc8aa72 }, 6, .0008);
  tally.add(book.finish({ reflect: false }), sheet);
  tally.position.set(7.16, .903, -10.46);
  tally.rotation.y = -.175;
  all.add(tally);

  // --- What lies on the floor
  const free = (x: number, z: number) => Math.abs(x) < 2.2 || (Math.abs(z + 31.5) < 2 && Math.abs(x) < 50) || Math.abs(Math.abs(x) - 7.86) < 1 || Math.abs(Math.abs(x) - 13.1) < 1;
  for (let i = 0; i < 330; ++i) {
    const x = j(i < 200 ? 15 : 34),
      z = -1.2 - r() * (i < 200 ? 32 : 58),
      f = r(),
      t = { at: [x, 0.002, z] as V3, turn: [0, r() * 6.28, 0] as V3 };
    if (!free(x, z) && f < 0.5) continue;
    if (f < 0.6) litter.put(`litter${Math.floor(r() * 3)}`, { ...t, scale: 0.7 + r() * 0.8 }, new T.Color().setHSL(0.1, 0.25, 0.32 + r() * 0.3));
    else if (f < 0.72) litter.put('papers', { ...t, scale: 0.8 + r() * 0.5 }, new T.Color().setHSL(0.11, 0.2, 0.4 + r() * 0.3));
    else if (f < 0.80) litter.put(`stone${Math.floor(r() * 5)}`, { ...t, scale: 0.3 + r() * 0.6 }, 0x9a938a);
    else if (f < 0.9) litter.put('brick', { ...t, turn: [j(0.1), r() * 6, r() < 0.2 ? PI / 2 : j(0.05)], scale: [0.4 + r() * 0.6, 1, 1] }, old());
    else if (f < 0.95) litter.put(`stave${pick([4, 5, 7, 9, 13, 17])}`, t, old());
    else litter.put(`wreck${Math.floor(r() * 3)}`, { ...t, scale: 0.6 + r() * 0.4 }, old());
  }
  for (const [x, z] of [[1.1, -4.4], [-1.2, -10.1], [4.0, -13.0], [2.0, -12.6], [-3.4, -6.3], [7.6, -15.7], [9.0, -11.5]]) litter.put('rounds', { at: [x, 0, z], turn: [0, r() * 6, 0] });
  for (const [x, z] of [[1.2, -6.3], [2.6, -11.0], [-2.3, -8.0], [7.2, -12.2], [3.3, -4.3], [12.4, -11]]) for (let i = 0; i < 3; ++i) litter.put('litter0', { at: [x + j(0.4), i * 0.012, z + j(0.4)], turn: [0, r() * 6, 0], scale: 0.9 }, 0xb7a988);
  for (const [x, z] of [[2.9, -8.9], [-3.2, -12.6], [6.9, -17.1], [-8.4, -22.4], [1.9, -24.5]]) litter.put('wreck0', { at: [x, 0, z], turn: [0, r() * 6, 0], scale: 0.85 }, old());
  // plaster and bricks fallen from the back of the front wall
  for (const x0 of [14.2, -20.8, 26.6, -33]) for (let i = 0; i < 26; ++i) {
    const a = r() * PI,
      q = r() * r() * 1.2;
    litter.put(r() < 0.6 ? 'brick' : `stone${Math.floor(r() * 5)}`, { at: [x0 + Math.cos(a) * q, 0.02 + (0.6 - q * 0.5) * 0.2 * r(), -0.95 - Math.sin(a) * q], turn: [j(0.5), r() * 6, j(0.5)], scale: 0.5 + r() * 0.6 }, old());
  }

  // --- Lanterns on the beams
  const lit: [number, number, number, number][] = [
    [0, 3.5, -3.4, 4.1], [0.3, 3.34, -13.4, 7.3], [0, 3.67, -26.4, 3.1], [-0.2, 3.5, -39.4, 6], [0, 3.5, -54.6, 4.5],
    [mid(1), 3.4, row(2) - 2.6, 6], [-mid(1) + 2.6, 3.4, row(1) - 2.6, 7], [-mid(3), 3.4, row(3) - 2.6, 5], [mid(3) + 2.6, 3.4, row(1) - 2.6, 5], [mid(6), 3.4, row(4), 6],
    [mid(9), 3.4, row(2) - 2.6, 5], [-mid(7), 3.4, row(2) - 2.6, 6], [-mid(10), 3.4, row(5) - 2.6, 5], [mid(4), 3.4, row(7) - 2.6, 5], [-mid(5), 3.4, row(8) - 2.6, 5],
  ];
  for (const [x, y, z, p] of lit) {
    b.bar([x, y, z], [x, 4.8, z], 0.006, finish.cord, {}, 5);
    hang(b, c.lamps, [x, y, z], p, { reach: 8 + p * 1.4, color: z < -20 ? 0xffc48a : 0xffcc98 }, true);
  }
  // Shafts and belts that drove the looms, under the beams; some belts hang loose
  for (const x of [columnsX[14], columnsX[17], columnsX[20]]) {
    b.bar([x + 0.34, 4.05, -1.2], [x + 0.34, 4.05, -61.5], 0.032, finish.steelIn, {}, 16);
    for (let k = 0; k < 11; ++k) {
      const z = columnsZ[k];
      b.box(0.34, 0.07, 0.09, finish.ironIn, { at: [x + 0.18, 4.05, z] }, 0.01);
      b.lathe([[0.05, -0.05], [0.07, -0.05], [0.075, -0.04], [0.075, 0.04], [0.07, 0.05], [0.05, 0.05]], finish.ironIn, { at: [x + 0.34, 4.05, z], turn: [PI / 2, 0, 0] }, 20);
      const w = z - 1.3;
      b.lathe([[0.27, -0.075], [0.298, -0.075], [0.303, 0], [0.298, 0.075], [0.27, 0.075], [0.265, 0], [0.27, -0.075]], finish.ironIn, { at: [x + 0.34, 4.05, w], turn: [PI / 2, 0, 0] }, 44);
      b.lathe([[0.03, -0.08], [0.06, -0.08], [0.06, 0.08], [0.03, 0.08]], finish.ironIn, { at: [x + 0.34, 4.05, w], turn: [PI / 2, 0, 0] }, 18);
      for (let i = 0; i < 6; ++i) b.within({ at: [x + 0.34, 4.05, w], turn: [0, 0, (i * PI) / 3] }, () => b.box(0.24, 0.035, 0.02, finish.ironIn, { at: [0.16, 0, 0] }));
      const f = r();
      if (f < 0.4) for (const s of [-1, 1]) b.bar([x + 0.34 + s * 0.3, 4.05, w], [x + 1.6 + s * 0.2, 0.62, w], 0.045, finish.leather, {}, 4, 0.004);
      else if (f < 0.6) b.bar([x + 0.64, 4.1, w], [x + 0.66 + j(0.1), 1.3 + r(), w + j(0.1)], 0.045, finish.leather, {}, 4, 0.004);
    }
  }
  const s2 = new T.Group(),
    sign = (m: T.Object3D, x: number, y: number, z: number, turn = 0, tilt = 0) => {
      m.position.set(x, y, z);
      m.rotation.set(0, turn, tilt);
      s2.add(m);
    };
  sign(board(0.9, 1.15, [['ORDERS FOR SENTRIES', 0.12], ['1. No person to enter without a pass.', 0.075], ['2. No lights near explosives.', 0.075], ['3. All doors sealed at sunset.', 0.075], ['4. Report broken seals at once.', 0.075], ['O.C. ORDNANCE', 0.09]], '#c9bfa2'), 3.3, 1.75, -0.79, PI, 0.02);
  for (let l = 0; l < 3; ++l) sign(board(0.62, 0.3, [[['7·65 MAUSER', '7·92 MAUSER', 'MARTINI-PEABODY'][l], 0.42], [`BAY ${l + 1}`, 0.34]], '#c9bfa2'), mid(l) + 0.03, 1.36 + l * 0.02, row(0) - 0.1, 0, [0.04, -0.09, 0.02][l]);
  const NEAR = near.crowds({ shell: { inside: true, far: [2, 6] }, rifle: { inside: true, far: [2.2, 8] } }),
    DEEP = deep.crowds({ loom: { inside: true, far: [4, 14] } });
  all.add(NEAR, DEEP, litter.crowds(), fibres(c.lamps), s2, b.finish({ reflect: false }));

  c.views.push((eye) => {
    if (!eye) {
      NEAR.visible = DEEP.visible = all.visible = true;
      return;
    }
    const { x, y, z } = eye.position;
    NEAR.visible = (z <= 9 && Math.abs(x) <= 60) || (z < 24 && Math.abs(x) < 24);
    DEEP.visible = z < 12;
    all.visible = z < 60 && y < 20 && Math.abs(x) < 90;
  });
  return all;
}
