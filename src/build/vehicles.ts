// British War Department vehicles of the occupation: Thornycroft J three-ton lorry, Crossley 20/25 light tender,
// Triumph Model H. The front looks towards +z, the origin lies on the ground between the axles.
import * as T from 'three';
import { Build, ball, extrude, ring, skin, sweep, random, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { painted } from './parts.ts';

const green = 0x4a4a31,
  black = 0x1b1b1a;
const p = finish.paint;

function solidWheel(b: Build, r: number, at: V3, wide: number, tint: number, twin = false) {
  b.within({ at, turn: [0, 0, Math.PI / 2] }, () => {
    for (const o of twin ? [-wide * 0.56, wide * 0.56] : [0]) {
      const h = wide / 2;
      b.lathe([[r - 0.075, o - h], [r - 0.012, o - h], [r, o - h + 0.014], [r, o + h - 0.014], [r - 0.012, o + h], [r - 0.075, o + h]], finish.rubber, {}, 40);
      b.lathe([[r - 0.13, o - h * 0.9], [r - 0.075, o - h], [r - 0.075, o + h], [r - 0.13, o + h * 0.9], [r - 0.13, o - h * 0.9]], p, { tint }, 40);
    }
    const w = twin ? wide * 1.1 : wide * 0.5;
    b.lathe([[0, -w], [0.1, -w], [0.13, -w * 0.5], [0.13, w * 0.5], [0.1, w * 0.8], [0.09, w + 0.05], [0.06, w + 0.08], [0, w + 0.08]], p, { tint }, 20);
    for (let i = 0; i < 10; ++i) {
      const a = (i / 10) * Math.PI * 2;
      b.bar([Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.cos(a) * (r - 0.11), 0, Math.sin(a) * (r - 0.11)], 0.032, p, { tint }, 6, 0.045);
    }
    for (let i = 0; i < 8; ++i) b.add(ball(0.012, 6, 4), finish.iron, { at: [Math.cos(i * 0.785) * 0.075, w + 0.052, Math.sin(i * 0.785) * 0.075] });
  });
}
function headlamp(b: Build, at: V3, r: number, lit: boolean, tint = black) {
  b.within({ at, turn: [Math.PI / 2, 0, 0] }, () => {
    b.lathe([[0, -r * 1.05], [r * 0.4, -r], [r * 0.82, -r * 0.55], [r, 0], [r * 1.08, 0.02], [r * 1.08, 0.05], [r, 0.055]], p, { tint }, 24);
    b.lathe([[r, 0.055], [r * 0.97, 0.045]], finish.brass, {}, 24);
    b.add(new T.CircleGeometry(r * 0.97, 24).rotateX(-Math.PI / 2), lit ? finish.lamp : finish.glass, { at: [0, 0.045, 0] });
    if (!lit) b.lathe([[0, -r * 0.7], [r * 0.6, -r * 0.45], [r * 0.95, 0.03]], finish.steel, {}, 20);
    b.rod(r * 0.3, r * 0.4, p, { at: [0, -r * 0.3, -r * 1.0], tint }, 10);
  });
}
function plate(text: string, w: number, h: number, o: { ink?: string; ground?: string; size?: number } = {}) {
  return painted(w, h, (c, W, H) => {
    if (o.ground) {
      c.fillStyle = o.ground;
      c.fillRect(0, 0, W, H);
    }
    c.fillStyle = o.ink ?? '#cfc9b6';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${H * (o.size ?? 0.8)}px "Gill Sans","Helvetica Neue",Arial,sans-serif`;
    c.fillText(text, W / 2, H * 0.54);
  }, { px: 512, alpha: !o.ground, rough: 0.7 });
}
function on(g: T.Group, m: T.Mesh, at: V3, turn: V3 = [0, 0, 0]) {
  m.position.set(...at);
  m.rotation.set(turn[0], turn[1], turn[2], 'YXZ');
  g.add(m);
}
export function lorry(number: string, lit = false, tilt = true, seed = 1) {
  const b = new Build('Thornycroft J'),
    r = random(seed),
    g = new T.Group(),
    front = 2.1,
    rear = -2.0;
  solidWheel(b, 0.45, [-0.86, 0.45, front], 0.13, green);
  solidWheel(b, 0.45, [0.86, 0.45, front], 0.13, green);
  solidWheel(b, 0.52, [-0.88, 0.52, rear], 0.14, green, true);
  solidWheel(b, 0.52, [0.88, 0.52, rear], 0.14, green, true);
  b.bar([-0.8, 0.45, front], [0.8, 0.45, front], 0.045, finish.iron, {}, 8, 0.06);
  b.bar([-0.8, 0.52, rear], [0.8, 0.52, rear], 0.08, p, { tint: green }, 14);
  b.add(ball(0.24, 18, 12), p, { at: [0, 0.54, rear], tint: green });
  b.bar([0, 0.56, rear], [0, 0.66, 0.9], 0.035, finish.iron);
  // frame and springs
  for (const s of [-1, 1]) {
    b.box(0.07, 0.17, 6.1, p, { at: [s * 0.42, 0.86, -0.25], tint: green });
    for (const z of [front, rear]) for (let i = 0; i < 5; ++i) b.box(0.07, 0.013, 1.3 - i * 0.22, finish.iron, { at: [s * 0.6, 0.7 - i * 0.02 + (z === rear ? 0.06 : 0), z] });
    // mudguards: a flat band bent over the wheel
    b.add(strip([[1.62, 0.62], [1.72, 0.9], [1.95, 1.04], [2.3, 1.03], [2.55, 0.9], [2.66, 0.66]], 0.3), p, { at: [s * 0.88, 0, 0], tint: green });
    b.box(0.34, 0.03, 0.9, finish.timber, { at: [s * 0.9, 0.62, 1.05], tint: 0x5d5746 });
  }
  // bonnet and radiator
  b.box(0.72, 0.52, 1.02, p, { at: [0, 1.22, 2.02], tint: green }, 0.03);
  b.add(extrude([[-0.36, 0], [0.36, 0], [0.33, 0.1], [0.12, 0.2], [-0.12, 0.2], [-0.33, 0.1]], 1.02), p, { at: [0, 1.47, 1.51], tint: green });
  for (const s of [-1, 1]) for (let i = 0; i < 7; ++i) b.box(0.012, 0.26, 0.045, p, { at: [s * 0.366, 1.2, 1.68 + i * 0.11], turn: [0, s * 0.5, 0], tint: 0x3f402a });
  b.box(0.84, 0.86, 0.09, finish.iron, { at: [0, 1.22, 2.58] }, 0.03);
  b.box(0.7, 0.6, 0.02, finish.plain, { at: [0, 1.17, 2.625], tint: 0x17181a });
  for (let i = 0; i < 26; ++i) b.box(0.007, 0.6, 0.022, finish.steel, { at: [-0.34 + i * 0.0272, 1.17, 2.632] });
  b.lathe([[0.085, 0], [0.085, 0.05], [0.06, 0.07], [0.06, 0.1], [0, 0.11]], finish.brass, { at: [0, 1.65, 2.58] }, 16);
  on(g, plate('THORNYCROFT', 0.66, 0.1, { ink: '#b9ad85', ground: '#22231c', size: 0.72 }), [0, 1.56, 2.634]);
  b.bar([0, 0.66, 2.72], [0.12, 0.56, 2.76], 0.016, finish.steel);
  b.bar([0.12, 0.56, 2.76], [0.12, 0.42, 2.76], 0.016, finish.steel);
  b.bar([-0.55, 0.85, 2.72], [0.55, 0.85, 2.72], 0.04, finish.iron, {}, 4, 0.04);
  for (const s of [-1, 1]) {
    headlamp(b, [s * 0.56, 1.24, 2.62], 0.125, lit);
    b.lathe([[0, 0], [0.05, 0], [0.055, 0.02], [0.055, 0.12], [0.035, 0.15], [0.02, 0.18], [0, 0.18]], p, { at: [s * 0.86, 1.52, 1.5], tint: black }, 12);
  }
  // scuttle, floor, seat, wheel, levers
  b.box(1.5, 0.62, 0.04, p, { at: [0, 1.26, 1.47], tint: green });
  b.box(1.9, 0.05, 1.3, finish.boards, { at: [0, 0.98, 0.85], tint: 0x5d5746 });
  b.box(1.8, 0.42, 0.52, p, { at: [0, 1.18, 0.42], tint: green }, 0.02);
  b.box(1.74, 0.13, 0.5, finish.leather, { at: [0, 1.45, 0.42] }, 0.05);
  b.box(1.74, 0.5, 0.12, finish.leather, { at: [0, 1.78, 0.18], turn: [-0.12, 0, 0] }, 0.05);
  b.bar([0.42, 1.15, 1.35], [0.42, 1.66, 0.86], 0.02, finish.steel);
  b.add(ring(0.225, 0.016, 28, 8), finish.timber, { at: [0.42, 1.67, 0.85], turn: [-0.8, 0, 0], tint: 0x3a2517 });
  for (let i = 0; i < 4; ++i) b.within({ at: [0.42, 1.67, 0.85], turn: [-0.8, 0, i * 1.571] }, () => b.bar([0, 0, 0], [0.22, 0, 0], 0.009, finish.steel, {}, 5));
  for (const x of [0.86, 0.94]) b.bar([x, 0.95, 0.75], [x, 1.55, 0.68], 0.012, finish.steel);
  // cab hood: canvas on two hoops
  for (const z of [0.12, 1.3]) b.add(sweep([[-0.9, 1.5, z], [-0.91, 2.15, z], [-0.67, 2.34, z], [0, 2.39, z], [0.67, 2.34, z], [0.91, 2.15, z], [0.9, 1.5, z]], 0.014, 6, 30), finish.iron);
  hood(b, -0.02, 1.5, 0.97, 1.9, 2.2, 2.5, 0x6b6146);
  // body: boarded floor and drop sides
  b.box(2.16, 0.07, 3.75, finish.boards, { at: [0, 1.14, -1.72], tint: 0x6d6550 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; ++i) b.box(0.035, 0.19, 3.75, finish.timber, { at: [s * 1.08, 1.28 + i * 0.2, -1.72], tint: new T.Color(green).multiplyScalar(1.7) });
    for (const z of [-3.5, -2.6, -1.7, -0.8, 0.06]) b.box(0.05, 0.62, 0.06, finish.iron, { at: [s * 1.115, 1.42, z] });
    b.bar([s * 0.8, 1.05, -3.3], [s * 0.8, 1.05, 0.1], 0.05, finish.timber, { tint: 0x5d5746 }, 4, 0.06);
  }
  for (const z of [0.14, -3.58]) for (let i = 0; i < 3; ++i) b.box(2.16, 0.19, 0.035, finish.timber, { at: [0, 1.28 + i * 0.2, z], tint: new T.Color(green).multiplyScalar(1.7) });
  if (tilt) {
    for (let i = 0; i < 5; ++i) {
      const z = 0.05 - i * 0.88;
      b.add(sweep([[-1.02, 1.7, z], [-1.02, 2.3, z], [-0.72, 2.7, z], [0, 2.84, z], [0.72, 2.7, z], [1.02, 2.3, z], [1.02, 1.7, z]], 0.018, 6, 36), finish.timber, { tint: 0x6b5a3e });
    }
    hood(b, -3.66, 0.18, 1.1, 1.62, 2.36, 2.95, 0x6f6549, 5, r);
  } else {
    for (let i = 0; i < 8; ++i) b.box(0.5, 0.28, 0.9, finish.timber, { at: [-0.6 + (i % 3) * 0.58, 1.32 + Math.floor(i / 6) * 0.29, -0.6 - Math.floor((i % 6) / 3) * 1.1], turn: [0, (r() - 0.5) * 0.1, 0], tint: 0xa08a66 });
  }
  b.bar([-0.7, 0.55, -0.4], [-0.7, 0.8, -0.4], 0.02, finish.iron);
  b.box(0.42, 0.34, 0.8, p, { at: [-0.72, 0.78, -0.45], tint: green }, 0.03);
  b.add(sweep([[0.3, 0.75, 1.5], [0.35, 0.7, 0.2], [0.38, 0.62, -1.2]], 0.035, 8), finish.iron);
  g.add(b.finish());
  for (const s of [-1, 1]) on(g, plate(number, 0.86, 0.15), [s * 0.372, 1.4, 2.02], [0, (s * Math.PI) / 2, 0]);
  on(g, plate(number, 0.8, 0.15), [0.45, 1.52, -3.602], [0, Math.PI, 0]);
  return g;
}
// A band along a line in the plane of y and z
function strip(line: [number, number][], w: number) {
  const curve = new T.CatmullRomCurve3(line.map(([z, y]) => new T.Vector3(0, y, z))),
    a: V3[] = [],
    c: V3[] = [];
  for (let i = 0; i <= 24; ++i) {
    const q = curve.getPoint(i / 24);
    a.push([-w / 2, q.y, q.z]);
    c.push([w / 2, q.y, q.z]);
  }
  return skin([a, c], false, true);
}
// Canvas over hoops, sagging between them
function hood(b: Build, z0: number, z1: number, w: number, y0: number, shoulder: number, top: number, tint: number, hoops = 2, r?: () => number) {
  const rows: V3[][] = [],
    n = 28,
    m = hoops * 8;
  for (let i = 0; i <= m; ++i) {
    const u = i / m,
      sag = Math.pow(Math.abs(Math.sin(u * (hoops - 1) * Math.PI)), 0.7) * 0.045,
      row: V3[] = [];
    for (let j = 0; j <= n; ++j) {
      const v = (j / n) * 2 - 1,
        q = Math.abs(v);
      let x: number, y: number;
      if (q > 0.62) {
        const t = (q - 0.62) / 0.38;
        x = w;
        y = T.MathUtils.lerp(shoulder, y0, t);
      } else {
        const a = (q / 0.62) * Math.PI * 0.5;
        x = w * Math.pow(Math.sin(a), 0.8);
        y = shoulder + (top - shoulder) * Math.pow(Math.cos(a), 0.75);
      }
      const low = q > 0.9 ? Math.sin(u * 40) * 0.012 : 0;
      row.push([Math.sign(v) * (x - sag * (q > 0.62 ? 0.7 : 0.2) + low), y - (q < 0.62 ? sag : 0) + (r ? (r() - 0.5) * 0.006 : 0), z0 + (z1 - z0) * u]);
    }
    rows.push(row);
  }
  b.add(skin(rows, false, true), finish.cloth, { tint });
}
export function tender(number: string) {
  const b = new Build('Crossley tender'),
    g = new T.Group(),
    f = 1.72,
    re = -1.7,
    tyre = (at: V3, twin = false) =>
      b.within({ at, turn: [0, 0, Math.PI / 2] }, () => {
        for (const o of twin ? [-0.07, 0.07] : [0]) {
          b.within({ at: [0, o, 0], turn: [Math.PI / 2, 0, 0] }, () => b.add(ring(0.385, 0.056, 36, 12), finish.rubber));
          b.lathe([[0.3, o - 0.035], [0.335, o - 0.045], [0.335, o + 0.045], [0.3, o + 0.035], [0.3, o - 0.035]], p, { tint: green }, 32);
        }
        b.lathe([[0, -0.08], [0.06, -0.08], [0.08, 0], [0.06, 0.1], [0.045, 0.14], [0, 0.14]], p, { tint: green }, 16);
        for (let i = 0; i < 12; ++i) b.bar([Math.cos(i * 0.5236) * 0.05, 0, Math.sin(i * 0.5236) * 0.05], [Math.cos(i * 0.5236) * 0.31, 0, Math.sin(i * 0.5236) * 0.31], 0.016, p, { tint: green }, 6);
      });
  tyre([-0.71, 0.44, f]);
  tyre([0.71, 0.44, f]);
  tyre([-0.72, 0.44, re], true);
  tyre([0.72, 0.44, re], true);
  b.bar([-0.7, 0.44, f], [0.7, 0.44, f], 0.03, finish.iron);
  b.bar([-0.7, 0.44, re], [0.7, 0.44, re], 0.05, finish.iron);
  b.add(ball(0.17, 16, 10), finish.iron, { at: [0, 0.45, re] });
  for (const s of [-1, 1]) {
    b.box(0.05, 0.12, 4.5, p, { at: [s * 0.38, 0.68, -0.2], tint: green });
    b.add(strip([[1.12, 0.62], [1.22, 0.86], [1.5, 0.985], [1.86, 0.97], [2.1, 0.82], [2.18, 0.62]], 0.24), p, { at: [s * 0.74, 0, 0], tint: green });
    b.add(strip([[-2.25, 0.7], [-2.1, 0.9], [-1.75, 0.985], [-1.4, 0.9], [-1.24, 0.68]], 0.34), p, { at: [s * 0.8, 0, 0], tint: green });
    b.box(0.3, 0.025, 2.35, finish.boards, { at: [s * 0.74, 0.56, -0.06], tint: 0x5d5746 });
    headlamp(b, [s * 0.42, 1.0, 2.08], 0.115, false, 0x2a2a22);
    b.box(0.03, 0.3, 1.9, p, { at: [s * 0.8, 1.07, -1.5], tint: green });
    b.box(0.26, 0.05, 1.8, finish.boards, { at: [s * 0.66, 1.22, -1.5], tint: 0x5d5746 });
  }
  // tapered bonnet with a rounded radiator
  const outline = (w: number, h: number): [number, number][] => [[-w, 0], [w, 0], [w, h * 0.72], [w * 0.72, h * 0.95], [0, h], [-w * 0.72, h * 0.95], [-w, h * 0.72]];
  b.add(skin([outline(0.29, 0.58).map(([x, y]): V3 => [x, y + 0.68, 1.95]), outline(0.41, 0.66).map(([x, y]): V3 => [x, y + 0.68, 0.86])], true, true), p, { tint: green });
  b.add(extrude(outline(0.31, 0.62), 0.1), finish.brass, { at: [0, 0.66, 1.94], tint: 0x9d9468 });
  b.add(extrude(outline(0.25, 0.5), 0.01), finish.plain, { at: [0, 0.71, 2.038], tint: 0x141517 });
  b.lathe([[0.05, 0], [0.05, 0.04], [0.03, 0.06], [0, 0.065]], finish.brass, { at: [0, 1.28, 1.99] }, 14);
  b.box(0.06, 0.4, 0.012, finish.iron, { at: [0.13, 0.98, 1.4] });
  b.box(1.2, 0.5, 0.03, p, { at: [0, 1.04, 0.86], tint: green });
  b.box(1.5, 0.04, 1.3, finish.boards, { at: [0, 0.76, 0.2], tint: 0x5d5746 });
  b.box(1.26, 0.3, 0.46, p, { at: [0, 0.93, 0.0], tint: green });
  b.box(1.22, 0.13, 0.48, finish.leather, { at: [0, 1.13, 0.0] }, 0.05);
  b.box(1.22, 0.46, 0.12, finish.leather, { at: [0, 1.42, -0.25], turn: [-0.15, 0, 0] }, 0.05);
  b.bar([0.33, 0.9, 0.8], [0.33, 1.32, 0.36], 0.016, finish.steel);
  b.add(ring(0.2, 0.013, 26, 8), finish.timber, { at: [0.33, 1.33, 0.35], turn: [-0.75, 0, 0], tint: 0x3a2517 });
  b.box(1.62, 0.05, 2.0, finish.boards, { at: [0, 0.9, -1.5], tint: 0x5d5746 });
  b.box(1.62, 0.34, 0.03, p, { at: [0, 1.09, -0.52], tint: green });
  b.box(1.62, 0.34, 0.03, p, { at: [0, 1.09, -2.5], tint: green });
  for (const z of [-2.44, -1.5, -0.55, 0.75]) b.add(sweep([[-0.79, 1.2, z], [-0.8, 1.75, z], [-0.55, 2.02, z], [0, 2.09, z], [0.55, 2.02, z], [0.8, 1.75, z], [0.79, 1.2, z]], 0.013, 6, 28), finish.timber, { tint: 0x6b5a3e });
  hood(b, -2.52, 0.86, 0.82, 1.5, 1.76, 2.12, 0x746a4c, 4);
  b.box(1.2, 0.42, 0.012, finish.glass, { at: [0, 1.52, 0.9] });
  b.within({ at: [0.98, 0.98, 0.36], turn: [0, 0, 0] }, () => b.add(ring(0.385, 0.056, 30, 10), finish.rubber, { turn: [0, Math.PI / 2, 0] }));
  g.add(b.finish());
  for (const s of [-1, 1]) on(g, plate(number, 0.6, 0.11), [s * 0.4, 1.04, 1.28], [0, s * (Math.PI / 2 - 0.1), 0]);
  return g;
}
export function motorcycle() {
  const b = new Build('Triumph H'),
    k = 0x4b4a35,
    w = (z: number) => {
      b.add(ring(0.315, 0.03, 36, 10), finish.rubber, { at: [0, 0.345, z], turn: [0, Math.PI / 2, 0] });
      b.add(ring(0.285, 0.012, 36, 6), p, { at: [0, 0.345, z], turn: [0, Math.PI / 2, 0], tint: k });
      for (let i = 0; i < 20; ++i) {
        const a = (i / 20) * 6.283;
        b.bar([(i % 2 ? 1 : -1) * 0.03, 0.345, z], [0, 0.345 + Math.sin(a) * 0.28, z + Math.cos(a) * 0.28], 0.0022, finish.steel, {}, 3);
      }
      b.bar([-0.06, 0.345, z], [0.06, 0.345, z], 0.03, finish.steel, {}, 12);
      b.add(strip([[z - 0.36, 0.36], [z - 0.26, 0.62], [z, 0.725], [z + 0.24, 0.63], [z + 0.34, 0.42]], 0.09), p, { tint: k });
    };
  w(0.7);
  w(-0.68);
  const t = (a: V3, c: V3, r = 0.014) => b.bar(a, c, r, p, { tint: black }, 8);
  t([0, 0.8, 0.42], [0, 0.78, -0.18]);
  t([0, 0.67, 0.46], [0, 0.62, -0.16]);
  t([0, 0.67, 0.46], [0, 0.26, 0.26]);
  t([0, 0.78, -0.18], [0, 0.25, -0.08]);
  t([0, 0.25, 0.26], [0, 0.25, -0.1]);
  for (const s of [-0.055, 0.055]) {
    t([s, 0.25, -0.1], [s, 0.345, -0.68]);
    t([s, 0.62, -0.18], [s, 0.345, -0.68], 0.009);
    t([s, 0.87, 0.47], [s, 0.345, 0.7], 0.011);
    t([s, 0.72, -1.02], [s, 0.345, -0.68], 0.008);
    t([s, 0.72, -1.02], [s, 0.7, -0.4], 0.008);
  }
  t([0, 0.6, 0.5], [0, 0.94, 0.38], 0.022);
  b.box(0.13, 0.15, 0.55, p, { at: [0, 0.725, 0.13], tint: k }, 0.03);
  b.lathe([[0, -0.09], [0.12, -0.09], [0.13, -0.04], [0.13, 0.04], [0.12, 0.09], [0, 0.09]], finish.steel, { at: [0, 0.31, 0.08], turn: [0, 0, Math.PI / 2] }, 20);
  for (let i = 0; i < 9; ++i) b.rod(0.068 - (i > 6 ? 0.01 : 0), 0.008, finish.iron, { at: [0, 0.41 + i * 0.02, 0.1] }, 18);
  b.rod(0.045, 0.2, finish.iron, { at: [0, 0.4, 0.1] }, 14);
  b.box(0.12, 0.14, 0.14, finish.steel, { at: [0, 0.3, -0.13] }, 0.02);
  b.add(sweep([[0.05, 0.5, 0.16], [0.09, 0.48, 0.28], [0.1, 0.3, 0.32], [0.1, 0.2, 0.1], [0.1, 0.24, -0.5]], 0.017, 8), finish.steel);
  b.box(0.17, 0.05, 0.26, finish.leather, { at: [0, 0.83, -0.27], turn: [0.08, 0, 0] }, 0.02);
  for (const s of [-1, 1]) {
    b.add(sweep([[0, 0.95, 0.38], [s * 0.18, 1.0, 0.4], [s * 0.3, 0.97, 0.25], [s * 0.33, 0.94, 0.05]], 0.011, 7), finish.steel);
    b.bar([s * 0.33, 0.94, 0.1], [s * 0.335, 0.935, -0.04], 0.016, finish.rubber);
    b.box(0.13, 0.26, 0.3, finish.leather, { at: [s * 0.16, 0.56, -0.74] }, 0.02);
    b.box(0.09, 0.02, 0.06, finish.rubber, { at: [s * 0.13, 0.25, 0.02] });
  }
  headlamp(b, [0, 0.86, 0.6], 0.075, false);
  b.box(0.3, 0.015, 0.34, p, { at: [0, 0.73, -0.8], tint: black });
  return b.finish();
}
