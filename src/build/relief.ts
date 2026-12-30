// The relief between the two inscriptions. Proportions follow the restored
// portal, with long fluted rays as described in Kırıkcı §3.2.3.11.
import * as T from 'three';
import signature from '../data/abdulhamid-ii.svg?raw';
import { Build, ball, extrude, ring, skin, sweep, type V3 } from '../render/kit.ts';
import { finish, type Finish } from '../render/materials.ts';
import { painted } from './parts.ts';

const gilt: Finish = { surface: 'brass', wet: .54, free: true, color: 0xffd889, rough: .9 };
const tau = Math.PI * 2;
const front: V3 = [Math.PI / 2, 0, 0];

// Use the original even-odd paths of Sami Efendi's cipher in both mounts.
// Drawing them to the texture keeps the fine counters at close range.
export function tughra(size: number) {
  const panel = painted(size, size, (ctx, w) => {
    ctx.fillStyle = '#071a18';
    ctx.fillRect(0, 0, w, w);
    ctx.translate(.5 * w, .49 * w);
    ctx.scale(w * .00214, w * (size < .5 ? .00254 : .00214));
    ctx.translate(-192.5, -145);
    ctx.fillStyle = '#eaca82';
    const svg = new DOMParser().parseFromString(signature, 'image/svg+xml');
    for (const p of svg.querySelectorAll('path')) ctx.fill(new Path2D(p.getAttribute('d')!), 'evenodd');
  }, { px: 768, rough: .5 });
  panel.geometry.dispose();
  panel.geometry = new T.CircleGeometry(size * .5, 48);
  return panel;
}

function sun(b: Build) {
  const count = 44;
  const edge: [number, number][] = [];
  for (let i = 0; i < count; ++i) {
    const a = i * tau / count;
    edge.push([.738 * Math.cos(a), .565 + .415 * Math.sin(a)]);
    // Raised central ridge and two darker edges, separated from the next
    // fluting by a narrow groove in the bronze backing.
    const rows: V3[][] = [];
    for (const r of [.34, .94, 1]) {
      const row: V3[] = [];
      for (const v of [.45, .26, -.21, -.45]) {
        const angle = a + tau / count * v;
        const high = Math.abs(v) < .3;
        const length = r * (1 + (high && r === 1 ? .012 : 0));
        row.push([.742 * length * Math.cos(angle), .565 + .423 * length * Math.sin(angle),
          .037 + .027 * (1 - r) + (high ? .021 : 0) - (r === 1 ? .012 : 0)]);
      }
      rows.push(row);
    }
    b.add(skin(rows), gilt, { tint: i % 2 ? 0xf6e4c6 : 0xffffff });
  }
  b.add(extrude(edge, .028), gilt, { tint: 0x69513a });
  b.rod(.196, .112, gilt, { at: [0, .565, 0], turn: front, scale: [1.4, 1, 1] }, 40);
  b.add(ring(.195, .012, 48, 6), gilt, { at: [0, .565, .121], scale: [1.4, 1, 1] });
  for (let i = 0; i < 38; ++i) {
    const a = i * tau / 38;
    b.add(ball(.011, 6, 4), gilt, { at: [.285 * Math.cos(a), .565 + .208 * Math.sin(a), .114] });
  }
}

