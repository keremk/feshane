// The yard and the quay as the depot used them. Armstrong, who inspected such a depot on the Golden Horn in 1921,
// describes stacks of heavy shells, ammunition wagons, rubbish and young grass in the yard, and sealed iron doors.
// Nothing here has been put in order since the winter of 1918: it was driven in, dropped and left to the rain.
import * as T from 'three';
import { quality } from '../render/quality.ts';
import { Build, matrix, random, ring, sweep, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { Stock } from '../render/models.ts';
import { solid, solidTurned } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { hang, painted, planks, roofOver, sash } from './parts.ts';
import { Smoke } from '../render/smoke.ts';
import { brazierFire } from '../render/brazier.ts';
import { park, parked } from './vehicles.ts';
import { landing, windfall } from './landing.ts';
import { oilskin, shippingMarks } from './cargo.ts';
import { rut, soil } from './soil.ts';

export const board = (w: number, h: number, lines: [string, number, string?][], ground = '#aba18a', ink = '#26231f') =>
  painted(w, h, (c, W, H) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = ink;
    c.lineWidth = H * 0.012;
    c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const sum = lines.reduce((a, l) => a + l[1], 0);
    let y = (H * (1 - sum)) / 2;
    for (const [t, s, script] of lines) {
      const px = H * s * 0.78;
      c.fillStyle = ink;
      c.direction = script ? 'rtl' : 'ltr';
      c.font = script ? `${px}px "DecoType Naskh","Geeza Pro",serif` : `bold ${px}px "Times New Roman",serif`;
      c.fillText(t, W / 2, y + H * s * 0.53, W * 0.84);
      y += H * s;
    }
    // Thin coats of paint on sawn boards. Chipping follows the grain and
    // gathers where the planks meet, across the letters as well as the field.
    const r = random(W + H);
    const courses = Math.max(2, Math.round(h / 0.235));
    for (let i = 0; i < courses; i++) {
      const y = Math.floor(H * i / courses);
      c.fillStyle = `rgba(46,27,12,${r() * 0.13})`;
      c.fillRect(0, y, W, H / courses);
      c.fillStyle = '#36291ed0';
      c.fillRect(0, y, W, H * 0.0045);
      c.fillStyle = '#f3e4c47d';
      c.fillRect(0, y + H * 0.0045, W, 1);
    }
    for (let i = 0; i < 4300; i++) {
      const x = r() * W, y = r() * H;
      const split = (y * courses / H) % 1 < 0.022 || Math.min(x, W - x, y, H - y) < 0.025 * H;
      c.fillStyle = r() < 0.6 ? '#473325' : '#ddcba6';
      c.globalAlpha = split ? 0.66 : 0.18 * r();
      c.fillRect(x, y, W * 0.105 * r() ** 3 + 1, r() * 1.6 + (split ? 1 : 0));
    }
    c.globalAlpha = 1;
  }, { px: 768 });

