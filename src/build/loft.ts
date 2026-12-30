// A film set for the account of the lifted tiles. Which store and which
// pitch it might have been are unknown. This is the already tiled wing of
// the older works, separate from the north lights of the weaving hall.
import * as T from 'three';
import { Build, extrude, matrix, random, sweep, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { Stock } from '../render/models.ts';
import type { Context } from '../world.ts';
import { hang, hawser, slope } from './parts.ts';

const ridge = -123.75, peak = 12.75, angle = Math.atan2(4.45, 8.45);
const pitch = { at: [ridge, peak, 0] as V3, turn: [0, 0, -angle] as V3 };
const toWorld = matrix(pitch);
const across = .24, down = Math.hypot(8.45, 4.45) / 30;
const z1 = 2.25, z0 = z1 - 44 * across;
const left = 14 * down, right = 19 * down, far = z1 - 19 * across, near = z1 - 14 * across;
const centre = (near + far) * .5;
function point(x: number, y: number, z: number): V3 {
  const p = new T.Vector3(x, y, z).applyMatrix4(toWorld);
  return [p.x, p.y, p.z];
}

// A shallow pan and a narrower inverted tile over the joint. The raised
// downstream lip sits above the next row. Both have visible clay edges.
function clay(cap: boolean) {
  const arc: [number, number][] = [];
  for (let i = 0; i <= 8; ++i) {
    const a = (i / 8 - .5) * 2.65;
    arc.push([Math.sin(a) * (cap ? .064 : .12), cap ? .061 + .077 * Math.cos(a) : .084 - .08 * Math.cos(a)]);
  }
  const g = extrude([...arc, ...arc.slice().reverse().map(([x, y]): [number, number] => [x, y - .014])], down + .075);
  const { position, normal } = g.attributes, colours: number[] = [];
  for (let i = 0; i < position.count; i++) {
    // Smooth only the swept faces. The fired edge stays sharp.
    const u = position.getX(i) / (cap ? .064 : .12), v = Math.sqrt(Math.max(0, 1 - u * u));
    if (Math.abs(normal.getY(i)) > .01) {
      const n = new T.Vector3((cap ? .077 : -.08) * u, v * (cap ? .064 : .12), 0).normalize();
      normal.setXYZ(i, ...n.multiplyScalar(Math.sign(normal.getY(i))).toArray());
    }
    const contact = (.45 + .6 * v) * (position.getZ(i) < .02 ? .58 : 1.15);
    colours.push(contact, contact, contact);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  return g.rotateY(Math.PI / 2).translate(-.067, .015, 0).rotateZ(.058);
}

export function loft(c: Context) {
  const all = new T.Group(), b = new Build('Roof timbers'), r = random(1843);
  c.rain.roof(2, -132.2, -115.3, -44.6, z1, 10.36);
  const wood = 0x9f8465;
  // The other pitch and the rear of the roof, with the ceiling stopping
  // short of the storage bay. No invisible plane across the opening.
  slope(b, [[-132.2, 8.3, -44.6], [-132.2, 8.3, z1], [ridge, peak, z1], [ridge, peak, -44.6]], finish.tiles);
  slope(b, [[-115.3, 8.3, z0], [-115.3, 8.3, -44.6], [ridge, peak, -44.6], [ridge, peak, z0]], finish.tiles);
  b.bar([ridge, peak, -44.6], [ridge, peak, z1], .105, finish.clay, { tint: 0xb68468 }, 12);
  b.box(16.9, .12, z0 + 44.6, finish.boardsIn, { at: [ridge, 8.258, (z0 - 44.6) * .5], tint: wood });
  b.box(8.45, .12, z1 - z0, finish.boardsIn, { at: [ridge - 4.225, 8.258, (z1 + z0) * .5], tint: wood });

  const pans = clay(false), covers = clay(true), rows = new T.Group();
  for (const cap of [false, true]) {
    const unit = new Build(cap ? 'Cover tiles' : 'Pan tiles');
    unit.add(cap ? covers : pans, finish.clay);
    const places: T.Matrix4[] = [], tints: T.Color[] = [];
    for (let k = 0; k < 30; k++) for (let j = 0; j < (cap ? 45 : 44); j++) {
      const z = z1 - (j + (cap ? 0 : .5)) * across;
      if (k >= 14 && k < 19 && z > far + .001 && z < near - .001) continue;
      places.push(toWorld.clone().multiply(matrix({
        at: [k * down + (r() - .5) * .019, r() * .004, z + (r() - .5) * .006],
        turn: [(r() - .5) * .024, (r() - .5) * .016, (r() - .5) * .012],
      })));
      const tint = new T.Color().setHSL(.038 + r() * .028, .32 + r() * .19, .45 + r() * .16, T.SRGBColorSpace);
      tints.push(tint);
    }
    rows.add(unit.instances(places, { tints, reflect: false }));
  }
  // From across the water the tile lips are subpixel. Keep the same
  // pitch and the actual hole, including in its reflection.
  const farRoof = new Build('Distant tiled roof');
  const panel = (a: number, d: number, f: number, n: number) =>
    slope(farRoof, [point(d, .08, n), point(d, .08, f), point(a, .08, f), point(a, .08, n)], finish.tiles);
  panel(0, 30 * down, z0, far);
  panel(0, 30 * down, near, z1);
  panel(0, left, far, near);
  panel(right, 30 * down, far, near);
  const coarse = farRoof.finish({ cast: false });
  all.add(rows, coarse);
  c.views.push(eye => {
    const close = !eye || Math.hypot(eye.position.x + 119.5, eye.position.y - 10.49, eye.position.z + 2.92) <
      52 * Math.max(1, eye.projectionMatrix.elements[0] * .53);
    rows.visible = close;
    coarse.children.forEach(p => close ? p.layers.set(1) : p.layers.enable(0));
  });

  b.within(pitch, () => {
    const length = down * 30;
    const boarding = (a: number, d: number, z: number, end: number) => {
      b.box(d - a, .053, end - z, finish.boardsIn, { at: [(a + d) / 2, -.038, (end + z) / 2], tint: 0x876b4c });
    };
    boarding(0, length, z0, far);
    boarding(0, length, near, z1);
    boarding(0, left, far, near);
    boarding(right, length, far, near);
    for (let j = 0; j <= 44; j += 2) {
      const z = z1 - j * across;
      if (z > far - .15 && z < near + .15) continue;
      b.box(length, .16, .089, finish.timberIn, { at: [length * .5, -.14, z], tint: wood }, .008);
    }
    for (const z of [far, near]) b.box(length, .185, .136, finish.timberIn, { at: [length * .5, -.146, z], tint: wood }, .009);
    for (const s of [left + .043, right - .043])
      b.box(.126, .111, near - far, finish.timberIn, { at: [s, -.084, centre], tint: 0xab8964 }, .008);
    b.box(.074, .26, z1 - z0, finish.timber, { at: [length - .04, -.11, (z1 + z0) / 2], tint: 0x69543d });
    // The displaced tiles are nested, not scattered down the steep pitch.
    for (let i = 0; i < 6; i++) {
      const y = .178 + i * .027;
      b.add(pans, finish.clay, { at: [right - .37 + r() * .032, y, near + .36 + r() * .023], turn: [0, -.18 + r() * .06, -.036], tint: 0xb47654 });
      b.add(covers, finish.clay, { at: [left + .35 + r() * .045, y, far - .37], turn: [0, .24 - r() * .04, 0], tint: 0xad6d50 });
    }
    b.add(pans, finish.clay, { at: [left + .28, .155, near + .52], turn: [.19, -.58, .08], tint: 0xcd8a61 });
    for (let i = 0; i < 3; ++i) {
      b.box(.046, .032, near - far + .18, finish.timber, { at: [right + .41 + i * .056, .18, centre + i * .04], turn: [.01, .012 * i, 0], tint: wood }, .004);
    }
    // A crosspiece bears on the rafters on both sides.
    b.box(near - far + .52, .14, .13, finish.timber, { at: [left + .21, .241, centre], turn: [0, Math.PI / 2, 0], tint: 0xc3ac8e }, .012);
  });

  // Two turns around the crosspiece, then a free length hanging into the bay.
  const rope: V3[] = [
    point(left + .435, -.14, centre - .262), point(left + .386, .12, centre - .229),
    point(left + .298, .336, centre - .2), point(left + .212, .384, centre - .066),
    point(left + .088, .293, centre - .181),
  ];
  for (let i = 0; i <= 50; ++i) {
    const t = (i / 50 * 2.64 - .095) * Math.PI * 2;
    const X = Math.sin(t), Y = Math.cos(t);
    // Bend around a timber with rounded corners.
    const k = .094 / Math.pow(X ** 6 + Y ** 6, 1 / 6);
    rope.push(point(left + .21 + k * X, .241 + k * Y, centre - .18 + .138 * i / 50));
  }
  const [x, y, z] = rope[rope.length - 1];
  rope.push([x + .128, y - .099, z], [x + .17, y - .34, z], [x + .17, 7.3, z + .057], [x + .15, 4.52, z + .085]);
  for (let i = 0; i <= 52; ++i) {
    const t = i / 22 * Math.PI * 2;
    rope.push([x + .43 - (.258 + .12 * i / 52) * Math.cos(t), 4.334 + .007 * Math.sin(t * 3), z + .1 + (.19 + .094 * i / 52) * Math.sin(t + .2)]);
  }
  rope.push([x + .97, 4.334, z + .086], [x + 1.12, 4.334, z - .12], [x + 1.24, 4.334, z - .14]);
  hawser(b, rope, .022);
  for (let j = 0; j < 17; ++j) {
    const [x, y, z] = rope[0];
    b.add(sweep([[x, y, z], [x + r() * .025, y - .023, z + (r() - .5) * .03],
      [x + (r() - .25) * .06, y - .031 - .04 * r(), z + (r() - .5) * .08]], .0018, 3, 5), finish.rope);
  }

  // The room can be seen from above, from the water through the first-floor
  // sash windows, or from below with the crane. The projecting joists meet
  // the pitched deck. The cases against the wall leave the landing clear.
  b.box(14.55, .2, 44.7, finish.boardsIn, { at: [ridge, 4.17, -21.4], tint: 0x8b7b68 });
  const plank = { ...finish.timberIn, dust: .29 };
  for (let j = 0; j < 42; ++j) {
    const z = .85 - .221 * j;
    b.box(7.23, .04, .218, plank, { at: [ridge + 3.61, 4.287, z], tint: new T.Color(0xbea58b).multiplyScalar(.69 + r() * .51) }, .003);
    for (let x = -123.4; x < -116.65; x += 1.4) {
      b.rod(.0075, .004, finish.ironIn, { at: [x + r() * .02, 4.305, z + .055] }, 6);
    }
  }
  b.box(14.55, 4, .14, finish.boardsIn, { at: [ridge, 6.3, z0 + .16], tint: wood });
  // Stop the party wall on the inside face of the gable, before the eaves.
  b.box(.18, 8.38, 1.15 - z0, finish.timberIn, { at: [ridge + .05, 8.48, (1.15 + z0) / 2], tint: wood });
  for (const z of [far - .45, near + .49, far - 3.2, near + 1.7]) {
    b.box(7.5, .21, .142, finish.timberIn, { at: [ridge + 3.7, 8.16, z], tint: wood });
    b.bar([ridge + .08, 8.18, z], [ridge + 2.8, 11.02, z], .074, finish.timberIn, { tint: wood }, 4, .079);
  }
  const stock = new Stock({ inside: true, end: 42 });
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < (i === 0 ? 1 : 2 + i % 2); k++)
      stock.put('chest', { at: [-117.21, 4.31 + k * .464, -.39 - .65 * i], turn: [0, .09 * r(), 0] }, 0xb4a690);
  }
  stock.put('chestopen', { at: [-118.8, 4.31, -2.95], turn: [0, -.34, 0] }, 0xa59582);
  stock.put('chestlid', { at: [-119.78, 4.34, -3.48], turn: [.01, .86, 0] }, 0xb5a087);
  for (const [x, z] of [[-120.05, -1.25], [-118.12, -2.35], [-119.51, -.86], [-117.99, -2.02], [-119.78, -2.42]])
    stock.put('wreck' + Math.floor(r() * 3), { at: [x, 4.314, z], turn: [0, r() * 6, 0], scale: .26 + r() * .32 });
  stock.put('barrel', { at: [-118.6, 4.31, -.05] });
  stock.put('bale0', { at: [-120.55, 4.31, -2.72], turn: [0, .24, 0] }, 0xd5c4a0);
  stock.put('sack1', { at: [-120.1, 4.31, -3.55], turn: [0, -.48, 0] }, 0xaf9674);
  const lamp: V3 = [-118.43, 7.39, far - .45];
  b.bar([lamp[0], 8.16, lamp[2]], lamp, .009, finish.ironIn);
  hang(b, c.lamps, lamp, 5.2, { room: 0, reach: 10, flicker: .063 }, true);
  all.add(b.finish({ reflect: false }), stock.crowds());
  return all;
}
