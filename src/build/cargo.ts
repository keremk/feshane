import * as T from 'three';
import { Build, matrix, random, skin, sweep, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import { painted } from './parts.ts';

// An atlas of broken inventory stencils and chalk tallies. These are prop
// numbers only. Both long faces and the low ends share a single draw.
export function shippingMarks() {
  const pos: number[] = [], uv: number[] = [], r = random(87);
  function face(pose: T.Matrix4, at: V3, turn: number, w: number) {
    const m = pose.clone().multiply(matrix({ at, turn: [0, turn, (r() - .5) * .112] }));
    const i = Math.floor(r() * 32);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [1, 1], [0, 1], [0, 0]]) {
      const p = new T.Vector3((x - .5) * w, (y - .5) * w * .5, 0).applyMatrix4(m);
      pos.push(p.x, p.y, p.z);
      uv.push(((i % 4) + x) / 4, 1 - (Math.floor(i / 4) + 1 - y) / 8);
    }
  }
  return {
    add(pose: T.Matrix4, chest: boolean) {
      for (const s of [-1, 1]) {
        if (chest && r() < .61) face(pose, [s * .603, .112, r() * .07 - .035], s * Math.PI / 2, .218);
        if (r() < .64) face(pose, [r() * .18 - .09, .12 + r() * .084, s * (chest ? .232 : s > 0 ? .189 : .2055)], s > 0 ? 0 : Math.PI, chest ? .32 : .28);
      }
    },
    finish() {
      const marks = painted(1, 1, (ctx, w, h) => {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 32; ++i) {
          ctx.save();
          ctx.translate(256 * (i % 4) + 128, 128 * Math.floor(i / 4) + 64);
          ctx.rotate((r() - .5) * .08);
          ctx.fillStyle = ctx.strokeStyle = i % 4 === 2 ? '#231b14cc' : ['#d4c492aa', '#d2c8a9cc', '#c8b881e5'][i % 3];
          if (i % 5 === 1) {
            ctx.lineWidth = 5;
            ctx.beginPath();
            for (let j = 0; j < 4; ++j) {
              ctx.moveTo(-62 + 34 * j + r() * 12, 31 + 9 * r());
              ctx.lineTo(-42 + 34 * j + r() * 8, -31 - 9 * r());
            }
            ctx.moveTo(-81, -19);
            ctx.lineTo(72, 18);
            ctx.stroke();
          } else {
            ctx.font = 'bold 107px "Times New Roman",serif';
            ctx.fillText(String(101 + Math.floor(400 * r())), 0, 9);
            ctx.clearRect(-97, -5, 194, 5);
          }
          ctx.restore();
        }
        // Bare wood along scratches, broken paint near the edges.
        for (let i = 0; i < 19500; ++i) ctx.clearRect(r() * w, r() * h, 1 + r() ** 3 * 20, .8 + r() ** 2 * 4);
      }, { px: 1024, alpha: true });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      marks.geometry.dispose();
      marks.geometry = g;
      marks.material.alphaTest = .18;
      marks.material.depthWrite = false;
      marks.layers.set(0);
      marks.name = 'Faded cargo marks';
      return marks;
    },
  };
}

// A folded oilskin over two cases. Gather the folds towards the knot at
// the edge. Sewn hems and the tie follow the same surface as the weave.
export function oilskin(b: Build) {
  const point = (u: number, v: number): V3 => {
    const end = Math.max(0, u - .56) / .44, t = Math.min(1, u / .56),
      z = (v - .5) * .765 - .047 * t + .025 * Math.sin(u * 7) + .043 * (v - .45) * end,
      fold = Math.sin(z * 32 + 2.8 * u) + .62 * Math.sin(z * 57 - 5 * u) + .42 * Math.cos(z * 104 + 9 * u),
      edge = Math.exp(-((u - .552) ** 2) * 253),
      wrinkle = Math.abs(v - .32) * .77 + .17;
    return [
      .362 - .838 * t - end * (.078 + fold * .046 * wrinkle) + .021 * edge + .031 * (1 - t) * Math.sin(z * 7),
      .71 + (.024 + .02 * fold) * wrinkle + .038 * Math.exp(-((t - .19) ** 2) * 230)
        - .02 * edge - end * (.49 - .213 * z + .032 * Math.cos(9 * z)),
      z,
    ];
  };
  const path = (v: number) => Array.from({ length: 49 }, (_, i) => point(i / 48, v));
  const grid = Array.from({ length: 53 }, (_, i) => path(i / 52));
  b.add(skin(grid), finish.cloth, { tint: 0x74684c });
  for (const row of [grid[0], grid[52], grid.map(q => q[0]), grid.map(q => q[48])])
    b.add(sweep(row, .0045, 5, row.length), finish.cloth, { tint: 0x53472f });
  const tie = path(.32);
  tie.unshift([.423, .71, -.144], [.454, .66, -.14], [.443, .42, -.14], [.426, .29, -.14]);
  tie.push([-.563, .076, -.19], [-.62, .022, -.3], [-.75, .017, -.38], [-.93, .018, -.346], [-1.12, .016, -.19], [-1.3, .017, -.22]);
  b.add(sweep(tie, .011, 7, 91), finish.rope, { tint: 0xb8a16b });
}
