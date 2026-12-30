// A deckhand at the wheel of the moving launch, seen through the cabin
// windows. The figure is invented and is intended for backlit wide shots.
import * as T from 'three';
import { ball, Build, random, skin, sweep, type V3 } from '../render/kit.ts';
import { finish, type Finish } from '../render/materials.ts';
import type { Context } from '../world.ts';

type Ring = [y: number, xRadius: number, zRadius: number, centreZ: number];
const dark = 0x181517, beard = 0x281e18, wool = 0x3c3935, leather = 0x432d24;
const fabric: Finish = { ...finish.clothIn, dust: 0, bump: .52 };
// Interpolate along the grain of the jacket. The folds still meet at
// the elbow and collar, with a round outline against the cabin windows.
function drape(rings: V3[][], steps = 3) {
  const seams = rings[0].map((_, i) => new T.CatmullRomCurve3(
    rings.map(row => new T.Vector3(...row[i])),
  ));
  const length = steps * (rings.length - 1), p = new T.Vector3();
  return Array.from({ length: length + 1 }, (_, j) =>
    seams.map(curve => curve.getPoint(j / length, p).toArray()));
}
const cloth = (b: Build, profile: Ring[], tone: number, fold: number, f: Finish = fabric) => {
  const shape = profile.map(([y, w, d, z], k) => Array.from({ length: 48 }, (_, i): V3 => {
    const a = i * Math.PI / 24;
    const wrinkle = 1 + fold * (.68 * Math.sin(9 * a + k * .41) + .47 * Math.cos(5 * a - k * .33) + .24 * Math.sin(13 * a - k * 1.7));
    return [w * Math.sin(a) * wrinkle, y + fold * .107 * Math.sin(3 * a + k * .48), z + d * Math.cos(a) * wrinkle];
  }));
  b.add(skin(drape(shape, 2), true), f, { tint: tone });
};
function sleeve(b: Build, side: number) {
  // Upper arm, elbow and forearm are one bent surface. The compression
  // folds on the inside of the elbow narrow as they reach the cuffs.
  const path = [
    [.146, 1.412, -.041, .007], [.164, 1.403, -.046, .044], [.178, 1.389, -.05, .068],
    [.19, 1.37, -.055, .087], [.2, 1.347, -.055, .096], [.209, 1.318, -.054, .095],
    [.226, 1.274, -.039, .087], [.241, 1.232, -.023, .082], [.25, 1.206, -.01, .087],
    [.256, 1.182, .006, .078], [.262, 1.163, .031, .088], [.269, 1.158, .068, .079],
    [.274, 1.169, .139, .069], [.277, 1.186, .169, .077], [.28, 1.19, .189, .065],
    [.274, 1.2, .228, .065], [.267, 1.206, .249, .055], [.264, 1.205, .26, .059], [.26, 1.21, .29, .057],
  ];
  const r = path.map(([x, y, z, w], k) => {
    const a = path[Math.max(0, k - 1)], h = path[Math.min(path.length - 1, k + 1)];
    const axis = Math.atan2(h[2] - a[2], a[1] - h[1]);
    const bend = Math.sin(axis), down = Math.cos(axis);
    return Array.from({ length: 36 }, (_, i): V3 => {
      const t = i * Math.PI / 18;
      const creases = .049 * Math.sin(7 * t + k * .37) + .055 * Math.cos(5 * t - k * .22);
      const elbow = Math.exp(-.071 * (k - 10) ** 2);
      const push = elbow * .008 * Math.cos(2 * t - k * .48 + side);
      const d = w * (1 + creases * (.35 + .61 * elbow) + elbow * .056 * Math.sin(3 * t + k * 1.81));
      return [side * x - d * Math.sin(t), y + bend * d * Math.cos(t) - down * push, z + down * d * Math.cos(t) + bend * push];
    });
  });
  b.add(skin(drape(r), true), fabric, { tint: 0x3e3a36 });
  const outer = side === 1 ? 27 : 9;
  b.add(sweep(r.slice(2, 16).map(row => row[outer]), .002, 6), fabric, { tint: dark });
  // Cuff and the folded edge of its fastening tab.
  for (const k of [16, 18]) b.add(sweep(r[k], .0024, 6, 48, true), fabric, { tint: 0x282625 });
  b.add(sweep(r[17].slice(outer - 4, outer + 5), .009, 8), fabric, { tint: 0x292825 });
  const [x, y, z] = r[17][outer];
  b.add(ball(.011, 12, 8), finish.leatherIn, { at: [x + side * .009, y, z], scale: [.42, 1, 1], tint: dark });
  // Gloved hand curled over the wheel. The fingers catch the lantern.
  b.add(ball(.048), finish.leatherIn, { at: [side * .26, 1.223, .318], scale: [.88, 1, 1.23], tint: leather });
  b.add(sweep([[.259 * side, 1.229, .296], [.239 * side, 1.245, .296],
    [.221 * side, 1.258, .313], [.213 * side, 1.25, .331]], .015, 10), finish.leatherIn, { tint: leather });
  for (let j = 0; j < 4; ++j) {
    const x = (.232 + j * .014) * side, y = 1.251 - j * .016;
    b.add(sweep([[x, y, .302], [x + side * .021, y + .013, .346], [x + side * .016, y, .369], [x - side * .005, y - .021, .37]], .012, 6, 9), finish.leatherIn, { tint: leather });
  }
}
const complexion: Finish = { ...finish.plain, rough: .74, wet: 0, bump: .15 };
const bell = (v: number, width: number) => Math.exp(-.5 * (v / width) ** 2);
const mm = (x: number, y: number, z: number): V3 => [x * .001, y * .001, z * .001];