function star(b: Build, at: V3, n: number, radius: number) {
  const points: [number, number][] = [];
  for (let i = 0; i < n * 2; ++i) {
    const a = i * Math.PI / n + Math.PI / 2, r = radius * (i % 2 ? .54 : 1);
    points.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  b.add(extrude(points, .016), gilt, { at });
}

function standards(b: Build) {
  // The fabric is carved in folds which converge at the ends of the staffs.
  for (const s of [-1, 1]) {
    const rows: V3[][] = [];
    for (let j = 0; j <= 24; ++j) {
      const v = j / 24;
      const row: V3[] = [];
      for (let i = 0; i <= 24; ++i) {
        const u = s > 0 ? i / 24 : 1 - i / 24;
        const low = -.223 - .035 * Math.sin(u * Math.PI) + .797 * u ** 3;
        const high = .133 + .451 * u;
        const shadow = Math.cos(v * 18.85 + .8 * u);
        const fold = .5 + .5 * shadow;
        row.push([s * (.105 + .754 * u), low + (high - low) * v,
          .125 + .038 * (1 - fold ** 3) * Math.sin(2.94 * u + .18) + .009 * v]);
      }
      rows.push(row);
    }
    b.add(skin(rows), finish.plain, { tint: s > 0 ? 0x911712 : 0x0a3b30 });
    for (const i of [0, 24]) b.add(sweep(rows[i], .009, 5, 26), gilt);
    b.bar([s * .09, .12, .113], [s * .898, .613, .112], .016, gilt);
    b.add(ball(.032), gilt, { at: [s * .9, .613, .112] });
    b.add(ring(.046, .01, 20, 6, 4.65), gilt, { at: [s * .458, .086, .17], turn: [0, 0, -.735] });
    star(b, [s * .458, .069, .172], 5, .0205);
    // The top pike heads are leaf-shaped, the bottom one has a crossbar.
    for (let i = 0; i < 4; ++i) {
      const a = .56 - i * .112;
      b.within({ at: [0, -.176, .042], turn: [0, 0, s * a], scale: [s, 1, 1] }, () => {
        const end = 1.21 - i * .044;
        b.bar([.17, 0, 0], [end, 0, 0], .016, gilt);
        b.bar([end - .09, 0, 0], [end - .012, 0, 0], .026, gilt);
        if (s < 0 && (i === 1 || i === 3)) {
          b.add(extrude([[-.05, 0], [-.02, .041], [.081, .085], [.069, .012], [.089, -.08], [-.022, -.04]], .05),
            gilt, { at: [end, 0, -.022] });
          b.bar([end + .081, .085, .03], [end + .089, -.08, .03], .008, gilt);
        } else {
          b.add(extrude([[-.02, 0], [.05, .041], [.167, 0], [.05, -.041]], .034), gilt, { at: [end, 0, -.016] });
          b.bar([end, 0, .02], [end + .14, 0, .02], .007, gilt);
        }
        if (i === 0 || i === 3) b.bar([end - .045, -.066, 0], [end - .045, .066, 0], .013, gilt);
      });
    }
  }
  // Spherical boss inside a twelve-spoke shield with an enamel border.
  b.rod(.23, .144, finish.plain, { at: [0, 0, .045], turn: front, tint: 0x37221c }, 36);
  b.add(ring(.197, .029, 42, 8), finish.plain, { at: [0, 0, .188], tint: 0x8b1611 });
  for (const r of [.159, .227]) b.add(ring(r, .011, 40, 6), gilt, { at: [0, 0, .201] });
  for (let i = 0; i < 12; ++i) {
    const a = i * tau / 12;
    b.bar([0, 0, .209], [.155 * Math.cos(a), .155 * Math.sin(a), .198], .012, gilt);
    b.add(ball(.011, 6, 4), gilt, { at: [.194 * Math.cos(a), .194 * Math.sin(a), .216] });
  }
  b.add(ball(.065, 16, 8), gilt, { at: [0, 0, .21], scale: [1, 1, .74] });
}

function ornaments(b: Build) {
  // Left of the shield, two balanced pans above the books.
  b.bar([-1.07, .049, .066], [-1.07, -.242, .066], .012, gilt);
  b.bar([-1.211, -.034, .066], [-.933, -.034, .066], .014, gilt);
  for (const x of [-1.148, -.992]) {
    for (const s of [-1, 1]) b.bar([x, -.035, .066], [x + s * .06, -.166, .066], .005, gilt, {}, 5);
    b.lathe([[.007, 0], [.05, .024], [.062, .046], [0, .046]], gilt, { at: [x, -.207, .066] }, 14);
  }
  for (let i = 0; i < 2; ++i) {
    const at: V3 = [-1.046, -.31 - i * .079, .062];
    b.within({ at, turn: [0, 0, .055 - .065 * i] }, () => {
      b.box(.286, .077, .105, finish.plain, { tint: i ? 0x7d2015 : 0x132321 }, .012);
      for (const x of [-.115, -.067, .069, .12]) b.box(.012, .075, .114, gilt, { at: [x, 0, 0] });
    });
  }
  // Bouquet and the gathered stems tied with a collar.
  for (let i = 0; i < 7; ++i) {
    const a = i * tau / 6, x = -.735 + (i ? Math.cos(a) * .139 : 0), y = -.02 + (i ? Math.sin(a) * .127 : 0);
    b.bar([x, y, .111], [-.275, -.26 + .014 * i, .085], .013, gilt);
    for (let p = 0; p < 7; ++p) {
      const v = p * tau / 7;
      b.add(ball(.033, 6, 4), gilt, { at: [x + Math.cos(v) * .041, y + Math.sin(v) * .041, .16],
        turn: [0, 0, v], scale: [1, .6, .69] });
    }
    b.add(ball(.027, 8, 5), gilt, { at: [x, y, .186] });
  }
  b.bar([-.625, -.233, .137], [-.545, -.103, .137], .016, gilt);
  // Cannon, muzzle rim, shot and the curved sword beneath the flags.
  b.within({ at: [.515, -.095, .076], turn: [0, 0, -1.834] }, () => {
    b.lathe([[.056, 0], [.048, .43], [.081, .45], [.078, .475], [.072, .591], [.09, .621],
      [.092, .672], [.065, .688], [.05, .67], [.05, .56]], gilt, {}, 20);
    b.rod(.052, .023, finish.plain, { at: [0, .55, 0], tint: 0x160f0c }, 16);
  });
  for (const [x, y] of [[.42, -.386], [.54, -.386], [.48, -.282]]) b.add(ball(.061), gilt, { at: [x, y, .075] });
  for (const s of [-1, 1]) {
    const h = s > 0 ? 1 : .73;
    b.add(sweep([[s * .131, -.176, .087], [s * .351, -.268, .067], [s * h * .88, -.374, .069],
      [s * h * 1.172, -.415, .078]], .024, 7, 18), gilt);
    b.add(sweep([[s * h * .95, -.282, .08], [s * h * .99, -.388, .081], [s * h * .935, -.448, .08]], .016), gilt);
    b.add(ball(.037), gilt, { at: [s * h * 1.175, -.42, .075] });
  }
}

function orders(b: Build) {
  // Paired scrolls form one continuous garland. The smaller stars hang
  // from the two outside curls, the middle three from the joined stems.
  for (const x of [-1.17, -.776, -.388, 0, .388, .776, 1.17]) {
    b.add(ball(.055, 9, 6), gilt, { at: [x, -.701, .058], scale: [.73, 1.53, .84] });
    for (const s of [-1, 1]) {
      b.add(sweep([[x, -.745, .059], [x + s * .03, -.61, .053], [x + s * .093, -.556, .065]], .019), gilt);
      b.add(ball(.05, 8, 5), gilt, { at: [x + s * .033, -.644, .067], scale: [1.26, .53, .6], turn: [0, 0, s * .805] });
    }
  }
  b.add(ball(.048, 8, 5), gilt, { at: [0, -.527, .054], scale: [.73, 1.49, .85] });
  for (let i = 0; i < 6; ++i) {
    const x = (i - 2.5) * .388, s = i % 2 ? -1 : 1;
    const vine: V3[] = [];
    for (let j = 0; j <= 48; ++j) {
      const a = .32 + j * .22, r = .199 * (1 - j / 55);
      vine.push([x + s * Math.cos(a) * r, -.682 + Math.sin(a) * r * .93, .062 + .00056 * j]);
    }
    b.add(sweep(vine, .022, 6, 50), gilt);
    b.add(ball(.038, 9, 6), gilt, { at: [x, -.682, .076] });
    for (let j = 0; j < 5; ++j) {
      const a = .98 + j * 1.28;
      b.add(ball(.049, 7, 4), gilt, { at: [x + Math.cos(a) * .167, -.682 + Math.sin(a) * .158, .068],
        scale: [1.36, .51, .52], turn: [0, 0, a + 1.18] });
    }
  }
  for (const x of [-1.10, -.62, 0, .62, 1.10]) {
    const y = Math.abs(x) > 1 ? -.904 : -1.003;
    b.bar([x, -.72, .068], [x, y, .067], .014, gilt);
    b.add(ring(.035, .012, 12, 5), gilt, { at: [x, y + .091, .065] });
    star(b, [x, y, .061], 10, .086);
    b.add(ring(.044, .009, 16, 5), gilt, { at: [x, y, .082] });
    b.add(ball(.031, 9, 5), gilt, { at: [x, y, .086] });
  }
}

export function arms(b: Build, at: V3) {
  b.within({ at }, () => {
    sun(b);
    standards(b);
    ornaments(b);
    orders(b);
  });
}

// Fluted bowls above the paired pilasters and at both ends of the parapet.
// The flutes form the stone surface all the way around, including the lip.
export function finial(b: Build, at: V3, corner: boolean) {
  const m = corner ? finish.stone : finish.marble;
  b.within({ at, scale: corner ? .9 : 1.13 }, () => {
    b.lathe([[.21,0],[.21,.04],[.196,.058],[.129,.085],[.113,.104],
      [.114,.143],[.144,.173],[.146,.205]], m, {}, 28);
    const flutes = [[.181,.119,0],[.211,.152,.02],[.235,.195,.031],[.278,.224,.036],
      [.329,.258,.039],[.374,.28,.044],[.416,.302,.038],[.438,.328,.017],[.453,.332,0]];
    const ribs = 16;
    b.add(skin(flutes.map(([y, radius, depth]) => Array.from({ length: 5*ribs }, (_, i): V3 => {
      const a = tau * i / (5*ribs);
      const r = radius + depth * Math.sin(.5 * ribs * a) ** 2;
      return [r*Math.sin(a), y, r*Math.cos(a)];
    })), true), m);
    b.lathe([[.332,.446],[.337,.455],[.335,.471],[.31,.48],[.294,.485],
      [.292,.502],[.279,.514],[.14,.522],[.12,.537]], m, {}, 40);
    if (corner) {
      b.lathe([[.258,.508],[.235,.586],[.13,.887],[.092,1.005],[.061,1.054],[0,1.063]], m, {}, 32);
      for (let i = 0; i < 6; ++i) {
        const r = .249 - i*.031;
        b.add(ring(r, .02, 32, 6), m, { at: [0, .557+i*.081, 0], turn: front });
      }
    } else {
      b.lathe([[.247,.51],[.219,.538],[.139,.578],[.111,.61],[.091,.652],[.073,.717],
        [.079,.75],[.108,.76],[.111,.779],[.096,.797],[.075,.804],[.059,.851],[0,.862]], m, {}, 32);
      b.add(ball(.055), m, { at: [0,.845,0], scale: [1,1.42,1] });
    }
  });
}

// The shell grows out of a curved stone pad on the arch. The two scrolls
// turn back into that stone, above the three folds of a carved garland.
export function scallop(b: Build, at: V3) {
  const m = finish.marble;
  b.within({ at }, () => {
    const pad: [number, number][] = [];
    for (let i = -10; i <= 10; ++i) {
      const x = .086 * i;
      pad.push([x, -.082 - .292 * x*x]);
    }
    pad.push([.86, -.15], [.75, -.012], [.57, .138], [.39, .254], [.21, .289],
      [-.21, .289], [-.39, .254], [-.57, .138], [-.75, -.012], [-.86, -.15]);
    b.add(extrude(pad, .44), m, { at: [0, 0, -.329] });
    const ribs = 15;
    const rows = [[.01, .158], [.28, .096], [.58, .085], [.91, .138],
      [.987, .134], [1, .104], [.993, -.042], [.824, -.091], [.01, -.111]];
    const shell = rows.map(([r, z]) => Array.from({ length: 5 * ribs + 1 }, (_, i): V3 => {
      const a = i * Math.PI / (5 * ribs) - Math.PI / 2;
      const ridge = .5 - .5 * Math.cos(i * tau / 5);
      const reach = r * (1 + .048 * ridge);
      return [.431 * reach * Math.sin(a), .25 + .524 * reach * Math.cos(a),
        z + r * (.038 * ridge + .047 * Math.abs(Math.sin(a)))];
    }));
    b.add(skin(shell), m);
    b.box(.58, .103, .344, m, { at: [0, .246, .059] }, .02);
    for (let i = -2; i <= 2; ++i)
      b.add(ball(.055), m, { at: [i * .104, .247, .218], scale: [.86, 1, .7] });
    // The central pendant projects past the outer lip of the arch.
    b.add(ball(.127, 20, 12), m, { at: [0, .095, .112], scale: [1.32, 1.24, .69] });
    b.add(ring(.042, .014), m, { at: [0, .116, .195] });
    const cord: V3[] = [[-.578,.057,.118],[-.512,-.067,.153],[-.382,-.076,.164],
      [-.254,.011,.172],[-.151,-.087,.182],[0,-.132,.188],[.151,-.087,.182],
      [.254,.011,.172],[.382,-.076,.164],[.512,-.067,.153],[.578,.057,.118]];
    b.add(sweep(cord, .048, 8, 48), m);
    for (const [x, y, z] of cord)
      b.add(ball(.063, 10, 7), m, { at: [x,y,z], scale: [1,.93,1] });
    for (const s of [-1, 1]) {
      const curl: V3[] = [[.827*s,-.17,.102],[.721*s,-.013,.11],[.573*s,.143,.112],
        [.385*s,.264,.141],[.246*s,.238,.16],[.162*s,.134,.172],[.213*s,.039,.164],
        [.285*s,.047,.165],[.306*s,.114,.157],[.258*s,.134,.155]];
      b.add(sweep(curl, .047, 8, 36), m);
      for (let k = 0; k < 4; ++k)
        b.add(ball(.046, 10, 6), m, { at: [s*(.244+k*.055), .244 + .033*Math.sin(k) - .009*k, .169],
          scale: [.86,1.58,1], turn: [0,0,s * (.48 - k*.4)] });
    }
  });
}
