// The marble gate of 1303 (1885-86), measured from photographs of the restored building.
import * as T from 'three';
import { Build, ball, extrude, ring, skin, sweep, type V3 } from '../render/kit.ts';
import { finish, type Finish } from '../render/materials.ts';
import { archivolt, cornice, moulding, painted, planks, wall, type Opening } from './parts.ts';
import { random } from '../render/kit.ts';
import { solid } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { hang } from './parts.ts';

export const face = 1.6;
const gilt: Finish = { surface: 'brass', wet: 0.6, free: true, color: 0xa98c50, rough: 1.15 };
const dark = 0x1c2622;
const right = ['مهر رخشان خلافت شه انجم لشکر', 'ایلدی جند ظفرپیکرینی سرتاپا', 'صنع تدبیر ترقی اثر لطفندن', 'بریسی تاج مجوهر بریسی سرتاسر', 'اسکی فسخانه‌یی توسیع ایدرك قیلدی جدید'],
  left = ['آسمانجاه حمید خان مقدس دیهیم', 'جامه پوش نسق نور نظام و تنظیم', 'منبع ثوب جیوش اولدی بو بنای عظیم', 'قیلدی مختار ایکی تاریخ مکمل ترقیم', 'جندینه یاپدی چوقه فابریقه‌سی شاه کریم'];

