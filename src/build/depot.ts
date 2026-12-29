// Inside the weaving hall: racks of rifles, field guns, machine guns, shells and chests under the iron columns,
// and at the far end the looms of the factory, silent under their sheets.
import * as T from 'three';
import { Build, ball, matrix, random, ring, type V3 } from '../render/kit.ts';
import { finish, patch, shared } from '../render/materials.ts';
import { solid, solidTurned } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { crate, draped, gun, lashed, many, maxim, rifle, rifleRack, shell } from './arms.ts';
import { hang } from './parts.ts';
import { bayX, bayZ, columnsX, columnsZ } from './hall.ts';
import { board } from './yard.ts';

export function depot(c: Context) {
  const all = new T.Group(),
    near = new T.Group(),
    deep = new T.Group(),
    b = new Build('Depot'),
    r = random(1921),
    quiet = { reflect: false };
  all.add(near, deep);
  const row = (i: number) => columnsZ[i],
    mid = (i: number) => 2.62 + bayX * (i + 0.5);

  // Rifles: three double lines of racks to the right of the nave
  const arm = new Build('Rifle'),
    rack = new Build('Rack'),
    arms: T.Matrix4[] = [],
    racks: T.Matrix4[] = [],
    n = 18,
    long = n * 0.115 + 0.1;
  rifle(arm);
  rifleRack(rack, n);
  for (let l = 0; l < 3; ++l) for (let k = 0; k < 5; ++k) for (let q = 0; q < 2; ++q) for (const s of [-1, 1]) {
    const z = row(k) - 1.42 - q * 2.36,
      m = matrix({ at: [mid(l) + s * 0.2, 0, z], turn: [0, (s * Math.PI) / 2, 0] });
    racks.push(m);
    for (let i = 0; i < n; ++i) {
      if (r() < 0.07) continue;
      arms.push(m.clone().multiply(matrix({ at: [(i - (n - 1) / 2) * 0.115, 0.12, 0.05 + r() * 0.012], turn: [-0.11 - r() * 0.02, (r() - 0.5) * 0.3, (r() - 0.5) * 0.03] })));
    }
    if (s > 0) solid(mid(l) - 0.55, mid(l) + 0.55, z - long / 2, z + long / 2, 1.3);
  }
  near.add(arm.instances(arms, quiet), rack.instances(racks, quiet));

  // Field guns in two lines to the left
  const g = new Build('Gun');
  gun(g, true);
  const guns = many(10, (i) => ({ at: [-mid(i < 5 ? 0 : 1) - 0.1, 0, row(i % 5) - 2.7] as V3, turn: [0, Math.PI / 2 + (r() - 0.5) * 0.05, 0] as V3 }));
  all.add(g.instances(guns, quiet));
  for (let i = 0; i < 10; ++i) solid(-mid(i < 5 ? 0 : 1) - 1.9, -mid(i < 5 ? 0 : 1) + 1.7, row(i % 5) - 3.6, row(i % 5) - 1.8, 1.4);

  // Machine guns on battens
  const mg = new Build('MG 08');
  maxim(mg);
  near.add(mg.instances(many(16, (i) => ({ at: [-mid(2) - 0.9 + (i % 2) * 1.9, 0.1, row(0) - 1 - Math.floor(i / 2) * 1.45] as V3, turn: [0, Math.PI / 2 + (r() - 0.5) * 0.06, 0] as V3 })), quiet));
  for (const x of [-mid(2) - 1.35, -mid(2) - 0.4, -mid(2) + 0.55, -mid(2) + 1.5]) b.box(0.12, 0.1, 12.4, finish.timberIn, { at: [x, 0.05, row(0) - 6.1], tint: 0x7d6a4e });
  solid(-mid(2) - 1.9, -mid(2) + 1.9, row(0) - 12.2, row(0) - 0.4, 0.8);

  // Chests of rifles and cartridges, stacked as high as a man reaches
  const long1 = new Build('Chest'),
    small = new Build('Box'),
    L: T.Matrix4[] = [],
    S: T.Matrix4[] = [];
  crate(long1, 1.36, 0.3, 0.44, 0x9b8560);
  crate(small, 0.52, 0.24, 0.32, 0x93805d, true, false);
  const pile = (x: number, z: number, nx: number, ny: number, nz: number, big = true, turn = 0) => {
    const [w, h, d] = big ? [1.42, 0.316, 0.49] : [0.58, 0.256, 0.37],
      m = matrix({ at: [x, 0, z], turn: [0, turn, 0] });
    for (let k = 0; k < ny; ++k) for (let i = 0; i < nx; ++i) for (let j = 0; j < nz; ++j) {
      if (k >= ny - 2 && r() < 0.28 * (k - ny + 3)) continue;
      // hidden boxes in the middle are not made
      if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1 && k < ny - 3) continue;
      (big ? L : S).push(m.clone().multiply(matrix({ at: [(i - (nx - 1) / 2) * w + (r() - 0.5) * 0.05, k * h, (j - (nz - 1) / 2) * d + (r() - 0.5) * 0.04], turn: [0, (r() - 0.5) * 0.07, 0] })));
    }
    solidTurned(x, z, nx * w, nz * d, turn, ny * h);
  };
  for (let l = 0; l < 4; ++l) for (let k = 5; k < 10; ++k) {
    const z = row(k) - bayZ / 2;
    if (r() < 0.82) pile(mid(l), z, 2, 5 + Math.floor(r() * 5), 6);
    if (r() < 0.82) pile(-mid(l), z, 5, 5 + Math.floor(r() * 5), 8, false);
  }
  for (let l = 3; l < 6; ++l) for (let k = 0; k < 5; ++k) if (r() < 0.75) pile(-mid(l), row(k) - 2.6, r() < 0.5 ? 2 : 1, 4 + Math.floor(r() * 6), 6);
  for (let l = 3; l < 5; ++l) for (let k = 0; k < 5; ++k) if (r() < 0.7) pile(mid(l), row(k) - 2.6, 5, 4 + Math.floor(r() * 5), 7, false);
  // what the raiders have already carried to the door
  pile(4.7, -2.6, 1, 3, 3, true, 0.1);
  pile(-4.4, -2.9, 2, 3, 3, true, -0.05);
  pile(7.6, -2.4, 4, 4, 3, false, 0.06);
  L.push(matrix({ at: [1.4, 0, -4.4], turn: [0, 1.2, 0] }), matrix({ at: [-1.5, 0, -7.6], turn: [0, 1.75, 0] }));
  // four blocks, so those behind the camera are not drawn
  const part = (list: T.Matrix4[], f: (m: T.Matrix4[]) => T.Object3D) => {
    const q: T.Matrix4[][] = [[], [], [], []];
    for (const m of list) q[(m.elements[12] > 0 ? 1 : 0) + (m.elements[14] < -30 ? 2 : 0)].push(m);
    for (const m of q) deep.add(f(m));
  };
  part(L, (m) => long1.instances(m, quiet));
  part(S, (m) => small.instances(m, quiet));

  // Heavy shells on end
  const s1 = new Build('Shell'),
    P: T.Matrix4[] = [];
  shell(s1, 0.15);
  for (const [x0, z0, nx, nz] of [[-mid(3) - 1.6, -2.0, 16, 4], [mid(3) - 1.8, -2.0, 18, 4], [-36, -2.2, 24, 5], [34, -2.2, 24, 5]] as const) {
    for (let i = 0; i < nx; ++i) for (let j = 0; j < nz; ++j) if (r() > 0.05) P.push(matrix({ at: [x0 + i * 0.19 + (r() - 0.5) * 0.02, 0.05, z0 - j * 0.19 + (r() - 0.5) * 0.02], turn: [0, r() * 6, 0] }));
    b.box(nx * 0.19 + 0.2, 0.05, nz * 0.19 + 0.2, finish.boardsIn, { at: [x0 + (nx - 1) * 0.095, 0.025, z0 - (nz - 1) * 0.095], tint: 0x7d6a4e });
    solid(x0 - 0.2, x0 + nx * 0.19, z0 - nz * 0.19, z0 + 0.2, 0.7);
  }
  all.add(s1.instances(P, quiet));

  // Looms under sheets, two forms repeated
  for (const [k, seed] of [[0, 5], [1, 8]] as const) {
    const loom = new Build('Loom'),
      q = random(seed),
      at: T.Matrix4[] = [];
    draped(loom, 2.5, 1.7, 1.35 + k * 0.14, finish.clothIn, k ? 0x8d8776 : 0x9c9580, q, 0.8);
    lashed(loom, 2.5, 1.7, 1.35 + k * 0.14, 2);
    for (const x of [-1.1, 1.1]) for (const z of [-0.7, 0.7]) loom.box(0.09, 0.4, 0.09, finish.ironIn, { at: [x, 0.2, z] });
    for (let l = 5; l < 12; ++l) for (let j = 0; j < 20; ++j) if ((l + j) % 2 === k) {
      const x = mid(l),
        z = row(0) - 1.3 - Math.floor(j / 2) * bayZ - (j % 2) * 2.5;
      if (z < -61 || (l === 11 && z < -28 && z > -36)) continue;
      at.push(matrix({ at: [x, 0, z], turn: [0, (j % 3) * Math.PI, 0] }));
      solid(x - 1.35, x + 1.35, z - 0.95, z + 0.95, 1.4);
    }
    deep.add(loom.instances(at, quiet));
  }
  // Bales of cloth for uniforms at the other end
  for (let l = 6; l < 12; ++l) for (let k = 0; k < 10; ++k) {
    if (r() < 0.4 || (l === 11 && k > 3 && k < 7)) continue;
    const x = -mid(l),
      z = row(k) - 2.6,
      h = 1 + r() * 1.4;
    if (r() < 0.5) {
      b.within({ at: [x, 0, z], turn: [0, (r() - 0.5) * 0.1, 0] }, () => {
        draped(b, 3, 2.6, h, finish.clothIn, [0x6d6448, 0x5a563d, 0x7a7462][Math.floor(r() * 3)], r);
        lashed(b, 3, 2.6, h, 3);
      });
      solid(x - 1.6, x + 1.6, z - 1.4, z + 1.4, h);
    } else {
      for (let j = 0; j < 9; ++j) b.box(0.95, 0.5, 0.75, finish.sack, { at: [x - 1 + (j % 3), 0.26 + Math.floor(j / 6) * 0.51, z - 0.4 + (Math.floor(j / 3) % 2) * 0.8], turn: [0, (r() - 0.5) * 0.08, 0], tint: 0xb8a98a }, 0.08);
      solid(x - 1.5, x + 1.5, z - 0.8, z + 0.8, 1);
    }
  }

  // The desk of the storekeeper, beside the entrance
  b.within({ at: [-6.6, 0, -3.2], turn: [0, 0.35, 0] }, () => {
    const t = 0x7a5a38;
    b.box(1.5, 0.05, 0.8, finish.timberIn, { at: [0, 0.76, 0], tint: t }, 0.01);
    for (const x of [-0.68, 0.68]) for (const z of [-0.33, 0.33]) b.box(0.07, 0.74, 0.07, finish.timberIn, { at: [x, 0.37, z], tint: t, uvTurn: true });
    b.box(1.36, 0.12, 0.7, finish.timberIn, { at: [0, 0.68, 0], tint: t });
    b.box(0.34, 0.035, 0.46, finish.leather, { at: [0.05, 0.803, 0.05], turn: [0, 0.1, 0] });
    for (const s of [-1, 1]) b.box(0.3, 0.02, 0.42, finish.plain, { at: [-0.1 + s * 0.155, 0.83, 0.02], turn: [0, 0.1, s * -0.03], tint: 0xc9bd9d });
    b.rod(0.03, 0.05, finish.plain, { at: [0.36, 0.785, -0.2], tint: 0x101522 }, 10);
    b.box(0.2, 0.1, 0.14, finish.lead, { at: [0.52, 0.83, 0.14] }, 0.01);
    for (let i = 0; i < 9; ++i) b.lathe([[0, 0], [0.012, 0], [0.012, 0.004], [0, 0.004]], finish.lead, { at: [0.34 + r() * 0.12, 0.785, 0.2 + r() * 0.1] }, 8);
    b.within({ at: [0.1, 0, 0.85], turn: [0, 2.6, 0] }, () => {
      b.box(0.42, 0.035, 0.42, finish.timberIn, { at: [0, 0.45, 0], tint: t });
      for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) b.box(0.04, z < 0 ? 0.95 : 0.45, 0.04, finish.timberIn, { at: [x, z < 0 ? 0.475 : 0.225, z], tint: t, uvTurn: true });
      for (const y of [0.65, 0.85]) b.box(0.36, 0.07, 0.02, finish.timberIn, { at: [0, y, -0.18], tint: t });
    });
    hang(b, c.lamps, [-0.5, 1.16, -0.1], 0, {}, true).lit = false;
  });
  c.lamps.add([-7.05, 0.95, -3.1], 2.2, { room: 1, reach: 8 });
  solidTurned(-6.6, -3.0, 1.6, 1.4, 0.35, 0.9);
  // breech blocks with their labels, on shelves
  b.within({ at: [-10.2, 0, -1.25] }, () => {
    for (const x of [-1.5, 0, 1.5]) for (const z of [-0.22, 0.22]) b.box(0.07, 2, 0.07, finish.timberIn, { at: [x, 1, z], tint: 0x7d6a4e, uvTurn: true });
    for (const y of [0.3, 0.85, 1.4, 1.95]) {
      b.box(3.1, 0.04, 0.5, finish.boardsIn, { at: [0, y, 0], tint: 0x8d7a5b });
      if (y < 1.9) for (let i = 0; i < 11; ++i) {
        const x = -1.36 + i * 0.272;
        if (r() < 0.15) continue;
        b.box(0.17, 0.19, 0.2, finish.steelIn, { at: [x, y + 0.115, -0.03], turn: [0, (r() - 0.5) * 0.4, 0] }, 0.015);
        b.add(new T.CylinderGeometry(0.05, 0.05, 0.05, 14).rotateX(Math.PI / 2), finish.steelIn, { at: [x, y + 0.12, 0.09] });
        b.box(0.05, 0.08, 0.002, finish.plain, { at: [x + 0.03, y + 0.05, 0.13], turn: [0, 0, (r() - 0.5) * 0.4], tint: 0xc9bd9d });
      }
    }
  });
  solid(-11.8, -8.6, -1.6, -0.9, 2);

  // Lanterns on the beams
  const lit: [number, number, number, number, boolean?][] = [
    [0, 3.5, -3.4, 5.5], [0.3, 3.5, -13.4, 8, true], [0, 3.5, -26.4, 6], [-0.2, 3.5, -39.4, 6], [0, 3.5, -54.6, 5],
    [mid(1), 3.4, row(2) - 2.6, 6], [-mid(1) + 2.6, 3.4, row(1) - 2.6, 7, true], [-mid(3), 3.4, row(3) - 2.6, 5], [mid(3) + 2.6, 3.4, row(1) - 2.6, 5], [mid(6), 3.4, row(4), 6],
    [mid(9), 3.4, row(2) - 2.6, 5], [-mid(7), 3.4, row(2) - 2.6, 6], [-mid(10), 3.4, row(5) - 2.6, 5], [mid(4), 3.4, row(7) - 2.6, 5], [-mid(5), 3.4, row(8) - 2.6, 5],
  ];
  for (const [x, y, z, p, shadow] of lit) {
    b.bar([x, y, z], [x, 4.8, z], 0.006, finish.ironIn, {}, 4);
    hang(b, c.lamps, [x, y, z], p, { shadow, reach: 9 + p * 1.6 }, true);
  }
  // Shafts and belts that drove the looms, under the beams
  for (const x of [columnsX[14], columnsX[17], columnsX[20]]) {
    b.bar([x + 0.34, 4.05, -1.2], [x + 0.34, 4.05, -61.5], 0.032, finish.steelIn, {}, 10);
    for (let k = 0; k < 11; ++k) {
      b.box(0.34, 0.07, 0.09, finish.ironIn, { at: [x + 0.18, 4.05, columnsZ[k]] });
      b.add(new T.CylinderGeometry(0.3, 0.3, 0.14, 24, 1).rotateX(Math.PI / 2), finish.ironIn, { at: [x + 0.34, 4.05, columnsZ[k] - 1.3] });
      if (r() < 0.5) for (const s of [-1, 1]) b.bar([x + 0.34 + s * 0.3, 4.05, columnsZ[k] - 1.3], [x + 1.6 + s * 0.16, 1.5, columnsZ[k] - 1.3], 0.045, finish.leather, {}, 4, 0.004);
    }
  }
  // Straw and torn paper on the floor
  for (let i = 0; i < 420; ++i) {
    const x = (r() - 0.5) * 34,
      z = -1.5 - r() * 56;
    b.box(0.004, 0.003, 0.08 + r() * 0.16, finish.timberIn, { at: [x, 0.004 + r() * 0.004, z], turn: [0, r() * 6.28, 0], tint: 0xc2a565 });
    if (i % 9 === 0) b.box(0.15 + r() * 0.1, 0.002, 0.21, finish.plain, { at: [x * 0.3, 0.003, z * 0.5], turn: [0, r() * 6, 0], tint: 0xa79c80 });
  }
  const s2 = new T.Group(),
    sign = (m: T.Object3D, x: number, y: number, z: number, turn = 0) => {
      m.position.set(x, y, z);
      m.rotation.y = turn;
      s2.add(m);
    };
  sign(board(0.9, 1.15, [['ORDERS FOR SENTRIES', 0.12], ['1. No person to enter without a pass.', 0.075], ['2. No lights near explosives.', 0.075], ['3. All doors sealed at sunset.', 0.075], ['4. Report broken seals at once.', 0.075], ['O.C. ORDNANCE', 0.09]], '#c9bfa2'), 3.3, 1.75, -0.93, Math.PI);
  sign(board(0.8, 0.34, [['BREECH BLOCKS', 0.42], ['MISSING PARTS TO O.C.', 0.24]], '#58604f', '#d6cfb8'), -10.2, 2.25, -0.95, 0);
  for (let l = 0; l < 3; ++l) sign(board(0.62, 0.3, [[['7·65 MAUSER', '7·92 MAUSER', 'MARTINI-PEABODY'][l], 0.42], [`BAY ${l + 1}`, 0.34]], '#c9bfa2'), mid(l), 1.62, row(0) - 0.12, 0);
  all.add(s2, b.finish(quiet), letters());

  c.ticks.push(() => {
    const e = shared.camera.value.elements,
      far = e[14] > 9 || Math.abs(e[12]) > 60;
    near.visible = !far || (e[14] < 24 && Math.abs(e[12]) < 24);
    deep.visible = e[14] < 12;
    all.visible = e[14] < 60 && e[13] < 20;
  });
  void ball;
  void ring;
  return all;
}
// The name of the Belgian ironworks, cast into the box of every column
function letters() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 320;
  const x = c.getContext('2d')!;
  x.fillStyle = '#59645f';
  x.fillRect(0, 0, 128, 320);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  ['PROVIDENCE', 'MARCHIENNE', 'BELGIQUE'].forEach((t, i) => {
    x.font = `700 ${i === 2 ? 23 : 18}px "Helvetica Neue",Arial,sans-serif`;
    for (const [dx, col] of [[2, '#222826'], [-1.5, '#a3b0a9'], [0, '#6c7973']] as const) {
      x.fillStyle = col;
      x.fillText(t, 64 + dx, 104 + i * 56 + dx);
    }
  });
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const m = patch(new T.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0 }), { wet: 0, key: 'painted' }),
    at: T.Matrix4[] = [];
  for (const px of columnsX) for (const pz of columnsZ) for (const s of [0, 1]) at.push(matrix({ at: [px, 3.6, pz + (s ? -0.1415 : 0.1415)], turn: [0, s * Math.PI, 0] }));
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(0.22, 0.55), m, at.length);
  at.forEach((q, i) => mesh.setMatrixAt(i, q));
  mesh.computeBoundingSphere();
  mesh.receiveShadow = true;
  return mesh;
}