// In profile the line from forehead to upper lip is lit by the lantern
// across the wheelhouse. Keep that contour continuous as the head turns.
// Each section gives height above the chin, half-width, face and nape in mm.
function face(b: Build, eyes: Build) {
  const sections = [
    [-10, 4, 65, 53], [-8, 20, 77, 26], [-4, 29, 83, 7], [2, 39, 88, -12],
    [11, 48, 91, -28], [21, 54, 91, -48], [29, 57, 89, -65], [38, 60, 94, -75],
    [46, 63, 95, -82], [57, 66, 94, -88], [69, 68, 91, -92], [82, 71, 92, -96],
    [98, 74, 92, -102], [112, 75, 91, -107], [130, 77, 95, -110],
    [151, 77, 96, -109], [179, 76, 91, -101], [205, 61, 69, -79], [225, 28, 38, -41], [229, 1, 0, -2],
  ];
  const rings: V3[][] = [];
  for (let k = 1; k < sections.length; ++k) {
    const a = sections[k - 1], h = sections[k];
    const steps = Math.ceil((h[0] - a[0]) / (h[0] <= 151 ? 3 : 8));
    for (let j = k > 1 ? 1 : 0; j <= steps; ++j) {
      const [y, w, front, back] = a.map((n, i) => n + (h[i] - n) * j / steps);
      rings.push(Array.from({ length: 92 }, (_, i): V3 => {
        // Spend more of the vertices between the two cheekbones.
        const u = i * Math.PI / 46, angle = u - .56 * Math.sin(u);
        const x = w * Math.sin(angle), r = Math.abs(x), c = Math.cos(angle);
        let z = (front + back + (front - back) * c) * .5;
        if (c > 0) {
          const eye = bell(r - 32, 14), bridge = bell(y - 102, 20);
          z += 8 * bell(r - 45, 16) * bell(y - 87, 16)
            + eye * (6 * bell(y - 129, 6) - 6 * bell(y - 111, 8))
            - 3.5 * bell(r - 37, 11) * bell(y - 52, 18);
          z += (18 * bridge + 18 * bell(y - 81, 7)) * bell(x, 8 + 1.7 * bridge)
            + 10 * bell(y - 75, 5) * bell(r - 13, 5) + 4 * bell(x, 5) * bell(y - 70, 4)
            - 2.8 * bell(y - 71, 2.3) * bell(r - 10, 4);
          const lips = 3.7 * bell(y - 46, 3) + 3.8 * bell(y - 39, 2.5) - 2 * bell(y - 43, 1.6);
          z += lips * bell(x, 15) + 4 * bell(x, 22) * bell(y - 54, 6);
        }
        return mm(x, y, z);
      }));
    }
  }
  const geo = skin(rings, true), p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const brown = new T.Color(beard), skinTone = new T.Color(0xac7559), col = new T.Color();
  for (let i = 0; i < p.count; ++i) {
    const x = Math.abs(p.getX(i)) * 1000, y = p.getY(i) * 1000, z = p.getZ(i) * 1000;
    const cheek = bell(x - 44, 13) * bell(y - 80, 17);
    const socket = bell(x - 32, 15) * bell(y - 112, 10);
    const nostril = bell(x - 10, 5) * bell(y - 71, 2.2);
    const moustache = bell(y - 56 + x*x*.013, 6) * (1 - T.MathUtils.smoothstep(x, 25, 38));
    const stubble = 1 - T.MathUtils.smoothstep(y, 19 + 40 * (x / 72) ** 2, 46 + 44 * (x / 72) ** 2);
    const hair = T.MathUtils.smoothstep(y, 70 + .83 * z, 90 + .83 * z) * (1 - T.MathUtils.smoothstep(z, 22, 38));
    col.copy(skinTone).multiplyScalar(1 - .63 * socket - .99 * nostril);
    col.g *= 1 - .17 * cheek;
    col.lerp(brown, Math.max(hair, .74 * stubble, z > 0 ? moustache : 0));
    col.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  b.add(geo, complexion);
  // Fit the brows, lids and whiskers to the actual cheek surface so they
  // meet the skin even at the grazing angle of the tracking camera.
  const surface = (x: number, y: number) => {
    const i = rings.findIndex(row => row[0][1] * 1000 >= y);
    const depth = (row: V3[]) => {
      const j = row.findIndex(p => p[0] * 1000 >= x);
      const a = row[j - 1], b = row[j];
      return T.MathUtils.lerp(a[2], b[2], (x*.001 - a[0]) / (b[0] - a[0]));
    };
    const a = rings[i - 1], b = rings[i];
    return 1000 * T.MathUtils.lerp(depth(a), depth(b), (y*.001 - a[0][1]) / (b[0][1] - a[0][1]));
  };
  const r = random(734);
  for (const s of [-1, 1]) {
    const line = (points: V3[], width: number, tint: number) =>
      b.add(sweep(points.map(([x, y, z]) => mm(x * s, y, z)), width * .001, 6, 12), complexion, { tint });
    const contour = (points: V3[], width: number, tint: number) =>
      line(points.map(([x, y, d]) => [x, y, surface(x, y) + d]), width, tint);
    // The ear rim and lids only catch light along their outer edge.
    b.add(ball(.019, 18, 12), complexion, { at: mm(74 * s, 95, -15), scale: [.46, 1.53, .9], turn: [.22, 0, -.06 * s], tint: 0x965239 });
    line([[76, 104, 0], [79, 119, -7], [82, 120, -23], [84, 105, -29], [81, 83, -23], [79, 73, -13]], 3.4, 0xae7454);
    line([[81, 85, -7], [83, 98, -19], [81, 112, -15]], 2.7, 0x693825);
    // The eyelids sit just outside the cheek. The whites fall in the
    // shadow of the cap and the iris faces ahead, under the upper lid.
    const lens = Array.from({ length: 11 }, (_, j) => Array.from({ length: 31 }, (_, i) => {
      const u = s * (i / 15 - 1), v = j / 10;
      const arc = 1 - u*u, x = 32 + 15*u;
      const y = 110.6 + u*.9 + arc*(v*7.7 - 3.2);
      return mm(s*x, y, surface(x,y) + 3.83*arc - .26 - 1.8*arc*(v-.5)**2);
    }));
    const eye = skin(lens), ep = eye.attributes.position;
    const shades = new Float32Array(ep.count * 3);
    for (let i = 0; i < ep.count; ++i) {
      const y = ep.getY(i)*1000, d = Math.hypot(s*ep.getX(i)*1000-31, y-112);
      col.setHex(d < 3.5 ? 0x170e0a : d < 5.7 ? 0x4c3121 : d < 6.2 ? 0x291913 : 0xb99c89);
      col.multiplyScalar(.75 - .54 * T.MathUtils.smoothstep(y, 110, 115)).toArray(shades, i * 3);
    }
    eye.setAttribute('color', new T.BufferAttribute(shades, 3));
    eyes.add(eye, { ...complexion, rough: .2 });
    eyes.add(sweep(lens[10], .0011, 7), complexion, { tint: 0x301b14 });
    eyes.add(sweep(lens[0], .0014, 7), complexion, { tint: 0x955f44 });
    contour([[16, 111, -3], [24, 115, 1.1], [30, 117, 1.3], [40, 116, .8], [49, 111, -3]], 2.2, 0x955f44);
    contour([[13, 125, -4], [20, 127, -.41], [30, 129, .1], [41, 130, -.1], [48, 129, -.9], [55, 124, -4]], 2.5, beard);
    for (let i = 0; i < 17; ++i) {
      const x = 16 + 1.82*i, y = 124 + 4*Math.sin(i*.128) + 1.6*r();
      contour([[x, y, -.2], [x + 2.2, y + 2, 1.94], [x + 5.2, y + 3.4 - i*.14, .7]], .55, beard);
    }
    line([[66, 140, 27], [71, 101, 22], [65, 72, 26], [53, 43, 37]], 6, beard);
    contour([[2, 56, -4], [8, 55, .4], [16, 54, .7], [26, 50, -.2], [32, 43, -.6], [37, 39, -5]], 4.9, beard);
    for (let n = 0; n < 32; ++n) {
      const v = r(), x = 1 + r() * 24;
      const tint = r() < .19 ? 0x635042 : r() < .5 ? 0x281912 : 0x402c20;
      contour([[x, 60 - .17*x, -1], [x + 2, 56 - .24*x, 5 + v], [x + 6, 50 - .27*x, 4 + 2*v],
        [x + 10, 45 - .36*x + 5*v, .8]], .45 + r() * .54, tint);
    }
  }
}

function capAndHead() {
  const b = new Build('Helmsman in a flat cap'), eyes = new Build('Helmsman’s eyes');
  face(b, eyes);
  cloth(b, [[.151, .086, .106, -.015], [.18, .089, .111, -.011], [.189, .094, .117, -.004]], dark, .008);
  b.add(ball(.089, 36), finish.leatherIn, { at: [0, .16, .081], turn: [.185, 0, 0], scale: [1, .057, .97], tint: 0x241d19 });
  // The crown slopes into the peak, with a seam over the centre panel.
  const crown: Ring[] = [[.165, .079, .102, -.014], [.169, .101, .135, .006], [.175, .108, .142, .011],
    [.183, .112, .143, .01], [.194, .113, .137, .003], [.208, .107, .119, -.009],
    [.221, .095, .097, -.021], [.232, .071, .076, -.029], [.238, .046, .05, -.033],
    [.241, .022, .025, -.035], [.242, 0, 0, -.035]];
  const panels = crown.map(([y, w, d, z]) => Array.from({ length: 64 }, (_, i): V3 => {
    const a = i * Math.PI / 32, r = 1 - .014 * Math.cos(8*a) + .008 * Math.sin(3*a + y*110);
    return [w*r*Math.sin(a), y - .175 * Math.max(0, z + d*Math.cos(a)), z + d*r*Math.cos(a)];
  }));
  b.add(skin(drape(panels, 2), true), fabric, { tint: wool });
  for (let i = 0; i < 64; i += 8)
    b.add(sweep(panels.slice(1).map(row => row[i]), .0016, 6, 16), fabric, { tint: 0x252327 });
  b.add(ball(.009), fabric, { at: [0, .242, -.035], tint: dark, scale: [1, .43, 1] });
  const head = b.finish(), lids = eyes.finish();
  head.add(lids);
  return { head, lids };
}

export function helmsman(c: Context, floor: number) {
  const b = new Build('Deck coat'), { head, lids } = capAndHead();
  for (const s of [-1, 1]) {
    b.bar([s * .174, .149, -.154], [s * .129, .53, -.101], .087, fabric, { tint: 0x33302c }, 14);
    b.bar([s * .129, .51, -.101], [s * .107, .93, -.154], .112, fabric, { tint: 0x302b29 }, 14);
    b.add(ball(.105), finish.leatherIn, { at: [s * .174, .151, -.127], scale: [.68, .68, 1.5], tint: leather });
  }
  cloth(b, [[.692, .214, .174, -.149], [.722, .238, .167, -.156],
    [.863, .211, .164, -.147], [.945, .223, .169, -.138]], 0x302f2e, .056);
  cloth(b, [[.891, .222, .158, -.148], [1.072, .217, .157, -.104], [1.121, .225, .16, -.09],
    [1.181, .228, .143, -.071], [1.263, .236, .152, -.049], [1.334, .224, .123, -.048],
    [1.39, .186, .11, -.061], [1.414, .129, .083, -.046], [1.426, .038, .042, -.047]], 0x39383a, .047);
  b.rod(.065, .18, finish.plain, { at: [0, 1.362, -.019], tint: 0x613a28 }, 16);
  cloth(b, [[1.307, .108, .104, -.011], [1.353, .141, .132, -.031], [1.412, .115, .104, -.037],
    [1.46, .127, .116, -.036], [1.472, .121, .114, -.035], [1.465, .091, .105, -.031]], 0x513b30, .036);
  for (const s of [-1, 1]) {
    sleeve(b, s);
    b.add(sweep([[s * .11, 1.404, -.046], [s * .137, 1.351, .026], [s * .069, 1.29, .096], [0, 1.184, .084]], .023, 14, 24), fabric, { tint: 0x252326 });
  }
  const body = b.finish();
  body.add(head);
  body.name = 'Helmsman';
  body.position.set(0, floor, -4.49);
  head.position.set(0, 1.427, .009);
  // A small glance out over the bow. Shoulders stay anchored to the wheel.
  c.ticks.push((t) => {
    head.rotation.set(.05 + Math.sin(t * 1.32) * .028, .035 + .16 * Math.sin(.48 * t) + .043 * Math.cos(t * 1.15), -.037);
    head.position.y = 1.427 + .003 * Math.sin(t * 1.63);
    // The upper lid closes quickly and takes a little longer to reopen.
    const beat = t - 3.1 + .37 * Math.sin(.47 * t);
    const phase = beat - 4.93 * Math.round(beat / 4.93);
    const blink = bell(phase, phase < 0 ? .032 : .064);
    lids.scale.y = 1 - .965*blink;
    lids.position.y = .109 * (1 - lids.scale.y);
  });
  return body;
}