function verses(lines: string[]) {
  return painted(
    1.34, 1.02,
    (c, W, H) => {
      c.fillStyle = '#c9ab62';
      c.fillRect(0, 0, W, H);
      const rowH = H * 0.158;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      lines.forEach((t, i) => {
        const y = H * 0.03 + i * (rowH + H * 0.02);
        c.fillStyle = '#10201d';
        c.beginPath();
        c.roundRect(W * 0.04, y, W * 0.92, rowH, rowH * 0.42);
        c.fill();
        c.fillStyle = '#dcbd74';
        let px = rowH * 0.62;
        c.font = `${px}px "Farisi","DecoType Naskh","Geeza Pro",serif`;
        const w = c.measureText(t).width;
        if (w > W * 0.84) c.font = `${(px *= (W * 0.84) / w)}px "Farisi","DecoType Naskh","Geeza Pro",serif`;
        c.fillText(t, W / 2, y + rowH * 0.5);
      });
      c.fillStyle = '#10201d';
      c.beginPath();
      c.roundRect(W * 0.41, H * 0.925, W * 0.18, H * 0.055, H * 0.02);
      c.fill();
      c.fillStyle = '#dcbd74';
      c.font = `${H * 0.05}px "DecoType Naskh","Geeza Pro",serif`;
      c.fillText('۱۳۰۳', W / 2, H * 0.953);
    },
    { px: 1024, rough: 0.55 },
  );
}
// The Sultan's cipher, drawn from its strokes
function tughra(size: number) {
  return painted(
    size, size,
    (c, W) => {
      c.fillStyle = '#0f1d1a';
      c.fillRect(0, 0, W, W);
      c.translate(W / 2, W / 2);
      c.scale(W / 200, W / 200);
      c.strokeStyle = c.fillStyle = '#d8b766';
      c.lineCap = 'round';
      const s = (w: number, d: string) => {
        c.lineWidth = w;
        c.stroke(new Path2D(d));
      };
      for (const [x, k] of [[-14, 0], [-2, 4], [10, 8]]) {
        s(3.4, `M${x} ${-58 + k} C${x + 3} ${-30} ${x + 5} -10 ${x + 9} 26`);
        s(2, `M${x} ${-58 + k} C${x + 14} ${-46 + k} ${x + 10} ${-22 + k} ${x + 20} ${-8 + k}`);
      }
      s(3.6, 'M24 26 C-10 44 -76 36 -72 4 C-68 -24 -16 -22 8 2 C24 20 50 22 80 12');
      s(3, 'M20 34 C-8 34 -52 28 -50 6 C-48 -10 -14 -8 6 12 C22 26 48 28 74 20');
      for (const d of ['M-22 40 C-10 30 0 50 12 40 S30 30 36 42', 'M-18 52 C-6 42 6 60 18 50 S32 44 34 50', 'M-10 62 C0 54 12 70 24 58', 'M-26 34 C-20 26 -8 30 -4 24', 'M-2 24 C6 18 12 34 22 26']) s(3.1, d);
      c.beginPath();
      c.arc(56, -20, 12, 0, 7);
      c.lineWidth = 1.5;
      c.stroke();
      c.font = '10px "DecoType Naskh","Geeza Pro",serif';
      c.textAlign = 'center';
      c.fillText('الغازی', 56, -17);
    },
    { px: 512, rough: 0.5 },
  );
}
function column(b: Build, x: number, z: number, y: number, h: number, r: number) {
  const f = finish.marble;
  b.box(r * 3, 0.16, r * 3, f, { at: [x, y + 0.08, z] }, 0.015);
  b.lathe([[r * 1.42, 0], [r * 1.46, 0.05], [r * 1.42, 0.1], [r * 1.18, 0.12], [r * 1.16, 0.16], [r * 1.28, 0.19], [r * 1.28, 0.23], [r * 1.04, 0.27]], f, { at: [x, y + 0.16, z] }, 28);
  b.add(new T.CylinderGeometry(r * 0.86, r, h - 0.75, 32, 6), f, { at: [x, y + 0.43 + (h - 0.75) / 2, z], uv: 'keep', uvScale: 1.6 });
  b.lathe([[r * 0.86, 0], [r * 0.98, 0.02], [r * 0.98, 0.05], [r * 0.86, 0.07], [r * 0.86, 0.17], [r * 1.05, 0.19], [r * 1.3, 0.25], [r * 1.32, 0.27]], f, { at: [x, y + h - 0.41, z] }, 28);
  b.box(r * 2.9, 0.13, r * 2.9, f, { at: [x, y + h - 0.075, z] }, 0.012);
}
function urn(b: Build, x: number, y: number, z: number, k: number) {
  b.lathe([[0.2, 0], [0.2, 0.05], [0.1, 0.09], [0.08, 0.16], [0.14, 0.2], [0.24, 0.27], [0.3, 0.37], [0.31, 0.43], [0.2, 0.47], [0.13, 0.5], [0.16, 0.56], [0.12, 0.66], [0.05, 0.74], [0.03, 0.8], [0, 0.86]], finish.marble, { at: [x, y, z], scale: k }, 24);
  for (let i = 0; i < 14; ++i) {
    const a = (i / 14) * Math.PI * 2;
    b.add(sweep([[Math.cos(a) * 0.12, 0.19, Math.sin(a) * 0.12], [Math.cos(a) * 0.27, 0.29, Math.sin(a) * 0.27], [Math.cos(a) * 0.325, 0.4, Math.sin(a) * 0.325], [Math.cos(a) * 0.35, 0.45, Math.sin(a) * 0.35]], 0.028, 5, 6), finish.marble, { at: [x, y, z], scale: k });
  }
}
// Gilded arms of the Ottoman state, in relief
function arms(b: Build, at: V3) {
  b.within({ at }, () => {
    const n = 34;
    for (let i = 0; i < n; ++i) {
      const a = Math.PI * (0.02 + (0.96 * i) / (n - 1)),
        l = 0.74 + (i % 2 ? 0 : 0.045);
      b.add(extrude([[0.16, -0.012], [l, -0.036], [l + 0.03, 0], [l, 0.036], [0.16, 0.012]], 0.045 + (i % 2) * 0.02), gilt, { at: [0, 0.18, 0], turn: [0, 0, a] });
    }
    // flags
    for (const s of [-1, 1]) {
      const rows: V3[][] = [];
      for (let i = 0; i <= 8; ++i) {
        const u = i / 8,
          row: V3[] = [];
        for (let j = 0; j <= 14; ++j) {
          const v = j / 14;
          row.push([s * (0.16 + 0.62 * (1 - v) * (0.55 + 0.45 * u) + 0.05 * Math.sin(v * 5)), 0.5 * u * (1 - v * 0.8) + 0.02 - v * (0.42 - 0.1 * u), 0.05 + 0.028 * Math.sin(v * 13 + u * 2.4)]);
        }
        rows.push(row);
      }
      b.add(skin(rows, false, true), finish.plain, { tint: s > 0 ? 0x7d1712 : 0x12302a });
      b.bar([s * 0.14, -0.06, 0.03], [s * 0.9, 0.62, 0.05], 0.014, gilt);
      b.add(ball(0.03), gilt, { at: [s * 0.91, 0.64, 0.05] });
      b.add(ring(0.045, 0.011, 16, 6, 4.4), gilt, { at: [s * 0.5, 0.03, 0.09], turn: [0, 0, 0.9] });
      // spears, axes, a cannon, scales, flowers
      for (let k = 0; k < 4; ++k) {
        const y = 0.52 - k * 0.17,
          x = s * (1.02 - k * 0.015);
        b.bar([s * 0.66, y - 0.16, 0.02], [x, y, 0.03], 0.011, gilt);
        b.add(extrude([[0, -0.04], [0.13, 0], [0, 0.04]], 0.02), gilt, { at: [x, y, 0.02], turn: [0, 0, s > 0 ? 0.24 : Math.PI - 0.24] });
      }
    }
    b.bar([0.5, -0.3, 0.07], [0.99, -0.36, 0.07], 0.068, gilt, {}, 16);
    for (const [x, y] of [[0.42, -0.52], [0.55, -0.52], [0.485, -0.42]]) b.add(ball(0.06), gilt, { at: [x, y, 0.05] });
    b.add(sweep([[0.45, -0.32, 0.05], [0.7, -0.5, 0.06], [0.98, -0.55, 0.05]], 0.016, 5), gilt);
    const r = random(5);
    for (let i = 0; i < 15; ++i) {
      const x = -0.6 + r() * 0.26,
        y = -0.3 + r() * 0.3;
      for (let p = 0; p < 5; ++p) b.add(ball(0.03, 8, 6), gilt, { at: [x + Math.cos(p * 1.257) * 0.032, y + Math.sin(p * 1.257) * 0.032, 0.07 + r() * 0.03], scale: [1, 1, 0.5] });
    }
    b.bar([-0.9, -0.1, 0.03], [-0.9, -0.3, 0.03], 0.008, gilt);
    b.bar([-1.02, -0.14, 0.03], [-0.78, -0.14, 0.03], 0.008, gilt);
    for (const x of [-1.0, -0.8]) b.lathe([[0, 0], [0.04, 0.01], [0.055, 0.035]], gilt, { at: [x, -0.33, 0.04] }, 12);
    b.box(0.2, 0.11, 0.05, finish.plain, { at: [-0.92, -0.47, 0.03], turn: [0, 0, 0.12], tint: 0x6a1c14 });
    b.add(sweep([[-0.5, -0.4, 0.04], [-0.4, -0.5, 0.05], [-0.24, -0.5, 0.05], [-0.16, -0.38, 0.04]], 0.018, 6), gilt);
    // shield
    b.add(ring(0.19, 0.028, 36, 8), finish.plain, { at: [0, -0.16, 0.1], tint: 0x6f1812 });
    b.add(ring(0.225, 0.012, 36, 6), gilt, { at: [0, -0.16, 0.1] });
    b.add(ring(0.15, 0.010, 30, 6), gilt, { at: [0, -0.16, 0.11] });
    for (let i = 0; i < 12; ++i) b.bar([0, -0.16, 0.11], [Math.cos(i * 0.5236) * 0.15, -0.16 + Math.sin(i * 0.5236) * 0.15, 0.11], 0.012, gilt, {}, 5);
    b.add(ball(0.045), gilt, { at: [0, -0.16, 0.12] });
    // garland with hanging orders
    for (let i = 0; i < 6; ++i) {
      const x = -0.95 + i * 0.38,
        s = i < 3 ? 1 : -1;
      const spiral: V3[] = [];
      for (let k = 0; k <= 22; ++k) {
        const a = k * 0.42,
          q = 0.15 * (1 - k / 30);
        spiral.push([x + s * Math.cos(a) * q, -0.8 + Math.sin(a) * q * 0.85, 0.02 + k * 0.0012]);
      }
      b.add(sweep(spiral, 0.017, 6, 66), gilt);
      b.add(ball(0.035, 8, 6), gilt, { at: [x, -0.8, 0.05] });
      for (const a of [0.6, 1.9, 4.3]) b.add(ball(0.04, 8, 6), gilt, { at: [x + Math.cos(a) * 0.17, -0.8 + Math.sin(a) * 0.15, 0.03], scale: [1.5, 0.6, 0.5], turn: [0, 0, a + 1.2] });
    }
    for (let i = 0; i < 5; ++i) {
      const x = -0.92 + i * 0.46;
      b.bar([x, -0.92, 0.03], [x, -1.0, 0.03], 0.009, gilt, {}, 5);
      for (let k = 0; k < 8; ++k) b.add(extrude([[0, -0.012], [0.07, 0], [0, 0.012]], 0.02), gilt, { at: [x, -1.06, 0.02], turn: [0, 0, k * 0.785] });
    }
  });
}

