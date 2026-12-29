// The yard and the quay as the depot used them. Armstrong, who inspected such a depot on the Golden Horn in 1921,
// describes stacks of heavy shells, ammunition wagons, rubbish and young grass in the yard, and sealed iron doors.
import * as T from 'three';
import { Build, ball, matrix, random, ring, sweep, type V3 } from '../render/kit.ts';
import { finish, material, patch } from '../render/materials.ts';
import { solid, solidTurned } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { barrel, brazier, coil, crate, draped, gun, lashed, sack, sentryBox, shell, wagon, wheel, many } from './arms.ts';
import { hang, painted, planks, roofOver, sash } from './parts.ts';
import { Smoke } from '../render/smoke.ts';
import { lorry, motorcycle, tender } from './vehicles.ts';

export const board = (w: number, h: number, lines: [string, number, string?][], ground = '#b9b19a', ink = '#1d1c19') =>
  painted(w, h, (c, W, H) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = ink;
    c.lineWidth = H * 0.018;
    c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const sum = lines.reduce((a, l) => a + l[1], 0);
    let y = (H * (1 - sum)) / 2;
    for (const [t, s, script] of lines) {
      const px = H * s * 0.78;
      c.fillStyle = ink;
      c.direction = script ? 'rtl' : 'ltr';
      c.font = script ? `${px}px "DecoType Naskh","Geeza Pro",serif` : `600 ${px}px "Gill Sans","Helvetica Neue",Arial,sans-serif`;
      const m = c.measureText(t).width;
      if (m > W * 0.86) c.font = c.font.replace(/[\d.]+px/, `${(px * W * 0.86) / m}px`);
      c.fillText(t, W / 2, y + H * s * 0.5);
      y += H * s;
    }
    // age
    const r = random(W + H);
    for (let i = 0; i < 260; ++i) {
      c.fillStyle = `rgba(60,42,26,${r() * 0.16})`;
      c.fillRect(r() * W, r() * H, r() * W * 0.02, r() * H * 0.12);
    }
  }, { px: 768 });

