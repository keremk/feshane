// The marble gate of 1303 (1885-86), measured from photographs of the restored building.
import * as T from 'three';
import { Build, ball, extrude, ring, sweep, random, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { archivolt, cornice, moulding, painted, planks, wall, type Opening } from './parts.ts';
import { arms, finial, scallop, tughra } from './relief.ts';
import { decks, solid } from '../render/walk.ts';
import type { Context } from '../world.ts';
import { hang } from './parts.ts';

// The porch is a through passage. The depth is estimated from the width
// of the return arch against the corner stonework in the side elevation.
export const face = 6.35;
const dark = 0x1c2622;
const right = ['مهر رخشان خلافت شه انجم لشکر', 'ایلدی جند ظفرپیکرینی سرتاپا', 'صنع تدبیر ترقی اثر لطفندن', 'بریسی تاج مجوهر بریسی سرتاسر', 'اسکی فسخانه‌یی توسیع ایدرك قیلدی جدید'],
  left = ['آسمانجاه حمید خان مقدس دیهیم', 'جامه پوش نسق نور نظام و تنظیم', 'منبع ثوب جیوش اولدی بو بنای عظیم', 'قیلدی مختار ایکی تاریخ مکمل ترقیم', 'جندینه یاپدی چوقه فابریقه‌سی شاه کریم'];

function verses(lines: string[]) {
  return painted(
    1.42, 1.09,
    (c, W, H) => {
      // The inscriptions are inset separately into the marble.
      c.strokeStyle = '#ac894d';
      c.lineWidth = H * .005;
      const rowH = H * 0.158;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      lines.forEach((t, i) => {
        const y = H * 0.03 + i * (rowH + H * 0.02);
        c.fillStyle = '#031b18';
        c.beginPath();
        c.roundRect(W * 0.04, y, W * 0.92, rowH, rowH * 0.33);
        c.fill();
        c.stroke();
        c.fillStyle = '#f2d69b';
        let px = rowH * 0.735;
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
    { px: 1536, rough: .53, alpha: true },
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
export function gate(c: Context) {
  const all = new T.Group(),
    b = new Build('Gate'),
    m = finish.marble,
    r = random(1303);
  const centre: Opening = { x: 0, y: 0, top: 3.95, w: 2.5 },
    sides: Opening[] = [-5.9, 5.9].map((x) => ({ x, y: 0, top: 4.0, w: 2.1 }));
  // Render over the banded masonry, with dressed stone on the corners
  wall(b, -9.1, 9.1, 0, 6.2, face, .88, finish.washedStone, [centre, ...sides]);
  const end = { x: 0, w: 1.98, y: 0, top: 4.0 }, half = (face - .76) / 2;
  for (const s of [-1, 1]) {
    for (let y = 0, i = 0; y < 6.1; ++i) {
      const h = Math.min(0.52 + r() * 0.16, 6.2 - y);
      b.box(1, h - 0.012, 0.84, finish.stone, { at: [s * 9.56, y + h / 2, face - 0.36] }, 0.02);
      y += h;
    }
    b.within({ at: [s * 9.96, 0, half], turn: [0, s * Math.PI / 2, 0] }, () => {
      wall(b, -half, half, 0, 6.13, 0, .88, finish.washedStone, [end]);
      archivolt(b, end, .24, .093, 0, finish.stone);
      for (const k of [-1, 1]) {
        b.box(half - .89, .22, .165, finish.stone, { at: [k * (half + .89) / 2, 3.95, .063] }, .014);
        b.box(.135, .21, .92, finish.stone, { at: [k * .97, 3.95, -.45] }, .009);
      }
      moulding(b, cornice(.42, .28), -half - .76, half + .76, 5.9, .01, finish.stone);
      b.box(half * 2 + .12, 1.96, .64, finish.washedBrick, { at: [0, 7.295, -.48] });
      moulding(b, cornice(.4, .26), -half - .68, half + .68, 8.2, -.13, finish.stone);
      b.box(half * 2, .4, .66, finish.stone, { at: [0, 8.4, -.47] });
    });
    b.box(1.14, 0.42, 0.98, finish.stone, { at: [s * 9.56, 0.21, face - 0.34] }, 0.03);
  }
  for (const o of sides) {
    archivolt(b, o, 0.3, 0.12, face, finish.stone);
    // brick ring in the depth of the arch
    b.box(0.1, o.top, 0.72, finish.brick, { at: [o.x - o.w / 2 - 0.02, o.top / 2, face - 0.34] });
    b.box(0.1, o.top, 0.72, finish.brick, { at: [o.x + o.w / 2 + 0.02, o.top / 2, face - 0.34] });
    for (const k of [-1, 1]) b.box(.17, .24, 1.04, finish.stone, { at: [o.x + k * 1.01, 3.95, face - .37] }, .01);
  }
  for (const [a, z] of [[-9.1, -7.2], [-4.6, -3.35], [3.35, 4.6], [7.2, 9.1]]) b.box(z - a, 0.24, 0.16, finish.stone, { at: [(a + z) / 2, 3.95, face + 0.08] }, 0.02);
  // marble frame of the portal
  b.add(extrude([[-3.35, 0], [-1.25, 0], [-1.25, 3.95], ...Array.from({ length: 19 }, (_, i): [number, number] => [-Math.cos((i / 18) * Math.PI) * 1.25, 3.95 + Math.sin((i / 18) * Math.PI) * 1.25]), [1.25, 0], [3.35, 0], [3.35, 5.62], [-3.35, 5.62]], 0.16), finish.stone, { at: [0, 0, face - 0.02] });
  archivolt(b, centre, 0.34, 0.12, face + 0.14, m, 0);
  b.add(extrude([[-0.16, 0], [0.16, 0], [0.24, 0.62], [-0.24, 0.62]], 0.24), m, { at: [0, 5.12, face + 0.12] });
  for (const s of [-1, 1]) {
    b.box(2.0, .18, .9, finish.stone, { at: [s * 2.4, .09, face + .46] }, .021);
    column(b, s * 1.9, face + .5, .18, 5.42, .216);
    column(b, s * 2.86, face + .5, .18, 5.42, .216);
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
  b.box(20.1, 1.5, 0.7, finish.washedBrick, { at: [0, 5.45, -0.36] });
  moulding(b, cornice(.29, .164), -9.1, 9.1, 4.65, 0, finish.stone);
  b.box(19.6, 1.95, 0.62, finish.washedBrick, { at: [0, 7.29, face - 0.36] });
  for (const [a, end] of [[-9.85, -1.32], [1.32, 9.85]])
    moulding(b, cornice(.4, .26), a, end, 8.2, face - .04, finish.stone);
  b.box(19.7, 0.4, 0.66, finish.stone, { at: [0, 8.4, face - 0.37] });
  for (const s of [-1, 1]) {
    b.box(0.62, 0.3, 0.62, finish.stone, { at: [s * 9.45, 8.75, face - 0.36] }, 0.03);
    finial(b, [s * 9.45, 8.9, face - .36], true);
  }
  // marble field with the arms
  b.box(5.7, 2.2, 0.22, m, { at: [0, 7.4, face + 0.02] });
  for (const s of [-1, 1]) {
    b.box(1.75, 0.34, 0.4, m, { at: [s * 2.2, 6.5, face + 0.14] }, 0.015);
    b.box(1.55, 1.3, 0.3, m, { at: [s * 2.2, 7.3, face + 0.14] }, 0.01);
    moulding(b, cornice(0.52, 0.3), s * 2.2 - 0.98, s * 2.2 + 0.98, 7.98, face + 0.28, m);
    b.box(1.96, 0.52, 0.32, m, { at: [s * 2.2, 8.24, face + 0.13] });
    const v = verses(s > 0 ? right : left);
    v.position.set(s * 2.2, 7.33, face + 0.303);
    all.add(v);
  }
  arms(b, [0, 7.55, face + 0.14]);
  const oval = tughra(.38);
  oval.position.set(0, 8.115, face + .267);
  oval.scale.x = 1.395;
  all.add(oval);
  // pediment: scrolls, twin pillars, and the round head with the cipher
  const pz = face - 0.05;
  for (const s of [-1, 1]) {
    // Trace the outside of each volute once. The raised edge continues
    // down into the spiral, returning against the pilaster at the top.
    const outline: [number, number][] = [[1.95, 0], [3.78, 0], [3.78, .43]];
    for (let i = 1; i <= 16; ++i) {
      const a = i * (Math.PI / 32);
      outline.push([3.33 + .45 * Math.cos(a), .43 + .45 * Math.sin(a)]);
    }
    outline.push([3.11, .958], [2.926, 1.134], [2.81, 1.397], [2.767, 1.766], [2.71, 2.05], [1.95, 2.05]);
    b.add(extrude(outline, .36), m, { at: [0, 8.6, pz - .17], scale: [s, 1, 1] });
    const spiral: V3[] = [[s * 2.66, 10.51, pz + .191], [s * 2.735, 9.998, pz + .191],
      [s * 2.87, 9.695, pz + .191], [s * 3.094, 9.498, pz + .191]];
    for (let k = 0; k <= 48; ++k) {
      const a = Math.PI / 2 - k * .257, radius = .398 * (1 - k / 56);
      spiral.push([s * (3.33 + Math.cos(a) * radius), 9.043 + Math.sin(a) * radius, pz + .191]);
    }
    b.add(sweep(spiral, .046, 7, 85), m);
    b.add(ball(.071, 12, 8), m, { at: [s * 3.33, 9.043, pz + .19] });
    for (const x of [1.72, 2.5]) {
      b.box(0.46, 0.18, 0.5, m, { at: [s * x, 8.69, pz + 0.14] }, 0.012);
      b.box(0.36, 1.72, 0.4, m, { at: [s * x, 9.6, pz + 0.13] }, 0.012);
      b.box(0.44, 0.09, 0.48, m, { at: [s * x, 10.2, pz + 0.14] }, 0.01);
      b.box(0.4, 0.2, 0.44, m, { at: [s * x, 10.36, pz + 0.14] });
      for (let i = -3; i <= 3; ++i) {
        const px = s * x + i * .052;
        b.add(sweep([[px, 10.258, pz + .35], [px, 10.37, pz + .372],
          [px + i * .008, 10.428, pz + .387], [px + i * .008, 10.456, pz + .397]], .021, 6, 8), m);
      }
      b.box(0.5, 0.1, 0.54, m, { at: [s * x, 10.52, pz + 0.14] }, 0.01);
    }
    b.box(1.5, 2.05, 0.3, m, { at: [s * 2.1, 9.6, pz - 0.02] });
    moulding(b, cornice(0.4, 0.28), s * 2.08 - 0.88, s * 2.08 + 0.88, 10.56, pz + 0.36, m);
    b.box(1.76, 0.4, 0.6, m, { at: [s * 2.08, 10.76, pz + 0.07] });
    finial(b, [s * 2.3, 10.96, pz + .06], false);
  }
  const head: [number, number][] = [[-1.5, 0], [1.5, 0]];
  for (let i = 0; i <= 24; ++i) head.push([Math.cos((i / 24) * Math.PI) * 1.5, 2.3 + Math.sin((i / 24) * Math.PI) * 1.5]);
  b.add(extrude(head, 0.3), m, { at: [0, 8.6, pz - 0.15] });
  archivolt(b, { x: 0, y: 8.6, top: 10.85, w: 2.72 }, 0.42, 0.42, pz + 0.12, m, 0, 48);
  for (const [q, t] of [[1.18, 0.05], [0.88, 0.06], [0.56, 0.075], [0.42, 0.045]]) b.add(ring(q, t, 48, 8), m, { at: [0, 10.62, pz + 0.16] });
  for (let i = 0; i < 26; ++i) b.add(ball(0.03, 8, 6), m, { at: [Math.cos(i * 0.2417) * 0.49, 10.62 + Math.sin(i * 0.2417) * 0.49, pz + 0.19] });
  const seal = tughra(0.8);
  seal.position.set(0, 10.62, pz + 0.18);
  all.add(seal);
  scallop(b, [0, 12.62, pz + .45]);
  // floor and ceiling of the porch
  c.rain.roof(1, -9.95, 9.95, 0, face, 6.25);
  b.box(19.97, .24, face + .28, { ...finish.slabs, wet: .28 }, { at: [0, -.02, face / 2] });
  decks.push({ x0: -9.99, x1: 9.99, z0: 0, z1: face + .14, y: .1 });
  b.box(18.55, .14, face - .64, finish.boardsIn, { at: [0, 5.82, half], tint: 0x8e816b });
  for (let k = -7; k <= 7; ++k)
    b.box(.19, .23, face, finish.timberIn, { at: [k * 1.25, 5.645, face / 2 - .35], tint: 0x826b55, uvTurn: true }, .012);
  b.box(18.8, .26, .3, finish.timberIn, { at: [0, 5.405, half], tint: 0x75634d }, .012);
  for (const s of [-1, 1]) {
    b.box(.4, .223, .49, finish.stone, { at: [s * 9.04, 5.168, half], tint: 0xad9d8b }, .018);
  }
  // solids of the porch wall
  for (const [x0, x1] of [[-10.1, -6.95], [-4.85, -1.25], [1.25, 4.85], [6.95, 10.1]]) solid(x0, x1, face - .88, face + .02);
  for (const s of [-1, 1]) {
    solid(s * 9.1, s * 10.1, 0, half - .97);
    solid(s * 9.1, s * 10.1, half + .97, face);
  }
  // iron-bound doors, both leaves swung inwards
  b.within({ at: [-1.24, 0, -0.42], turn: [0, 1.22, 0] }, () => door(b, 0.62, 0, 0));
  b.within({ at: [1.24, 0, -0.42], turn: [0, -1.42, 0] }, () => door(b, -0.62, 0, 0));
  solid(-1.25, -1.0, -1.6, -0.4, 4);
  solid(1.1, 1.3, -1.7, -0.4, 4);
  hang(b, c.lamps, [0, 4.55, face + 1.13], 9.6, { reach: 26, flicker: .05 });
  hang(b, c.lamps, [-2.46, 3.56, half], 3.25, { reach: 11, flicker: .085 });
  // Wrought-iron arm, scroll and hooks. The diameter of the links is
  // below the shadow map's resolution near the lamp.
  const bracket = new Build('Lamp irons');
  bracket.bar([-2.46, 5.29, half], [-2.46, 3.535, half], .008, finish.ironIn);
  bracket.box(.16, .43, .06, finish.iron, { at: [0, 5.45, face + .37] }, .012);
  bracket.add(sweep([[0, 5.38, face + .36], [0, 5.39, face + .88], [0, 5.36, face + 1.18],
    [0, 5.29, face + 1.22], [0, 5.24, face + 1.13], [0, 5.29, face + 1.08]], .016), finish.iron);
  bracket.add(sweep([[0, 5.46, face + .37], [0, 5.65, face + .56], [0, 5.59, face + .86],
    [0, 5.39, face + 1.06]], .014), finish.iron);
  for (let k = 0; k < 18; ++k)
    bracket.add(ring(.024, .004, 10, 4), finish.iron, { at: [0, 5.22 - k * .038, face + 1.13], turn: [0, (k % 2) * Math.PI / 2, 0], scale: [1, 1.26, 1] });
  all.add(bracket.finish({ cast: false }));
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