export function gate(c: Context) {
  const all = new T.Group(),
    b = new Build('Gate'),
    m = finish.marble,
    r = random(1303);
  const centre: Opening = { x: 0, y: 0, top: 3.95, w: 2.5 },
    sides: Opening[] = [-5.9, 5.9].map((x) => ({ x, y: 0, top: 4.0, w: 2.1 }));
  // porch wall in rubble with brick courses, corners in dressed stone
  wall(b, -9.1, 9.1, 0, 6.2, face, 0.7, finish.rubble, [centre, ...sides]);
  for (const s of [-1, 1]) {
    for (let y = 0, i = 0; y < 6.1; ++i) {
      const h = Math.min(0.52 + r() * 0.16, 6.2 - y);
      b.box(1, h - 0.012, 0.84, finish.stone, { at: [s * 9.56, y + h / 2, face - 0.36] }, 0.02);
      y += h;
    }
    b.box(0.72, 6.2, face, finish.rubble, { at: [s * 9.55, 3.1, face / 2 - 0.02] });
    b.box(1.14, 0.42, 0.98, finish.stone, { at: [s * 9.56, 0.21, face - 0.34] }, 0.03);
  }
  for (const o of sides) {
    archivolt(b, o, 0.3, 0.12, face, finish.stone);
    // brick ring in the depth of the arch
    b.box(0.1, o.top, 0.72, finish.brick, { at: [o.x - o.w / 2 - 0.02, o.top / 2, face - 0.34] });
    b.box(0.1, o.top, 0.72, finish.brick, { at: [o.x + o.w / 2 + 0.02, o.top / 2, face - 0.34] });
  }
  for (const [a, z] of [[-9.1, -7.2], [-4.6, -3.35], [3.35, 4.6], [7.2, 9.1]]) b.box(z - a, 0.24, 0.16, finish.stone, { at: [(a + z) / 2, 3.95, face + 0.08] }, 0.02);
  // marble frame of the portal
  b.add(extrude([[-3.35, 0], [-1.25, 0], [-1.25, 3.95], ...Array.from({ length: 19 }, (_, i): [number, number] => [-Math.cos((i / 18) * Math.PI) * 1.25, 3.95 + Math.sin((i / 18) * Math.PI) * 1.25]), [1.25, 0], [3.35, 0], [3.35, 5.62], [-3.35, 5.62]], 0.16), finish.stone, { at: [0, 0, face - 0.02] });
  archivolt(b, centre, 0.34, 0.12, face + 0.14, m, 0);
  b.add(extrude([[-0.16, 0], [0.16, 0], [0.24, 0.62], [-0.24, 0.62]], 0.24), m, { at: [0, 5.12, face + 0.12] });
  for (const s of [-1, 1]) {
    b.box(2.0, 0.55, 0.9, finish.stone, { at: [s * 2.4, 0.275, face + 0.46] }, 0.025);
    column(b, s * 1.82, face + 0.5, 0.55, 5.05, 0.2);
    column(b, s * 2.95, face + 0.5, 0.55, 5.05, 0.2);
    solid(s * 1.4, s * 3.4, face, face + 0.95);
    // the entablature steps forward over each pair of columns
    b.box(1.75, 0.3, 0.72, m, { at: [s * 2.38, 5.76, face + 0.4] }, 0.012);
    moulding(b, cornice(0.42, 0.32), s * 2.38 - 1.02, s * 2.38 + 1.02, 5.9, face + 0.76, m);
    b.box(2.04, 0.42, 0.74, m, { at: [s * 2.38, 6.11, face + 0.4] });
    for (const e of [-1, 1]) b.box(0.18, 0.2, 0.98, m, { at: [s * 2.38 + e * 1.07, 6.22, face + 0.5] });
  }
  b.box(2.8, 0.3, 0.18, m, { at: [0, 5.76, face + 0.12] });
  moulding(b, cornice(0.42, 0.28), -9.95, 9.95, 5.9, face + 0.05, finish.stone);
  b.box(20.1, 0.42, face + 0.05, finish.stone, { at: [0, 6.11, face / 2] });
  // brick attic, and the hall's own wall behind it
  b.box(20.1, 1.5, 0.7, finish.brick, { at: [0, 5.45, -0.36] });
  b.box(19.6, 1.95, 0.62, finish.brick, { at: [0, 7.29, face - 0.36] });
  moulding(b, cornice(0.4, 0.26), -9.85, 9.85, 8.2, face - 0.04, finish.stone);
  b.box(19.7, 0.4, 0.66, finish.stone, { at: [0, 8.4, face - 0.37] });
  for (const s of [-1, 1]) {
    b.box(0.62, 0.3, 0.62, finish.stone, { at: [s * 9.45, 8.75, face - 0.36] }, 0.03);
    b.lathe([[0.26, 0], [0.14, 0.08], [0.17, 0.16], [0.3, 0.3], [0.27, 0.48], [0.12, 0.78], [0.05, 0.98], [0, 1.02]], finish.stone, { at: [s * 9.45, 8.9, face - 0.36] }, 16);
  }
  // marble field with the arms
  b.box(5.7, 2.2, 0.22, m, { at: [0, 7.4, face + 0.02] });
  for (const s of [-1, 1]) {
    b.box(1.75, 0.34, 0.4, m, { at: [s * 2.2, 6.5, face + 0.14] }, 0.015);
    b.box(1.55, 1.3, 0.3, m, { at: [s * 2.2, 7.3, face + 0.14] }, 0.01);
    moulding(b, cornice(0.52, 0.3), s * 2.2 - 0.98, s * 2.2 + 0.98, 7.98, face + 0.28, m);
    b.box(1.96, 0.52, 0.32, m, { at: [s * 2.2, 8.24, face + 0.13] });
    const v = verses(s > 0 ? right : left);
    v.position.set(s * 2.2, 7.36, face + 0.303);
    all.add(v);
  }
  arms(b, [0, 7.55, face + 0.14]);
  const oval = tughra(0.36);
  oval.geometry = new T.CircleGeometry(0.18, 32);
  oval.position.set(0, 7.75, face + 0.235);
  oval.scale.set(1.1, 0.95, 1);
  all.add(oval);
  // pediment: scrolls, twin pillars, and the round head with the cipher
  const pz = face - 0.05;
  for (const s of [-1, 1]) {
    const e: [number, number][] = [[1.95, 0]];
    for (let i = 0; i <= 14; ++i) {
      const t = i / 14;
      e.push([3.75 - 0.42 * (1 - Math.cos(t * 4.2)) * 0.9, 0.42 + 0.42 * Math.sin(t * 3.0) + (t > 0.85 ? -0.02 : 0)]);
    }
    e.push([3.0, 1.0], [2.86, 1.28], [2.72, 1.6], [2.62, 1.95], [1.95, 2.05]);
    b.add(extrude([[1.95, 0], [3.72, 0], ...e.slice(1)], 0.3), m, { at: [0, 8.6, pz - 0.15], scale: [s, 1, 1] });
    const spiral: V3[] = [];
    for (let k = 0; k <= 30; ++k) spiral.push([s * (3.34 + Math.cos(k * 0.5 + 0.8) * 0.4 * (1 - k / 36)), 9.02 + Math.sin(k * 0.5 + 0.8) * 0.4 * (1 - k / 36), pz + 0.17]);
    b.add(sweep(spiral, 0.045, 7, 90), m);
    b.add(sweep([[s * 3.0, 9.55, pz + 0.16], [s * 2.86, 9.85, pz + 0.16], [s * 2.7, 10.2, pz + 0.16], [s * 2.62, 10.55, pz + 0.16]], 0.05, 6), m);
    for (const x of [1.72, 2.5]) {
      b.box(0.46, 0.18, 0.5, m, { at: [s * x, 8.69, pz + 0.14] }, 0.012);
      b.box(0.36, 1.72, 0.4, m, { at: [s * x, 9.6, pz + 0.13] }, 0.012);
      b.box(0.44, 0.09, 0.48, m, { at: [s * x, 10.2, pz + 0.14] }, 0.01);
      b.box(0.4, 0.2, 0.44, m, { at: [s * x, 10.36, pz + 0.14] });
      for (let i = 0; i < 6; ++i) b.box(0.03, 0.17, 0.03, m, { at: [s * x - 0.16 + i * 0.064, 10.36, pz + 0.37] });
      b.box(0.5, 0.1, 0.54, m, { at: [s * x, 10.52, pz + 0.14] }, 0.01);
    }
    b.box(1.5, 2.05, 0.3, m, { at: [s * 2.1, 9.6, pz - 0.02] });
    moulding(b, cornice(0.4, 0.28), s * 2.08 - 0.88, s * 2.08 + 0.88, 10.56, pz + 0.36, m);
    b.box(1.76, 0.4, 0.6, m, { at: [s * 2.08, 10.76, pz + 0.07] });
    urn(b, s * 2.3, 10.96, pz + 0.06, 1.15);
  }
  const head: [number, number][] = [[-1.5, 0], [1.5, 0]];
  for (let i = 0; i <= 24; ++i) head.push([Math.cos((i / 24) * Math.PI) * 1.5, 2.3 + Math.sin((i / 24) * Math.PI) * 1.5]);
  b.add(extrude(head, 0.3), m, { at: [0, 8.6, pz - 0.15] });
  archivolt(b, { x: 0, y: 8.6, top: 10.85, w: 2.72 }, 0.42, 0.42, pz + 0.12, m);
  for (const [q, t] of [[1.18, 0.05], [0.88, 0.06], [0.56, 0.075], [0.42, 0.045]]) b.add(ring(q, t, 48, 8), m, { at: [0, 10.62, pz + 0.16] });
  for (let i = 0; i < 26; ++i) b.add(ball(0.03, 8, 6), m, { at: [Math.cos(i * 0.2417) * 0.49, 10.62 + Math.sin(i * 0.2417) * 0.49, pz + 0.19] });
  const seal = tughra(0.8);
  seal.geometry = new T.CircleGeometry(0.4, 40);
  seal.position.set(0, 10.62, pz + 0.18);
  all.add(seal);
  // scallop shell
  b.box(0.9, 0.24, 0.5, m, { at: [0, 12.76, pz + 0.12] }, 0.03);
  for (let i = 0; i < 9; ++i) {
    const a = Math.PI * (0.06 + (0.88 * i) / 8);
    b.add(sweep([[0, 12.86, pz + 0.18], [Math.cos(a) * 0.3, 12.86 + Math.sin(a) * 0.34, pz + 0.3], [Math.cos(a) * 0.52, 12.86 + Math.sin(a) * 0.6, pz + 0.24]], 0.062, 7, 8), m);
  }
  b.add(sweep([[-0.62, 12.8, pz + 0.2], [-0.72, 13, pz + 0.2], [-0.56, 13.02, pz + 0.2]], 0.05, 6), m);
  b.add(sweep([[0.62, 12.8, pz + 0.2], [0.72, 13, pz + 0.2], [0.56, 13.02, pz + 0.2]], 0.05, 6), m);
  // floor and ceiling of the porch
  b.box(18.9, 0.3, face + 0.5, finish.slabs, { at: [0, -0.1, face / 2 + 0.1] });
  b.box(18.6, 0.1, 0.95, finish.boardsIn, { at: [0, 5.65, 0.45], tint: 0x6b6558 });
  // solids of the porch wall
  for (const [x0, x1] of [[-10.1, -6.95], [-4.85, -1.25], [1.25, 4.85], [6.95, 10.1]]) solid(x0, x1, face - 0.72, face + 0.02);
  for (const s of [-1, 1]) solid(s * 9.1, s * 10.1, 0, face);
  // iron-bound doors, both leaves swung inwards
  b.within({ at: [-1.24, 0, -0.42], turn: [0, 1.22, 0] }, () => door(b, 0.62, 0, 0));
  b.within({ at: [1.24, 0, -0.42], turn: [0, -1.42, 0] }, () => door(b, -0.62, 0, 0));
  solid(-1.25, -1.0, -1.6, -0.4, 4);
  solid(1.1, 1.3, -1.7, -0.4, 4);
  hang(b, c.lamps, [0, 4.55, face + 0.92], 9, { shadow: true, reach: 26, flicker: 0.05 });
  b.bar([0, 5.3, face + 0.2], [0, 4.6, face + 0.92], 0.014, finish.iron);
  all.add(b.finish());
  return all;
}
function door(b: Build, x: number, z: number, lift: number) {
  const r = random(9 + x);
  b.within({ at: [x, lift, z] }, () => {
    planks(b, 0, 0.03, 1.22, 3.85, 0, finish.boards, r, 0x4d5a4c, 0.004, 0.06);
    for (const y of [0.35, 1.5, 2.7, 3.6]) {
      b.box(1.2, 0.09, 0.016, finish.iron, { at: [0, y, 0.04] });
      b.box(1.2, 0.09, 0.016, finish.iron, { at: [0, y, -0.04] });
      for (let i = 0; i < 6; ++i) b.add(ball(0.017, 8, 6), finish.iron, { at: [-0.52 + i * 0.208, y, 0.052] });
    }
    b.box(1.2, 0.14, 0.045, finish.timber, { at: [0, 2.1, -0.055], turn: [0, 0, 0.9], tint: dark });
    b.add(ring(0.07, 0.012, 16, 6), finish.iron, { at: [0.45, 1.15, 0.075] });
  });
}