export function yard(c: Context) {
  const all = new T.Group(),
    b = new Build('Yard'),
    r = random(1920);
  const put = (g: T.Object3D, x: number, z: number, turn: number, w = 0, d = 0, h = 2.6) => {
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    if (w) solidTurned(x, z, w, d, turn, h);
    all.add(g);
    return g;
  };
  // vehicles
  const lit = put(lorry('W↑D 37146', true, true, 4), -8.6, 10.2, 1.06, 2.2, 6.6);
  put(lorry('W↑D 41208', false, false, 9), 31, 8.2, 1.62, 2.2, 6.6);
  put(tender('W↑D 11935'), 17.5, 13.4, -2.3, 1.9, 4.9, 2.1);
  const bike = put(motorcycle(), 22.1, 18.6, 0.35, 0.7, 1.9, 1.2);
  bike.rotation.z = 0.2;
  // the lorry that is being loaded shines on the quay
  lit.updateMatrixWorld();
  [-0.56, 0.56].forEach((x, i) => {
    const at = new T.Vector3(x, 1.24, 2.72).applyMatrix4(lit.matrixWorld),
      dir = new T.Vector3(0, -0.13, 1).normalize().transformDirection(lit.matrixWorld);
    c.spots[i].pos.set(at.x, at.y, at.z, 0);
    c.spots[i].dir.set(dir.x, dir.y, dir.z, 0.93);
    c.spots[i].col.set(1, 0.74, 0.44, 70);
  });
  const beam = new T.SpotLight(0xffbd74, 85, 48, 0.4, 0.75, 2),
    mid = new T.Vector3(0, 1.24, 2.75).applyMatrix4(lit.matrixWorld);
  beam.position.copy(mid);
  beam.target.position.copy(new T.Vector3(0, -0.4, 14).applyMatrix4(lit.matrixWorld));
  beam.castShadow = true;
  beam.shadow.mapSize.set(1024, 1024);
  beam.shadow.camera.near = 0.3;
  beam.shadow.camera.far = 48;
  beam.shadow.bias = -0.002;
  beam.shadow.normalBias = 0.04;
  beam.shadow.autoUpdate = false;
  beam.shadow.needsUpdate = true;
  beam.layers.enable(1);
  c.still.push(beam);
  all.add(beam, beam.target);
  c.lamps.add([mid.x, mid.y, mid.z], 0.6, { reach: 4, flicker: 0.02, color: 0xffd09a });

  // guns without breech blocks, and their wagons, in front of the twin hall
  const g1 = new Build('Field gun'),
    w1 = new Build('Wagon');
  gun(g1);
  wagon(w1);
  const guns = many(9, (i) => ({ at: [-24.5 - i * 3.1, 0, 8.6 + (i % 3) * 0.18], turn: [0, 0.06 * Math.sin(i * 3), 0] })),
    wagons = many(11, (i) => ({ at: [-58 - i * 3.0 - (i > 4 ? 6 : 0), 0, 13.4 + (i % 2) * 0.35], turn: [0, Math.PI + 0.05 * Math.sin(i * 2), 0] }));
  all.add(g1.instances(guns), w1.instances(wagons));
  for (let i = 0; i < 9; ++i) solid(-24.5 - i * 3.1 - 0.85, -24.5 - i * 3.1 + 0.85, 6.7, 10.5, 1.4);
  for (let i = 0; i < 11; ++i) solid(-58 - i * 3.0 - (i > 4 ? 6 : 0) - 0.85, -58 - i * 3.0 - (i > 4 ? 6 : 0) + 0.85, 10.5, 14.3, 1.4);

  // heavy shells in stacks
  const s15 = new Build('Shell'),
    lying: T.Matrix4[] = [];
  shell(s15, 0.15);
  for (const [x0, z0, n, rows, deep] of [[43, 8, 22, 5, 2], [50, 8.2, 26, 6, 2], [58.5, 7.8, 24, 5, 3], [46, 14.6, 20, 4, 2]] as const)
    for (let d = 0; d < deep; ++d) for (let k = 0; k < rows; ++k) for (let i = 0; i < n - k; ++i) lying.push(matrix({ at: [x0 + (i + k / 2) * 0.158 + (r() - 0.5) * 0.004, 0.13 + k * 0.137, z0 + d * 0.72 + (r() - 0.5) * 0.02], turn: [Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 46; ++i) lying.push(matrix({ at: [66 + (i % 10) * 0.21 + (r() - 0.5) * 0.05, 0.02, 8 + Math.floor(i / 10) * 0.23 + (r() - 0.5) * 0.05], turn: [0, r() * 6, 0] }));
  all.add(s15.instances(lying, { reflect: false }));
  for (const [x0, x1, z0, z1] of [[42.8, 47, 7.9, 9.5], [49.8, 54.6, 8.1, 9.7], [58.3, 62.6, 7.7, 10.2], [45.8, 49.4, 14.5, 16], [65.9, 68.2, 7.8, 9.2]]) {
    solid(x0, x1, z0, z1, 1.2);
    for (const z of [z0 + 0.2, z1 - 0.3]) b.box(x1 - x0 + 0.3, 0.09, 0.14, finish.timber, { at: [(x0 + x1) / 2, 0.02, z], tint: 0x6b5d49 });
  }

  // crates and sheeted goods on the way to the boat
  const long = new Build('Rifle chest'),
    small = new Build('Cartridge box'),
    L: T.Matrix4[] = [],
    S: T.Matrix4[] = [];
  crate(long, 1.36, 0.3, 0.44, 0xa58d67, false);
  crate(small, 0.52, 0.24, 0.32, 0x9c8763, false, false);
  const pile = (x: number, z: number, nx: number, ny: number, nz: number, turn = 0, big = true) => {
    const [w, h, d] = big ? [1.44, 0.315, 0.5] : [0.6, 0.255, 0.38],
      m = matrix({ at: [x, 0.02, z], turn: [0, turn, 0] });
    for (let k = 0; k < ny; ++k) for (let i = 0; i < nx; ++i) for (let j = 0; j < nz; ++j) {
      if (k === ny - 1 && r() < 0.34) continue;
      (big ? L : S).push(m.clone().multiply(matrix({ at: [(i - (nx - 1) / 2) * w + (r() - 0.5) * 0.04, k * h, (j - (nz - 1) / 2) * d + (r() - 0.5) * 0.03], turn: [0, (r() - 0.5) * 0.06, 0] })));
    }
    solidTurned(x, z, nx * w, nz * d, turn, ny * h);
  };
  pile(10.5, 29.6, 2, 3, 3, 0.05);
  pile(17.8, 30.2, 1, 2, 3, 0.4);
  pile(6.2, 30.4, 3, 3, 3, -0.1, false);
  pile(-13.5, 29.8, 2, 4, 4, 0.02);
  pile(-18.6, 28.4, 4, 4, 4, 0.1, false);
  pile(-4.9, 5.0, 1, 3, 2, 1.5);
  pile(5.2, 6.6, 2, 2, 2, 0.2, false);
  pile(28, 27.5, 2, 3, 3, -0.06);
  for (const [x, z, t] of [[13.4, 28.3, 0.7], [8.1, 27.6, 1.9], [2.4, 26.8, 0.2]] as const) L.push(matrix({ at: [x, 0.02, z], turn: [0, t, 0] }));
  all.add(long.instances(L), small.instances(S));
  for (const [x, z, w, d, h, t, k] of [[-30, 27.2, 4.4, 2.6, 1.5, 0.04, 0x5a563d], [-38.5, 27.6, 3.2, 2.4, 1.2, -0.08, 0x6d6448], [37, 26.6, 4.8, 2.8, 1.7, 0.03, 0x504f3a], [56, 25.6, 3.4, 3.0, 1.3, 0.1, 0x6d6448], [-52, 26.4, 5.2, 2.6, 1.9, 0, 0x5a563d]] as const) {
    b.within({ at: [x, 0, z], turn: [0, t, 0] }, () => {
      draped(b, w, d, h, finish.cloth, k, r);
      lashed(b, w, d, h, 4);
      for (const s of [-1, 1]) b.box(w, 0.1, 0.14, finish.timber, { at: [0, 0.03, s * d * 0.36], tint: 0x6b5d49 });
    });
    solidTurned(x, z, w, d, t, h);
  }
  // barrels, sacks, ropes
  const B = new Build('Barrel');
  barrel(B);
  const barrels: [number, number][] = [[24.2, 29.8], [24.8, 30.3], [24.9, 29.5], [-24, 30.4], [-23.4, 30.9], [70, 26], [70.7, 26.3], [70.3, 25.4], [-9, 4.2], [-9.6, 3.6]];
  all.add(B.instances(barrels.map(([x, z]) => matrix({ at: [x, 0.02, z], turn: [0, r() * 6, 0] }))));
  for (const [x, z] of barrels) solid(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0.9);
  for (const [x, z] of [[20.3, 31.3], [-6.4, 31.2], [58, 31.2]] as const) coil(b, 0.36, [x, 0.03, z], 5);
  // sandbags around the post at the gate
  const bags = (x0: number, z0: number, x1: number, z1: number, rows: number) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.5),
      t = -Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k < rows; ++k) for (let i = 0; i < n - (k % 2); ++i) {
      const f = (i + 0.5 + (k % 2) * 0.5) / n;
      for (const o of [-0.16, 0.16]) sack(b, r, 0.54, { at: [x0 + (x1 - x0) * f + Math.sin(t) * o, k * 0.165, z0 + (z1 - z0) * f + Math.cos(t) * o], turn: [0, t + (r() - 0.5) * 0.12, 0] });
    }
    solidTurned((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.7, t, rows * 0.165);
  };
  bags(10.6, 4.6, 13.8, 4.6, 6);
  bags(13.9, 4.8, 13.9, 2.2, 6);
  bags(4.6, 3.6, 7.4, 4.1, 5);
  b.within({ at: [4.3, 0.02, 3.6], turn: [0, 0.12, 0] }, () => sentryBox(b));
  solid(3.8, 4.8, 3.1, 4.1, 2.4);

  // the guards' hut near the water, a stove inside
  const hx = 26,
    hz = 19.4;
  b.within({ at: [hx, 0, hz], turn: [0, -0.18, 0] }, () => {
    const t = 0x6f6a56;
    for (const [x, z, w, turn] of [[0, 1.6, 4.6, 0], [0, -1.6, 4.6, Math.PI], [2.3, 0, 3.2, Math.PI / 2], [-2.3, 0, 3.2, -Math.PI / 2]] as const)
      b.within({ at: [x, 0.15, z], turn: [0, turn, 0] }, () => {
        const door = turn === 0;
        if (door) {
          planks(b, -1.62, 0, 1.36, 2.3, 0, finish.boards, r, t);
          planks(b, 1.42, 0, 1.76, 2.3, 0, finish.boards, r, t);
          planks(b, -0.2, 2.0, 1.5, 0.3, 0, finish.boards, r, t);
          b.within({ at: [-0.92, 0, 0], turn: [0, -0.9, 0] }, () => planks(b, 0.45, 0.02, 0.88, 1.96, 0, finish.boards, r, 0x5d6350));
        } else {
          planks(b, -w / 4 - 0.22, 0, w / 2 - 0.44, 2.3, 0, finish.boards, r, t);
          planks(b, w / 4 + 0.22, 0, w / 2 - 0.44, 2.3, 0, finish.boards, r, t);
          planks(b, 0, 0, 0.9, 1.0, 0, finish.boards, r, t);
          planks(b, 0, 1.75, 0.9, 0.55, 0, finish.boards, r, t);
          sash(b, { x: 0, y: 1.0, top: 1.75, w: 0.86, rise: 0 }, 0, finish.timber, 0x57523f);
        }
      });
    b.box(4.7, 0.16, 3.3, finish.boards, { at: [0, 0.08, 0], tint: 0x6b6152 });
    roofOver(b, -2.7, 2.7, -2.0, 2.0, 2.5, 0.9, finish.sheet, { hip: 0, along: 'x', gable: { f: finish.boards, inset: 0.4, tint: t } });
    b.rod(0.06, 1.6, finish.iron, { at: [1.4, 2.5, -0.6] }, 10);
    b.lathe([[0.12, 0], [0.12, 0.02], [0.02, 0.12], [0, 0.12]], finish.iron, { at: [1.4, 4.12, -0.6] }, 12);
    // stove, table, bench
    b.lathe([[0, 0.12], [0.2, 0.12], [0.23, 0.2], [0.24, 0.7], [0.18, 0.78], [0.06, 0.82]], finish.iron, { at: [1.4, 0.15, -0.6] }, 16);
    b.box(0.2, 0.12, 0.02, finish.ember, { at: [1.4, 0.55, -0.355] });
    b.rod(0.055, 1.6, finish.iron, { at: [1.4, 0.95, -0.6] }, 10);
    b.box(1.2, 0.05, 0.7, finish.timber, { at: [-0.9, 0.92, -0.7], tint: 0x8c724d });
    for (const [x, z] of [[-1.4, -0.95], [-0.4, -0.95], [-1.4, -0.45], [-0.4, -0.45]]) b.box(0.06, 0.76, 0.06, finish.timber, { at: [x, 0.53, z], tint: 0x8c724d, uvTurn: true });
    b.box(1.5, 0.05, 0.3, finish.timber, { at: [-0.9, 0.58, 0.05], tint: 0x8c724d });
    b.lathe([[0, 0], [0.05, 0], [0.06, 0.06], [0.05, 0.12], [0.03, 0.14]], finish.brass, { at: [-0.7, 0.95, -0.7] }, 12);
  });
  solidTurned(hx, hz, 4.8, 3.4, -0.18, 3);
  hang(b, c.lamps, [hx - 0.1, 2.35, hz - 0.1], 4, { reach: 11, shadow: true });
  b.within({ at: [21.2, 0, 21.6] }, () => brazier(b));
  solid(20.9, 21.5, 21.3, 21.9, 0.9);
  c.lamps.add([21.2, 0.95, 21.6], 3.2, { color: 0xff6a24, flicker: 0.32, reach: 11 });
  b.within({ at: [20.2, 0, 22.4], turn: [0, 0.7, 0] }, () => { b.box(1.5, 0.06, 0.3, finish.timber, { at: [0, 0.44, 0], tint: 0x7d6a4e }); for (const x of [-0.6, 0.6]) b.box(0.06, 0.42, 0.28, finish.timber, { at: [x, 0.21, 0], tint: 0x7d6a4e }); });
  const smoke = new Smoke(46, { life: 12, size: 0.12, grow: 1.2, rise: 0.55, dark: 0.35, thick: 0.2 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  all.add(smoke.mesh);
  let beat = 0;
  c.ticks.push((_, dt) => {
    beat += dt * 3.6;
    if (beat < 1) return;
    beat = 0;
    if (Math.random() < 0.5) smoke.puff(hx + 1.27 + Math.random() * 0.05, 4.3, hz - 0.34, 0.8);
    else smoke.puff(21.2 + (Math.random() - 0.5) * 0.2, 0.95, 21.6, 0.2);
  });

  // lanterns on posts, and those the loaders put down
  const post = (x: number, z: number, h = 3.1, power = 6, o: Parameters<typeof hang>[4] = {}) => {
    b.box(0.13, h, 0.13, finish.timber, { at: [x, h / 2, z], tint: 0x5c5040, uvTurn: true });
    b.bar([x, h - 0.2, z], [x + 0.55, h - 0.12, z], 0.02, finish.iron);
    b.bar([x, h - 0.7, z], [x + 0.4, h - 0.16, z], 0.012, finish.iron);
    solid(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 3);
    hang(b, c.lamps, [x + 0.5, h - 0.13, z], power, o);
  };
  post(8.2, 31.6, 3.1, 7, { shadow: true, reach: 20 });
  post(-22, 31.4, 3.1, 5);
  post(40, 30.6, 3.1, 5);
  post(-62, 30.6, 3.1, 4.5);
  post(-108, 29.6, 3.1, 4.5);
  post(-162, 28.6, 3.1, 4.5);
  post(64, 14.2, 3.1, 4.5);
  hang(b, c.lamps, [11.2, 1.38, 29.4], 2.4, { reach: 9 });
  hang(b, c.lamps, [-13.2, 1.66, 29.6], 2.4, { reach: 9 });
  hang(b, c.lamps, [-123.8, 3.5, 2.1], 4, { reach: 12 });
  b.bar([-123.8, 3.62, 1.5], [-123.8, 3.52, 2.12], 0.014, finish.iron);

  // hand cart, wheelbarrow, sheerlegs crane at the edge
  b.within({ at: [3.6, 0, 21.2], turn: [0, 0.45, 0] }, () => {
    for (const s of [-1, 1]) wheel(b, 0.5, [s * 0.62, 0.5, 0], { tint: 0x6d5a3e, spokes: 10 });
    b.bar([-0.62, 0.5, 0], [0.62, 0.5, 0], 0.03, finish.iron);
    b.box(1.0, 0.05, 2.1, finish.boards, { at: [0, 0.62, 0], turn: [0.06, 0, 0], tint: 0x8d7a5b });
    for (const s of [-1, 1]) b.bar([s * 0.42, 0.55, -1.0], [s * 0.36, 0.78, 2.1], 0.03, finish.timber, { tint: 0x7d6a4e }, 7);
    b.bar([-0.36, 0.78, 2.05], [0.36, 0.78, 2.05], 0.022, finish.timber, { tint: 0x7d6a4e }, 7);
    for (const z of [-0.5, 0.1]) b.within({ at: [0, 0.68, z] }, () => crate(b, 0.9, 0.28, 0.5, 0xa58d67, false));
  });
  solidTurned(3.6, 21.2, 1.4, 2.4, 0.45, 1.1);
  b.within({ at: [-2.6, 0, 31.5] }, () => {
    for (const s of [-1, 1]) b.bar([s * 1.1, 0, 0], [0, 5.4, 1.6], 0.09, finish.timber, { tint: 0x6b5a40 }, 9);
    b.bar([0, 0, -3.6], [0, 5.4, 1.6], 0.08, finish.timber, { tint: 0x6b5a40 }, 9);
    b.lathe([[0.06, -0.12], [0.16, -0.1], [0.16, 0.1], [0.06, 0.12]], finish.iron, { at: [0, 5.1, 1.62], turn: [0, 0, Math.PI / 2] }, 14);
    for (const x of [-0.05, 0.05]) b.bar([x, 5.05, 1.7], [x, 2.2, 1.75], 0.012, finish.cord, { tint: 0x5b4c36 }, 5);
    b.add(ring(0.07, 0.018, 14, 6, 4.6), finish.iron, { at: [0, 2.1, 1.75] });
    b.bar([0, 5.05, 1.5], [0, 0.7, -2.6], 0.012, finish.cord, { tint: 0x5b4c36 }, 5);
    b.bar([-0.4, 0.75, -2.7], [0.4, 0.75, -2.7], 0.11, finish.timber, { tint: 0x57462f }, 14);
  });
  solid(-3.8, -3.5, 31.3, 31.7, 3);
  solid(-1.7, -1.4, 31.3, 31.7, 3);

  // fence of leaning posts and wire, as in the photograph
  const line: V3[] = [];
  for (let x = -200; x < -5; x += 4.6) {
    if (x > -96 && x < -88) continue;
    const lx = (r() - 0.5) * 0.24,
      z = 18.3 + (r() - 0.5) * 0.3,
      h = 1.25 + r() * 0.25;
    b.bar([x, -0.1, z], [x + lx, h, z + (r() - 0.5) * 0.2], 0.055, finish.bark, { tint: 0x9a8f7d }, 7);
    line.push([x + lx * 0.8, h - 0.12, z]);
  }
  for (const drop of [0, 0.38, 0.76]) for (let i = 0; i + 1 < line.length; ++i) {
    const a = line[i],
      q = line[i + 1];
    if (q[0] - a[0] > 6) continue;
    b.add(sweep([[a[0], a[1] - drop, a[2]], [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2 - drop - 0.07 - r() * 0.06, (a[2] + q[2]) / 2], [q[0], q[1] - drop, q[2]]], 0.006, 4, 6), finish.cord, { tint: 0x3a2a20 });
  }
  // concertina wire on both sides of the road
  for (const [x0, x1, z] of [[34, 62, 19.6], [-20, -7.5, 19.2]] as const) {
    const pts: V3[] = [];
    for (let i = 0; i <= (x1 - x0) * 34; ++i) {
      const a = i * 0.42,
        q = 0.38 + Math.sin(i * 0.11) * 0.05;
      pts.push([x0 + i / 34, 0.42 + Math.sin(a) * q, z + Math.cos(a) * q * 0.8]);
    }
    b.add(sweep(pts, 0.0055, 3, pts.length), finish.cord, { tint: 0x5b5450 });
    for (let x = x0; x <= x1; x += 3.4) b.bar([x, 0, z], [x, 1.1, z], 0.02, finish.iron, {}, 5);
    solid(x0, x1, z - 0.3, z + 0.3, 0.9);
  }
  // rubbish: broken wheels, planks, iron, coal
  for (let i = 0; i < 26; ++i) {
    const x = -110 + r() * 180,
      z = 2 + r() * 2.4;
    if (Math.abs(x) < 12 || (x < -72 && z < 7)) continue;
    b.box(0.16 + r() * 0.1, 0.03, 1 + r() * 1.6, finish.boards, { at: [x, 0.03 + r() * 0.05, z], turn: [r() * 0.05, r() * 6, 0], tint: 0x8d8069 });
  }
  wheel(b, 0.65, [36.4, 0.62, 0.5], { tilt: 0.2, tint: 0x5b5a48 });
  wheel(b, 0.5, [38, 0.08, 2.2], { tilt: Math.PI / 2 - 0.1, tint: 0x6d5a3e });
  const heap = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    hp = heap.attributes.position as T.BufferAttribute;
  for (let i = 0; i < hp.count; ++i) {
    const k = 1 + Math.sin(hp.getX(i) * 9) * 0.06 + Math.sin(hp.getZ(i) * 11 + hp.getY(i) * 7) * 0.06;
    hp.setXYZ(i, hp.getX(i) * k, hp.getY(i) * k, hp.getZ(i) * k);
  }
  heap.computeVertexNormals();
  b.add(heap, finish.coal, { at: [-66, -0.1, 3.2], scale: [3.4, 1.7, 2.4] });
  for (let i = 0; i < 160; ++i) {
    const a = r() * 6.28,
      q = 2.2 + r() * 1.8;
    b.add(new T.IcosahedronGeometry(0.05 + r() * 0.09, 0), finish.coal, { at: [-66 + Math.cos(a) * q, 0.03, 3.2 + Math.sin(a) * q * 0.7], turn: [r() * 3, r() * 3, 0] });
  }
  solid(-69, -63, 1.2, 5.4, 1.5);

  // notices
  const sign = (m: T.Object3D, x: number, y: number, z: number, turn: number, w: number, h: number, legs = true) => {
    m.position.set(x, y, z);
    m.rotation.y = turn;
    all.add(m);
    b.within({ at: [x, y, z], turn: [0, turn, 0] }, () => {
      b.box(w + 0.03, h + 0.03, 0.03, finish.timber, { at: [0, 0, -0.018], tint: 0x6b5d49 });
      if (legs) for (const s of [-1, 1]) b.box(0.08, y + h / 2 + 0.1, 0.08, finish.timber, { at: [s * w * 0.36, (-y - h / 2 + 0.1) / 2 + h / 2 - 0.05, -0.07], tint: 0x6b5d49, uvTurn: true });
    });
  };
  sign(board(1.7, 1.05, [['ALLIED ORDNANCE DEPOT', 0.2], ['OUT OF BOUNDS', 0.26], ['دخول ممنوعدر', 0.34, 'o']]), 7.6, 1.65, 17.4, 0.12, 1.7, 1.05);
  sign(board(1.5, 0.5, [['دخول ممنوعدر', 0.7, 'o']]), -14, 1.5, 18.2, -0.08, 1.5, 0.5);
  sign(board(1.1, 0.55, [['No. 3 STORE', 0.36], ['GUN PARTS', 0.3]], '#58604f', '#d6cfb8'), -92.1, 4.3, 6.1, 0, 1.1, 0.55, false);
  sign(board(3.4, 0.62, [['فسخانهٔ عامره', 0.8, 'o']], '#23302b', '#d3b369'), -123.8, 4.05, 1.58, 0, 3.4, 0.62, false);

  all.add(b.finish(), grass(c));
  return all;
}
// Tufts of rough grass, bending in the wind
function grass(c: Context) {
  const r = random(77),
    blade: number[] = [],
    nor: number[] = [],
    uv: number[] = [];
  for (let i = 0; i < 9; ++i) {
    const a = r() * 6.28,
      q = r() * 0.09,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      h = 0.1 + r() * 0.2,
      lean = 0.03 + r() * 0.12,
      w = 0.006 + r() * 0.004,
      t = r() * 6.28,
      cx = Math.cos(t) * w,
      cz = Math.sin(t) * w,
      m: V3 = [x + Math.cos(a) * lean * 0.35, h * 0.6, z + Math.sin(a) * lean * 0.35],
      e: V3 = [x + Math.cos(a) * lean, h, z + Math.sin(a) * lean];
    blade.push(x - cx, 0, z - cz, x + cx, 0, z + cz, m[0] + cx * 0.7, m[1], m[2] + cz * 0.7, x - cx, 0, z - cz, m[0] + cx * 0.7, m[1], m[2] + cz * 0.7, m[0] - cx * 0.7, m[1], m[2] - cz * 0.7, m[0] - cx * 0.7, m[1], m[2] - cz * 0.7, m[0] + cx * 0.7, m[1], m[2] + cz * 0.7, ...e);
    for (let k = 0; k < 9; ++k) (nor.push(0, 1, 0), uv.push(0, 0));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(blade, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  const m = patch(new T.MeshStandardMaterial({ color: 0x5f6233, roughness: 0.95, side: T.DoubleSide }), {
    wet: 0.4,
    key: 'grass',
    vertex: '{float k=position.y*position.y*6.;vec2 q=instanceMatrix[3].xz;transformed.xz+=(uWind*.16+.03)*k*(1.+.7*sin(uTime*2.3+q.x*.8+q.y*.6));}',
    colour: 'diffuseColor.rgb*=mix(.35,1.25,smoothstep(0.,.25,vWP.y));',
  });
  const at: T.Matrix4[] = [],
    tint: T.Color[] = [];
  for (let i = 0; i < 26000; ++i) {
    const x = -213 + r() * 296,
      edge = r() < 0.3,
      z = edge ? 1.9 + r() * 2 : 3.6 + r() * 15.6;
    if (Math.abs(x) < 5.2) continue;
    const lush = Math.sin(x * 0.35 + Math.sin(z * 0.6) * 1.4) + Math.sin(z * 0.9 + x * 0.12) * 0.8 + (z > 17 ? 0.8 : 0);
    if (lush < 0.25 + r() * 0.9) continue;
    if (x < -72.5 && x > -112.5 && z < 6.4) continue;
    at.push(matrix({ at: [x, -0.02, z], turn: [0, r() * 6.28, 0], scale: 0.7 + r() * 1.1 }));
    tint.push(new T.Color().setHSL(0.13 + r() * 0.1, 0.35, 0.42 + r() * 0.25));
  }
  const mesh = new T.InstancedMesh(g, m, at.length);
  at.forEach((q, i) => (mesh.setMatrixAt(i, q), mesh.setColorAt(i, tint[i])));
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  void c;
  void material;
  void ball;
  return mesh;
}