const { PI } = Math;
export function yard(c: Context) {
  const all = new T.Group(),
    b = new Build('Yard'),
    r = random(1920),
    big = new Stock({ reflect: true }),
    // small things: drawn from near by only
    small = new Stock({ reflect: true, end: 60 }),
    litter = new Stock({ cast: false, end: 34 });
  const j = (k: number) => (r() - 0.5) * 2 * k,
    pick = <A>(list: readonly A[]) => list[Math.floor(r() * list.length)],
    old = () => new T.Color().setHSL(0.08 + r() * 0.04, 0.08 + r() * 0.16, 0.5 + r() * 0.28),
    rust = () => new T.Color().setHSL(0.05 + r() * 0.04, 0.25 + r() * 0.25, 0.42 + r() * 0.24);

  // --- Vehicles
  const lit = parked(-8.6, 10.2, 1.06);
  all.add(
    park(big, 'lorry', lit, { number: 'W↑D 37146', lit: true }),
    park(big, 'lorry', parked(31, 8.2, 1.62), { number: 'W↑D 41208', hood: false }),
    park(big, 'tender', parked(17.5, 13.4, -2.3), { number: 'W↑D 11935' }),
    park(big, 'bike', parked(22.1, 18.6, 0.35, 0.2), {}),
  );
  solidTurned(-8.6, 10.2, 2.2, 6.6, 1.06, 2.6);
  solidTurned(31, 8.2, 2.2, 6.6, 1.62, 2.6);
  solidTurned(17.5, 13.4, 1.9, 4.9, -2.3, 2.1);
  solidTurned(22.1, 18.6, 0.7, 1.9, 0.35, 1.2);
  // the second lorry is still half loaded
  const bed = parked(31, 8.2, 1.62);
  for (const [x, y, z, t] of [[-0.42, 0, -0.5, 0.05], [0.42, 0, -0.45, -0.07], [-0.4, 0, -1.15, 0.02], [0.44, 0, -1.2, 0.1], [-0.38, 0.465, -0.8, 0.16], [0.35, 0, -2.0, 0.6]]) big.put('chest', bed.clone().multiply(matrix({ at: [x, 1.18 + y, z], turn: [0, t + PI / 2, 0], scale: 0.92 })), old());
  big.put('heapB', bed.clone().multiply(matrix({ at: [-0.1, 1.18, -2.8], scale: [0.95, 1, 0.75] })), 0x7a7258);
  // the lorry that is being loaded shines on the quay
  [-0.57, 0.57].forEach((x, i) => {
    const at = new T.Vector3(x, 1.22, 2.72).applyMatrix4(lit),
      dir = new T.Vector3(0, -0.105, 1).normalize().transformDirection(lit);
    c.spots[i].pos.set(at.x, at.y, at.z, 0);
    c.spots[i].dir.set(dir.x, dir.y, dir.z, 0.93);
    c.spots[i].col.set(1, 0.8, 0.54, 60);
  });
  const beam = new T.SpotLight(0xffca8c, 85, 48, 0.4, 0.75, 2),
    mid = new T.Vector3(0, 1.22, 2.8).applyMatrix4(lit);
  beam.position.copy(mid);
  beam.target.position.copy(new T.Vector3(0, -0.4, 14).applyMatrix4(lit));
  beam.castShadow = true;
  beam.shadow.mapSize.setScalar(quality.headlights);
  beam.shadow.camera.near = 0.3;
  beam.shadow.camera.far = 48;
  // With a 30 cm near plane, even a .001 bias detaches a wheel's shadow
  // by nearly a metre on the far side of the puddles.
  beam.shadow.bias = -0.00006;
  beam.shadow.normalBias = 0.012;
  beam.shadow.autoUpdate = false;
  beam.shadow.needsUpdate = true;
  beam.layers.enable(1);
  c.still.push(beam);
  all.add(beam, beam.target);
  c.lamps.add([mid.x, mid.y, mid.z], 0.6, { reach: 4, flicker: 0.02, color: 0xffd6a8 });

  // --- Guns without breech blocks, and their wagons, shoved against each other in front of the twin hall
  const gun = (x: number, z: number, t: number, kind: 'gun' | 'gunb' = 'gun', sheet = false) => {
    const m = kind === 'gunb' ? matrix({ at: [x, -0.04, z], turn: [0.02, t, 0] }).multiply(matrix({ turn: [0, 0, -0.4] })).multiply(matrix({ at: [0, -0.3, 0] })) : matrix({ at: [x, -0.05 - r() * 0.05, z], turn: [j(0.03), t, j(0.035)] });
    big.put(kind, m, rust());
    if (sheet) big.put('overgun', matrix({ at: [x, -0.04, z], turn: [0, t, 0] }), pick([0x7e7658, 0x6d6850, 0x8a8064]));
    solidTurned(x, z, 1.85, 3.7, t, 1.4);
  };
  gun(-24.7, 8.9, 0.12);
  gun(-28.0, 8.3, -0.16, 'gun', true);
  gun(-31.0, 9.3, 0.31);
  gun(-34.7, 8.0, -0.05, 'gunb');
  gun(-38.3, 8.9, 0.22, 'gun', true);
  gun(-41.4, 8.1, -0.34);
  gun(-45.2, 9.6, 0.58);
  gun(-48.9, 8.0, 0.04);
  gun(-52.5, 9.2, -0.62, 'gun', true);
  const wagon = (x: number, z: number, t: number, tip = 0) => {
    big.put('wagon', matrix({ at: [x, -0.05, z], turn: [0, t, 0] }).multiply(matrix({ turn: [tip, 0, j(0.03)] })), rust());
    solidTurned(x, z, 1.8, 2.2, t, 1.4);
  };
  for (const [x, z, t, tip] of [[-58.4, 13.6, 3.3, 0.06], [-61.3, 13.0, 2.86, 0.02], [-64.6, 14.2, 3.05, 0.09], [-67.3, 12.9, 3.6, 0], [-71.4, 13.7, 2.7, 0.05], [-80.2, 13.2, 3.2, -0.3], [-83.4, 14.1, 3.02, 0.04], [-86.1, 12.9, 2.6, 0.08], [-100.5, 13.6, 3.4, 0.02], [-103.6, 13.0, 3.0, 0.07], [-107.2, 14.3, 2.4, 0.03]]) wagon(x, z, t, tip);
  // wheels taken off them, against the wall and in the weeds
  const wheel = (x: number, z: number, a: number, lean = 0.2) => big.put('wheel', matrix({ at: [x, 0.62, z], turn: [0, a, 0] }).multiply(matrix({ turn: [r() * 3, 0, lean] })), rust());
  for (const [x, z, a] of [[36.4, 0.55, PI / 2], [37.2, 0.72, PI / 2 + 0.1], [-19.6, 0.6, PI / 2], [-46.8, 0.62, PI / 2 - 0.06], [-47.5, 0.8, PI / 2 + 0.16]]) wheel(x, z, a, -0.22);
  for (const [x, z, a] of [[38.6, 2.4, 0.3], [-33.2, 6.0, 2], [-55.3, 11.7, 1], [-77.0, 12.2, 0.4], [28.0, 4.9, 1.5]]) big.put('wheel', { at: [x, 0.05, z], turn: [j(0.05), a, PI / 2 + j(0.08)] }, rust());
  for (let i = 0; i < 6; ++i) big.put('tube', matrix({ at: [-20.4 + (i % 3) * 0.3 + j(0.05), i > 2 ? 0.2 : 0.02, 4.2 + j(0.3)], turn: [0, j(0.12) + 0.2, 0] }), rust());
  solid(-20.8, -19.4, 3.6, 6.4, 0.5);

  // --- Heavy shells: stacks that have slid, and what rolled away
  const shell = (m: T.Matrix4) => small.put('shell', m, rust());
  for (const [x0, z0, n, rows, deep] of [[43, 8, 22, 5, 2], [50, 8.2, 26, 6, 2], [58.5, 7.8, 24, 5, 3], [46, 14.6, 20, 4, 2]] as const) {
    const slid = r() < 0.5 ? 1 : -1;
    for (let d = 0; d < deep; ++d) for (let k = 0; k < rows; ++k) for (let i = 0; i < n - k; ++i) {
      // one end of each stack has come down
      const u = slid > 0 ? i / (n - k) : 1 - i / (n - k);
      if (k > 0 && u > 0.92 - k * 0.09 - d * 0.05 + j(0.04)) continue;
      shell(matrix({ at: [x0 + (i + k / 2) * 0.16 + j(0.004), 0.1 + k * 0.138, z0 + d * 0.72 + j(0.035)], turn: [PI / 2 + j(0.015), 0, r() * 6] }));
    }
    const end = slid > 0 ? x0 + n * 0.16 : x0;
    for (let i = 0; i < 16; ++i) {
      const q = r() * r() * 2.2;
      shell(matrix({ at: [end + slid * q + slid * 0.1, 0.05 + (q < 0.4 ? r() * 0.2 : 0), z0 + r() * deep * 0.8], turn: [PI / 2 + j(0.05), r() * 6, 0] }).multiply(matrix({ at: [0, -0.3, 0] })));
    }
    solid(x0 - 0.2, x0 + n * 0.16 + 0.2, z0 - 0.1, z0 + deep * 0.72, 1);
    for (const z of [z0 + 0.12, z0 + deep * 0.72 - 0.2]) b.box(n * 0.16 + 0.3, 0.1, 0.14, finish.timber, { at: [x0 + n * 0.08, -0.01, z], turn: [0, j(0.01), 0], tint: 0x6b5d49 });
  }
  for (let i = 0; i < 40; ++i) shell(r() < 0.75 ? matrix({ at: [66 + (i % 10) * 0.21 + j(0.03), -0.02, 8 + Math.floor(i / 10) * 0.23 + j(0.03)], turn: [j(0.05), r() * 6, j(0.05)] }) : matrix({ at: [66 + r() * 2, 0.05, 9 + r() * 0.8], turn: [PI / 2, r() * 6, 0] }));
  solid(65.9, 68.2, 7.8, 9.2, 0.7);

  // --- Chests and boxes on the way to the boat
  const dockLights: V3[] = [], stencils = shippingMarks();
  const pile = (x: number, z: number, nx: number, ny: number, nz: number, turn = 0, kind: 'chest' | 'crate' = 'chest', lit = false, covered = false) => {
    const [w, h, d] = kind === 'chest' ? [1.33, 0.464, 0.61] : [0.9, 0.348, 0.48],
      m = matrix({ at: [x, 0.0, z], turn: [0, turn, 0] }),
      wood = new T.Color().setHSL(0.085, 0.14, 0.5 + r() * 0.2);
    for (let i = 0; i < nx; ++i) for (let q = 0; q < nz; ++q) {
      const carriesLight = lit && i === nx - 1 && q === 1;
      const top = covered && !i ? 2 : Math.max(carriesLight ? ny : 1, ny - Math.floor(r() * 2.2));
      let dx = j(0.025), dz = j(0.015), t = j(0.025);
      for (let k = 0; k < top; ++k) {
        dx += j(0.014); dz += j(0.01); t += j(0.018);
        const last = k === top - 1;
        const open = last && r() < 0.14 && !carriesLight && !(covered && !i);
        const pose = m.clone().multiply(matrix({
          at: [(i - (nx - 1) / 2) * w + dx, k * h, (q - (nz - 1) / 2) * d + dz],
          turn: [0, t + (last && r() < 0.3 ? j(0.09) : 0) + (r() < 0.5 ? PI : 0), 0],
        }));
        const tone = wood.clone().multiplyScalar(0.74 + 0.46 * Math.sin(4 * i + 83 * q + k * 5 + x) ** 2);
        big.put(open ? (kind === 'chest' ? 'chestopen' : 'tray') : kind, pose, tone);
        if (z > 20) stencils.add(pose, kind === 'chest');
        if (last && carriesLight) {
          const p = new T.Vector3(-.2, .439 + .368, .06).applyMatrix4(pose);
          dockLights.push([p.x, p.y, p.z]);
        }
      }
    }
    if (covered) b.within({ at: [x, 0, z], turn: [0, turn, 0] }, () =>
      b.within({ at: [-w, 0, 0] }, () => oilskin(b)));
    solidTurned(x, z, nx * w, nz * d, turn, ny * h);
  };
  pile(10.65, 29.78, 2, 3, 3, -.36, 'chest', true);
  pile(17.8, 30.2, 1, 2, 3, 0.4);
  pile(6.01, 30.5, 3, 3, 2, .19, 'crate', false, true);
  pile(-13.5, 29.8, 2, 3, 4, 0.02, 'chest', true);
  pile(-18.6, 28.4, 3, 4, 4, 0.1, 'crate');
  pile(-4.3, 1.05, 1, 2, 2, 1.5);
  pile(7.5, 1.28, 2, 2, 2, 0.2, 'crate');
  pile(28, 27.5, 2, 3, 3, -0.06);
  const marks = stencils.finish();
  c.views.push(eye => { marks.visible = !eye || (Math.abs(eye.position.x - 6) < 60 && Math.abs(eye.position.z - 29) < 37); });
  all.add(marks);
  small.put('sack1', { at: [6.8, -.015, 29.4], turn: [0, -.62, 0] }, 0xb5a089)
    .put('sack3', { at: [6.47, -.016, 29.12], turn: [0, .48, .016] }, 0x9c916d)
    .put('sack0', { at: [6.63, .112, 29.36], turn: [.126, .37, -.07] }, 0xbfaf8f);
  litter.put('litter1', { at: [5.82, .008, 29.17], turn: [0, .48, 0] }, 0xb2a285);
  for (const [x, z, t] of [[14.39, 29.02, .7], [8.1, 27.6, 1.9], [2.4, 26.8, .2]] as const) (big.put('chest', { at: [x, 0, z], turn: [0, t, 0] }, 0x9a8c74), solidTurned(x, z, 1.25, 0.5, t, 0.5));
  // one was dropped
  small.put('chestopen', matrix({ at: [4.6, 0.24, 24.4], turn: [0, 0.9, 0] }).multiply(matrix({ turn: [1.45, 0, 0] })), 0x9a8c74).put('chestlid', { at: [5.6, 0.01, 24.9], turn: [0.03, 0.3, 0] }, 0x9a8c74);
  for (let i = 0; i < 8; ++i) small.put('rifle', matrix({ at: [4.2 + j(0.5), 0.05 + i * 0.012, 25.0 + j(0.35)], turn: [PI / 2 + j(0.04), 2.2 + j(0.5), 0] }).multiply(matrix({ turn: [0, PI / 2 + j(0.3), 0] })).multiply(matrix({ at: [0, -0.62, 0] })), old());
  small.put('litter0', { at: [4.7, 0.01, 24.8], scale: 0.9 }, 0xa0926f);
  // goods under sheets
  const sheets = [0x6f6a4e, 0x7d7558, 0x625d45, 0x827a62];
  for (const [x, z, k, t, s] of [[-30, 27.2, 'pileA', 0.04, 1.25], [-38.5, 27.6, 'pileB', -0.08, 1.1], [37, 26.6, 'pileA', 0.03, 1.35], [56, 25.6, 'pileC', 0.1, 1.2], [-52, 26.4, 'pileB', 3.1, 1.3], [-70, 25.8, 'pileC', 0.5, 1.2], [-118, 24.6, 'pileA', 0.2, 1.2], [42.5, 2.6, 'pileB', 0.1, 1.0]] as const) {
    big.put(k, { at: [x, -0.02, z], turn: [0, t, 0], scale: [s, 0.95, s] }, pick(sheets));
    solidTurned(x, z, 3.1 * s, 2.4 * s, t, 1.6);
  }
  big.put('heapA', { at: [21.4, 0, 26.6], turn: [0, 0.8, 0] }, 0x6f6a4e).put('heapB', { at: [-10.6, 0, 27.6], turn: [0, 2, 0] }, 0x7d7558).put('heapB', { at: [46.2, 0, 11.8], turn: [0, 1, 0] }, 0x6a654c);

  // --- Barrels, ropes, buckets
  for (const [x, z, k] of [[24.2, 29.8, 'barrel'], [25.0, 30.4, 'barrelb'], [25.1, 29.5, 'cask'], [-24, 30.4, 'barrel'], [-23.2, 31, 'cask'], [70, 26, 'barrelb'], [70.8, 26.4, 'barrel'], [70.3, 25.2, 'cask'], [-8.37, 1.28, 'barrelb'], [-7.71, 1.12, 'barrel'], [12.2, 1.3, 'cask'], [23.6, 21.9, 'barrel']] as const) {
    small.put(k, { at: [x, -0.02, z], turn: [j(0.03), r() * 6, j(0.03)], scale: 0.82 }, old());
    solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0.9);
  }
  for (const [x, z, t] of [[-21.6, 29.6, 0.8], [27, 24.4, 2.2], [68.4, 24.6, 0.4], [-12.3, 5.2, 1.4]]) (small.put(pick(['barrel', 'cask'] as const), matrix({ at: [x, 0.3, z], turn: [0, t, 0] }).multiply(matrix({ turn: [PI / 2, r() * 6, 0], scale: 0.82 })).multiply(matrix({ at: [0, -0.45, 0] })), old()), solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.6));
  for (const [x, z, t] of [[20.3, 31.0, 1], [-6.4, 30.7, 4], [58, 31.0, 2], [14.8, 31.2, 3.6]] as const) small.put('coil', { at: [x, 0.0, z], turn: [0, t, 0], scale: 1.1 }, 0x8d8064);
  for (const [x, z, t] of [[8.9, 28.4, 0.4], [-7.0, 27.3, 2.4]]) small.put('chain', { at: [x, 0.005, z], turn: [0, t, 0], scale: 1.4 });
  small.put('bucket', { at: [24.0, 0, 21.2], turn: [0, 1, 0] }).put('bucket', { at: [20.3, 0.17, 20.6], turn: [0, 2, 1.5] }).put('bucket', { at: [-63.2, 0, 5.4], turn: [0, 3, 0] });
  small.put('stave1', { at: [-22.6, 0, 28.6], turn: [0, 1, 0] }, old()).put('stave2', { at: [60.4, 0, 24], turn: [0, 2.4, 0] }, old()).put('stave3', { at: [-16.4, 0, 2.2], turn: [0, 0.3, 0] }, old());

  // --- Sandbags round the post at the gate, settled and torn
  const bags = (x0: number, z0: number, x1: number, z1: number, rows: number) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.54),
      t = -Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k < rows; ++k) for (let i = 0; i < n - (k % 2); ++i) {
      const f = (i + 0.5 + (k % 2) * 0.5) / n;
      for (const o of [-0.16, 0.16]) {
        if (k === rows - 1 && r() < 0.35) continue;
        small.put(`sack${Math.floor(r() * 4)}`, { at: [x0 + (x1 - x0) * f + Math.sin(t) * o + j(0.03), k * 0.148 - 0.02 - Math.sin(f * PI) * 0.02 * k, z0 + (z1 - z0) * f + Math.cos(t) * o + j(0.03)], turn: [j(0.06), t + j(0.14) + (r() < 0.5 ? PI : 0), j(0.05)] }, new T.Color().setHSL(0.1 + r() * 0.03, 0.14 + r() * 0.12, 0.42 + r() * 0.18));
      }
    }
    for (let i = 0; i < 3; ++i) small.put(`sack${Math.floor(r() * 4)}`, { at: [x0 + (x1 - x0) * r() + Math.sin(t) * 0.6, -0.02, z0 + (z1 - z0) * r() + Math.cos(t) * 0.6], turn: [0, r() * 6, 0] }, 0x8a7f66);
    solidTurned((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.7, t, rows * 0.15);
  };
  bags(10.6, 4.6, 13.8, 4.6, 7);
  bags(13.9, 4.8, 13.9, 2.2, 7);
  bags(6.7, 8.15, 9.2, 8.65, 6);
  small.put('maxim', { at: [12.2, 0, 3.4], turn: [0, 0.2, 0] });
  big.put('sentry', { at: [4.1, 0, 7.93], turn: [0, 0.12, 0.02] }, 0xa8a088);
  solid(3.56, 4.65, 7.39, 8.47, 2.4);

  // the guards' hut near the water, a stove inside
  const hx = 26,
    hz = 19.4;
  c.rain.roof(3, hx - 2.52, hx + 2.52, hz - 1.77, hz + 1.77, 3.05);
  b.within({ at: [hx, 0, hz], turn: [0, -0.18, 0] }, () => {
    const t = 0x6f6a56;
    for (const [x, z, w, turn] of [[0, 1.6, 4.6, 0], [0, -1.6, 4.6, Math.PI], [2.3, 0, 3.2, Math.PI / 2], [-2.3, 0, 3.2, -Math.PI / 2]] as const)
      b.within({ at: [x, 0.15, z], turn: [0, turn, 0] }, () => {
        const door = turn === 0;
        if (door) {
          planks(b, -1.62, 0, 1.36, 2.3, 0, finish.boards, r, t);
          planks(b, 1.15, 0, 2.3, 2.3, 0, finish.boards, r, t);
          planks(b, -.47, 2, .94, .3, 0, finish.boards, r, t);
          for (const x of [-.97, .03]) b.box(.083, 2.08, .11, finish.timber, { at: [x, 1.04, 0], tint: 0x72583d, uvTurn: true }, .006);
          b.box(1.11, .13, .12, finish.timber, { at: [-.47, 2.065, 0], tint: 0x866c50 }, .006);
          b.box(1.18, .088, .33, finish.timber, { at: [-.47, -.11, .256], tint: 0x957958 }, .012);
          b.within({ at: [-.917, 0, -.047], turn: [0, .775, 0] }, () => {
            const wood = 0x737453;
            planks(b, .445, .024, .886, 1.96, 0, finish.boards, r, wood, .005, .045);
            for (const y of [.27, 1.72]) {
              b.box(.86, .126, .037, finish.timber, { at: [.44, y, .039], tint: wood }, .004);
              b.box(.42, .048, .014, finish.iron, { at: [.165, y, .062] }, .004);
              b.rod(.021, .16, finish.iron, { at: [-.019, y - .08, .057] }, 8);
              for (const x of [.072, .263, .35, .63, .793])
                b.bar([x, y, .05], [x, y, x < .4 ? .079 : .064], .009, finish.iron, {}, 7);
            }
            b.box(.114, 1.50, .031, finish.timber, { at: [.445, .994, .037], turn: [0, 0, -.527], tint: wood }, .003);
            b.box(.105, .17, .025, finish.iron, { at: [.799, 1.04, .033] }, .008);
            b.add(sweep([[.806, .982, .04], [.806, .99, .104], [.806, 1.107, .104], [.806, 1.11, .04]], .012, 8), finish.brass);
          });
        } else {
          planks(b, -w / 4 - 0.22, 0, w / 2 - 0.44, 2.3, 0, finish.boards, r, t);
          planks(b, w / 4 + 0.22, 0, w / 2 - 0.44, 2.3, 0, finish.boards, r, t);
          planks(b, 0, 0, 0.9, 1.0, 0, finish.boards, r, t);
          planks(b, 0, 1.75, 0.9, 0.55, 0, finish.boards, r, t);
          sash(b, { x: 0, y: 1.0, top: 1.75, w: 0.86, rise: 0 }, 0, finish.timber, 0x57523f);
        }
      });
    for (const s of [-1, 1]) {
      for (const x of [-2.3, 2.3]) b.box(.099, 2.44, .092, finish.timber, { at: [x, 1.28, 1.6 * s], uvTurn: true, tint: 0x65543e }, .006);
      b.box(5.43, .122, .065, finish.timber, { at: [0, 2.476, 1.998 * s], tint: 0x695a46 }, .004);
      for (let i = 0; i < 9; ++i)
        b.box(.086, .124, 2.17, finish.timber, { at: [-2.5 + .625 * i, 2.842, 1.02 * s], turn: [.422 * s, 0, 0], tint: 0x887558 });
    }
    b.box(4.7, 0.16, 3.3, finish.boards, { at: [0, 0.08, 0], tint: 0x6b6152 });
    roofOver(b, -2.7, 2.7, -2.0, 2.0, 2.5, 0.9, finish.sheet, { hip: 0, along: 'x', gable: { f: finish.boards, inset: 0.4, tint: t } });
    b.rod(0.06, 1.6, finish.iron, { at: [1.4, 2.5, -0.6] }, 10);
    for (const s of [-1, 1]) b.rod(.008, .119, finish.iron, { at: [1.4 + s * .06, 4.04, -.6] }, 6);
    b.lathe([[0.12, 0], [0.12, 0.02], [0.02, 0.12], [0, 0.12]], finish.iron, { at: [1.4, 4.12, -0.6] }, 12);
    // stove, table, bench
    b.lathe([[0, 0.12], [0.2, 0.12], [0.23, 0.2], [0.24, 0.7], [0.18, 0.78], [0.06, 0.82]], finish.iron, { at: [1.4, 0.15, -0.6] }, 16);
    b.box(0.2, 0.12, 0.02, finish.ember, { at: [1.4, 0.55, -0.355] });
    b.rod(0.055, 1.6, finish.iron, { at: [1.4, 0.95, -0.6] }, 10);
    b.box(1.2, 0.05, 0.7, finish.timber, { at: [-0.9, 0.92, -0.7], tint: 0x8c724d });
    for (const [x, z] of [[-1.4, -0.95], [-0.4, -0.95], [-1.4, -0.45], [-0.4, -0.45]]) b.box(0.06, 0.76, 0.06, finish.timber, { at: [x, 0.53, z], tint: 0x8c724d, uvTurn: true });
    b.box(1.5, 0.05, 0.3, finish.timber, { at: [-0.9, 0.58, 0.05], tint: 0x8c724d });
    for (const x of [-1.46, -.34]) b.box(.064, .4, .265, finish.timber, { at: [x, .36, .05], tint: 0x8c724d });
    for (const x of [1.27, 1.53]) for (const z of [-.72, -.48]) b.rod(.025, .172, finish.iron, { at: [x, .16, z] }, 8);
    b.lathe([[0, 0], [0.05, 0], [0.06, 0.06], [0.05, 0.12], [0.03, 0.14]], finish.brass, { at: [-0.7, 0.95, -0.7] }, 12);
  });
  solidTurned(hx, hz, 4.8, 3.4, -0.18, 3);
  small.put('chair', matrix({ at: [hx - 0.2, 0.16, hz + 0.2], turn: [0, 2.4, 0] })).put('crate', { at: [hx + 0.5, 0.16, hz + 0.9], turn: [0, 0.4, 0] }, 0x9a8c74).put('chair', { at: [22.5, 0, 22.6], turn: [0, -2.2, 0] }, 0x9a8a78).put('crate', { at: [20.0, 0, 21.1], turn: [0, 0.7, 0] }, 0x8f826c);
  hang(b, c.lamps, [hx - 0.1, 2.35, hz - 0.1], 4, { reach: 11 });
  small.put('brazier', { at: [21.2, 0, 21.6] });
  solid(20.9, 21.5, 21.3, 21.9, 0.9);
  c.lamps.add([21.2, .877, 21.6], 2.75, { color: 0xff944f, flicker: .21, reach: 10 });
  const fire = brazierFire(c.noise);
  fire.position.set(21.2, .78 + .162, 21.6);
  all.add(fire);
  const smoke = new Smoke(46, { life: 12, size: 0.12, grow: 1.2, rise: 0.55, dark: 0.35, thick: 0.2 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  // The flue turns with the hut. A hook at the roof holds the lamp.
  b.bar([hx - .1, 3.34, hz - .1], [hx - .1, 2.34, hz - .1], .007, finish.ironIn);
  all.add(smoke.stream([hx + 1.48, 4.27, hz - .34, 1], [21.2, .95, 21.6, .35]));

  // --- Lanterns on posts, and those the loaders put down
  const post = (x: number, z: number, power = 6, o: Parameters<typeof hang>[4] = {}, t = j(0.5)) => {
    const m = matrix({ at: [x, 0, z], turn: [j(0.02), t, j(0.035)] }),
      p = new T.Vector3(0.525, 2.925, 0).applyMatrix4(m);
    small.put('post', m, old());
    solid(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 3);
    hang(b, c.lamps, [p.x, p.y, p.z], power, o);
  };
  post(8.2, 31.4, 7, { reach: 20 }, 1.75);
  post(-22, 31.2, 5);
  post(40, 30.4, 5);
  post(-62, 30.4, 4.5);
  post(-108, 29.4, 4.5);
  post(-162, 28.4, 4.5);
  post(64, 14.2, 4.5);
  for (const p of dockLights) hang(b, c.lamps, p, 2.4, { reach: 9 });
  hang(b, c.lamps, [-123.8, 3.5, 2.1], 4, { reach: 12 });
  b.bar([-123.8, 3.62, 1.5], [-123.8, 3.52, 2.12], 0.014, finish.iron);

  // --- Hand cart with two boxes, barrow, sheerlegs at the edge
  const cart = matrix({ at: [3.6, 0, 21.2], turn: [0, 0.45, 0] });
  big.put('handcart', cart, 0xa89a80);
  for (const [x, z, t] of [[0.02, -0.55, 0.06], [-0.05, 0.1, -0.1]]) big.put('crate', cart.clone().multiply(matrix({ at: [x, 0.68, z], turn: [0, t, 0] })), 0x9a8c74);
  solidTurned(3.6, 21.2, 1.4, 2.4, 0.45, 1.1);
  big.put('barrow', { at: [-63.4, 0, 4.0], turn: [0, 2.2, 0] }, 0x9a8c74).put('barrow', matrix({ at: [15.4, 0.0, 26.2], turn: [0, -0.8, 0] }), 0x9a8c74);
  solid(14.9, 15.9, 25.6, 26.8, 0.7);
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

  // --- Fence of leaning posts and wire, as in the photograph
  const line: V3[] = [];
  for (let x = -200; x < -5; x += 4.6) {
    if (x > -96 && x < -88) continue;
    const lx = j(0.17),
      z = 18.3 + j(0.18),
      h = 1.2 + r() * 0.35,
      down = r() < 0.08;
    b.bar([x, -0.15, z], [x + (down ? 0.9 : lx), down ? 0.55 : h, z + (down ? 0.4 : j(0.12))], 0.058 + r() * 0.014, finish.bark, { tint: 0x9a8f7d }, 14, 0.048);
    line.push([x + (down ? 0.8 : lx * 0.8), (down ? 0.55 : h) - 0.12, z + (down ? 0.35 : 0)]);
  }
  for (const drop of [0, 0.38, 0.76]) for (let i = 0; i + 1 < line.length; ++i) {
    const a = line[i],
      q = line[i + 1];
    if (q[0] - a[0] > 6.5 || r() < 0.06 || (a[0] < -123.85 && q[0] >= -123.85)) continue;
    b.add(sweep([[a[0], Math.max(0.03, a[1] - drop), a[2]], [(a[0] + q[0]) / 2, Math.max(0.02, (a[1] + q[1]) / 2 - drop - 0.07 - r() * r() * 0.3), (a[2] + q[2]) / 2 + j(0.08)], [q[0], Math.max(0.03, q[1] - drop), q[2]]], 0.0028, 5, 14), finish.cord, { tint: 0x4a3226 });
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

  // --- Rubbish along the walls: broken boards, staves, bricks, stones, sheets of rusty iron
  const heap = (x0: number, z0: number, wide: number, n: number) => {
    for (let i = 0; i < n; ++i) {
      const a = r() * 6.28,
        q = Math.sqrt(r()) * wide,
        x = x0 + Math.cos(a) * q,
        z = z0 + Math.sin(a) * q * 0.55,
        y = (1 - q / wide) * wide * 0.22 * r(),
        f = r();
      if (f < 0.34) small.put('brick', { at: [x, y, z], turn: [j(0.7), r() * 6, j(0.7)], scale: [0.4 + r() * 0.7, 1, 1] }, old());
      else if (f < 0.66) small.put(`stone${Math.floor(r() * 5)}`, { at: [x, y - 0.02, z], turn: [j(0.4), r() * 6, j(0.4)], scale: 0.8 + r() * 1.8 }, 0x8f887c);
      else if (f < 0.78) small.put(`stave${pick([4, 5, 6, 7, 9, 13, 17])}`, { at: [x, y + 0.01, z], turn: [j(0.3), r() * 6, j(0.3)] }, old());
      else if (f < 0.86) small.put(`wreck${Math.floor(r() * 3)}`, { at: [x, y, z], turn: [j(0.1), r() * 6, j(0.1)], scale: 0.7 + r() * 0.4 }, old());
      else if (f < 0.93) small.put(`branch${Math.floor(r() * 3)}`, { at: [x, y, z], turn: [j(0.1), r() * 6, 0], scale: 0.8 + r() * 0.6 });
      else litter.put(`bark${Math.floor(r() * 4)}`, { at: [x, y, z], turn: [0, r() * 6, 0], scale: 0.7 + r() * 0.5 });
    }
  };
  heap(-16.8, 2.0, 1.9, 60);
  heap(39.6, 1.6, 2.2, 70);
  heap(27.0, 1.3, 1.4, 34);
  heap(-39.6, 1.5, 1.8, 46);
  heap(-57.4, 1.7, 1.7, 40);
  heap(72, 3.0, 2.6, 60);
  heap(-116, 4.0, 2.2, 46);
  solid(-18.2, -15.4, 1.2, 2.8, 0.5);
  solid(38, 41.2, 0.8, 2.6, 0.5);
  small.put('spade', matrix({ at: [-15.6, 0, 0.75], turn: [0, PI, 0] }).multiply(matrix({ turn: [-0.2, 0, 0] })), 0x9a8c74).put('spade', matrix({ at: [-63.9, -0.05, 2.0], turn: [0.35, 1, 0] }), 0x9a8c74);
  for (const [x, z, t, u] of [[26.2, 0.7, 0, 1.25], [-38.2, 0.7, 0.1, 1.2], [-40.4, 2.4, 0.6, 0.04], [71, 1.4, 2, 0.1]]) b.add(corrugated(), finish.sheet, { at: [x, u > 1 ? 0.85 : 0.1, z], turn: [u > 1 ? u : u, t, 0], tint: 0xb0907a });
  // coal for the engine house: a heap of lumps
  const coal = (x: number, z: number) => Math.max(0, 1.55 * (1 - Math.hypot((x + 66) / 3.5, (z - 3.2) / 2.4) ** 1.25)) + 0.16 * Math.sin(x * 2.3 + z) * Math.sin(z * 3.1 - x);
  const hill = new T.PlaneGeometry(8, 6, 90, 70).rotateX(-PI / 2),
    hp = hill.attributes.position as T.BufferAttribute;
  for (let i = 0; i < hp.count; ++i) {
    const x = hp.getX(i) - 66,
      z = hp.getZ(i) + 3.2,
      k = coal(x, z);
    hp.setY(i, k < 0.12 ? -0.12 : k - 0.05 + Math.abs(Math.sin(x * 31.7) * Math.sin(z * 27.1)) * 0.07);
  }
  hill.computeVertexNormals();
  b.add(hill, finish.coal, { at: [-66, 0, 3.2] });
  for (let i = 0; i < 1500; ++i) {
    const a = r() * 6.28,
      q = Math.sqrt(r()) * 1.25,
      x = -66 + Math.cos(a) * q * 3.5,
      z = 3.2 + Math.sin(a) * q * 2.4;
    small.put(`coal${Math.floor(r() * 5)}`, { at: [x, Math.max(0, coal(x, z)) - 0.02, z], turn: [r() * 6, r() * 6, 0], scale: 0.7 + r() * r() * 2 });
  }
  solid(-69, -63, 1.4, 5.0, 1.5);

  // --- What the autumn and the carters left: stones, twigs, bark, straw off the wagons, scraps
  for (let i = 0; i < 1700; ++i) {
    const x = -150 + r() * 230,
      z = r() < 0.3 ? 0.5 + r() * 2.5 : 1 + r() * 30,
      s = soil(x, z),
      f = r();
    if (r() > 0.25 + s.leaf * 0.6 + s.mud * 0.3) continue;
    const y = rut(x, z) - 0.012,
      turn: V3 = [j(0.2), r() * 6.28, j(0.2)];
    if (f < 0.6) litter.put(`stone${Math.floor(r() * 5)}`, { at: [x, y, z], turn, scale: 0.35 + r() * r() * 1.3 }, 0x8f887c);
    else if (f < 0.74) litter.put(`branch${Math.floor(r() * 3)}`, { at: [x, y, z], turn: [0, turn[1], 0], scale: 0.35 + r() * 0.5 });
    else if (f < 0.86) litter.put(`bark${Math.floor(r() * 4)}`, { at: [x, y, z], turn: [0, turn[1], 0], scale: 0.3 + r() * 0.4 });
    else if (f < 0.92) litter.put(`stave${pick([4, 5, 7, 9, 13, 17])}`, { at: [x, y + 0.01, z], turn: [0, turn[1], 0] }, old());
    else if (f < 0.97) litter.put(`litter${Math.floor(r() * 3)}`, { at: [x, y + 0.012, z], turn: [0, turn[1], 0], scale: 0.7 + r() * 0.6 }, 0x857a5c);
    else litter.put('brick', { at: [x, y, z], turn, scale: [0.4 + r() * 0.6, 1, 1] }, old());
  }

  // notices
  const sign = (m: T.Object3D, x: number, y: number, z: number, turn: number, w: number, h: number, legs = true) => {
    m.position.set(x, y, z);
    m.rotation.y = turn;
    all.add(m);
    b.within({ at: [x, y, z], turn: [0, turn, 0] }, () => {
      b.box(w + 0.03, h + 0.03, 0.03, finish.timber, { at: [0, 0, -0.018], tint: 0x6b5d49 });
      if (legs) for (const s of [-1, 1]) {
        const post = s * w * 0.38, bottom = -y - 0.15, top = h / 2 - 0.03;
        b.box(0.085, top - bottom, 0.085, finish.timber, { at: [post, (bottom + top) / 2, -0.075], tint: 0x6b5d49, uvTurn: true });
        for (const edge of [-1, 1]) b.rod(0.014, 0.008, finish.iron, { at: [post, edge * h * 0.38, 0.002], turn: [PI / 2, 0, 0] }, 8);
      }
    });
    if (legs) solidTurned(x, z, w, 0.18, turn, y + h / 2);
  };
  sign(board(1.42, 0.88, [['ALLIED ORDNANCE DEPOT', 0.18], ['OUT OF BOUNDS', 0.24], ['دخول ممنوعدر', 0.34, 'o']]), 11.6, 1.38, 15.6, -0.34, 1.42, 0.88);
  sign(board(1.5, 0.5, [['دخول ممنوعدر', 0.7, 'o']]), -14, 1.5, 18.2, -0.08, 1.5, 0.5);
  sign(board(1.1, 0.55, [['No. 3 STORE', 0.36], ['GUN PARTS', 0.3]], '#58604f', '#d6cfb8'), -92.1, 4.3, 6.1, 0, 1.1, 0.55, false);
  sign(board(3.4, 0.62, [['فسخانهٔ عامره', 0.8, 'o']], '#23302b', '#d3b369'), -123.8, 4.05, 1.58, 0, 3.4, 0.62, false);

  all.add(landing(c, small), windfall(), b.finish(), big.crowds(), small.crowds({ shell: { reflect: true, far: [2, 7] }, coil: { reflect: true, end: 60 } }), litter.crowds(), plants());
  return all;
}
const corrugated = () => {
  const g = new T.PlaneGeometry(0.72, 2, 72, 8).rotateX(-PI / 2),
    p = g.attributes.position as T.BufferAttribute;
  for (let i = 0; i < p.count; ++i) p.setY(i, Math.sin(p.getX(i) * 83) * 0.009 + Math.sin(p.getZ(i) * 2.1 + p.getX(i) * 3) * 0.03);
  g.computeVertexNormals();
  return g;
};
// What came through since the looms stopped: rough grass, dead stalks, nettles by the walls, docks in the trodden mud.
// October, after a dry summer: more straw than green
function plants() {
  const r = random(77),
    near = new Stock({ cast: false, end: 40, far: [1.6, 4.5] }),
    tall = new Stock({ cast: false, end: 60, far: [2.5, 9] });
  const j = (k: number) => (r() - 0.5) * 2 * k,
    pick = <A>(list: readonly A[]) => list[Math.floor(r() * list.length)],
    dry = (k: number) => new T.Color().setHSL(0.17 - k * 0.055, 0.2 + k * 0.12, 0.56 + r() * 0.2);
  const step = 0.2;
  for (let x = -178; x < 84; x += step) for (let z = 0.45; z < 32; z += step) {
    const px = x + j(step * 0.6),
      pz = z + j(step * 0.6);
    if ((px < -72.5 && px > -112.5 && pz < 6.4) || (Math.abs(px) < 10.1 && pz < 6.6)) continue;
    const s = soil(px, pz),
      far = Math.abs(px) > 60 ? 0.45 : 1,
      g = s.grass * far;
    if (r() > T.MathUtils.smoothstep(g, 0.06, 0.62) * 0.86) continue;
    const y = rut(px, pz) - 0.02,
      at: V3 = [px, y, pz],
      d = Math.min(1, Math.max(0, 0.5 + Math.sin(px * 0.31 + pz * 0.2) * 0.35 + j(0.4))),
      f = r();
    if (f < 0.34) near.put(pick(['turf_mid_a', 'turf_mid_b', 'turf_mid_c'] as const), { at, turn: [j(0.12), r() * 6.28, j(0.12)], scale: 0.8 + r() * 0.8 }, dry(d));
    else if (f < 0.62) near.put(pick(['turf_large_b', 'turf_large_c', 'turf_large_a'] as const), { at, turn: [j(0.1), r() * 6.28, j(0.1)], scale: 0.7 + r() * 0.7 }, dry(d));
    else if (f < 0.8) near.put(pick(['turf_small_a', 'turf_small_b'] as const), { at, turn: [0, r() * 6.28, 0], scale: 0.8 + r() * 0.9 }, dry(d));
    else if (f < 0.93) tall.put(pick(['turf_tall_a', 'turf_tall_b', 'turf_tall_c'] as const), { at, turn: [j(0.2), r() * 6.28, j(0.2)], scale: 0.8 + r() * 0.8 }, dry(0.4 + d * 0.6));
    else tall.put(pick(['straw_a', 'straw_b', 'straw_c', 'straw_d', 'straw_e'] as const), { at, turn: [j(0.15), r() * 6.28, j(0.15)], scale: 0.7 + r() * 0.7 }, dry(1));
  }
  // nettles where the wall drips and along the fence
  for (let i = 0; i < 900; ++i) {
    const wall = r() < 0.6,
      x = wall ? -58 + r() * 138 : -170 + r() * 160,
      z = wall ? 0.35 + r() * r() * 1.6 : 18.4 + j(0.9),
      clump = Math.sin(x * 0.9) + Math.sin(x * 0.37 + 2);
    if (Math.abs(x) < 10.1 || clump < 0.35) continue;
    if (x < -72.5 && x > -112.5 && z < 6.4) continue;
    tall.put(pick(['nettle_tall_a', 'nettle_tall_b', 'nettle_medium_b', 'nettle_medium_a'] as const), { at: [x, -0.02, z], turn: [j(0.14), r() * 6.28, j(0.14)], scale: 2 + r() * 1.5 }, new T.Color().setHSL(0.2, 0.15, 0.55 + r() * 0.2));
  }
  for (let i = 0; i < 1400; ++i) {
    const x = -120 + r() * 200,
      z = 1 + r() * 24,
      s = soil(x, z);
    if (Math.abs(x) < 4 || r() > s.mud * (1 - s.track) * 0.8) continue;
    near.put(pick(['dock_a', 'dock_b', 'dock_c', 'dock_d', 'dock_e'] as const), { at: [x, rut(x, z) - 0.01, z], turn: [0, r() * 6.28, 0], scale: 0.8 + r() * 1.0 }, new T.Color().setHSL(0.18, 0.12, 0.5 + r() * 0.24));
  }
  const g = new T.Group();
  g.add(near.crowds(), tall.crowds());
  return g;
}
