// British War Department vehicles of the occupation: Thornycroft J three-ton lorry, Crossley 20/25 light tender,
// Triumph Model H. The bodies come from tools/vehicles.py; here they get their lettering and the glass of their lamps.
// The front looks towards +z, the origin lies on the ground between the axles.
import * as T from 'three';
import { Build, matrix, type V3 } from '../render/kit.ts';
import { finish } from '../render/materials.ts';
import type { Stock } from '../render/models.ts';
import { painted } from './parts.ts';

const { PI } = Math;
// Stencilled by hand, thin in places
function letters(text: string, w: number, h: number, o: { ink?: string; ground?: string; size?: number } = {}) {
  return painted(w, h, (c, W, H) => {
    if (o.ground) {
      c.fillStyle = o.ground;
      c.fillRect(0, 0, W, H);
    }
    c.fillStyle = o.ink ?? '#b7b09a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${H * (o.size ?? 0.8)}px "Gill Sans","Helvetica Neue",Arial,sans-serif`;
    c.fillText(text, W / 2, H * 0.54);
    if (o.ground) return;
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; ++i) {
      c.globalAlpha = 0.2 + ((i * 37) % 60) / 100;
      c.beginPath();
      c.arc((Math.sin(i * 78.2) * 0.5 + 0.5) * W, (Math.sin(i * 33.7 + 2) * 0.5 + 0.5) * H, H * 0.004 * (1 + (i % 9)), 0, 7);
      c.fill();
    }
  }, { px: 512, alpha: !o.ground, rough: 0.8 });
}
const lampsOf = {
  lorry: { r: 0.125, at: [[-0.57, 1.22, 2.665], [0.57, 1.22, 2.665]] },
  tender: { r: 0.118, at: [[-0.41, 1.02, 2.165], [0.41, 1.02, 2.165]] },
  bike: { r: 0.078, at: [[0, 0.86, 0.645]] },
} as const;
export function park(s: Stock, kind: keyof typeof lampsOf, m: T.Matrix4, o: { number?: string; lit?: boolean; hood?: boolean } = {}) {
  s.put(kind, m);
  if (kind === 'lorry') {
    s.put('lorrycab', m, 0x8c8262);
    if (o.hood !== false) s.put('lorrytilt', m, 0x7f7657);
  } else if (kind === 'tender') s.put('tenderhood', m, 0x857b5b);
  const g = new T.Group(),
    b = new Build(`Lamps of the ${kind}`),
    { r, at } = lampsOf[kind];
  for (const p of at)
    b.within({ at: p as unknown as V3, turn: [PI / 2, 0, 0] }, () => {
      if (o.lit) {
        // an acetylene flame before a mirror
        b.lathe([[0, -r * 0.6], [r * 0.5, -r * 0.42], [r * 0.93, 0]], finish.lamp, {}, 32);
        b.add(new T.SphereGeometry(r * 0.2, 14, 10), finish.lamp, { at: [0, -r * 0.2, 0] });
      } else b.lathe([[0, -r * 0.6], [r * 0.5, -r * 0.42], [r * 0.93, 0]], finish.steel, {}, 32);
      b.lathe([[0, r * 0.12], [r * 0.5, r * 0.09], [r * 0.93, 0]], finish.glass, {}, 32);
    });
  g.add(b.finish());
  const on = (mesh: T.Mesh, p: V3, turn: V3 = [0, 0, 0]) => {
    mesh.position.set(...p);
    mesh.rotation.set(turn[0], turn[1], turn[2], 'YXZ');
    g.add(mesh);
  };
  if (kind === 'lorry') {
    on(letters('THORNYCROFT', 0.5, 0.072, { ink: '#a89c78', ground: '#1f201a', size: 0.72 }), [0, 1.59, 2.664]);
    for (const q of [-1, 1]) on(letters(o.number ?? '', 0.8, 0.14), [q * 0.374, 1.4, 2.02], [0, (q * PI) / 2, 0]);
    on(letters(o.number ?? '', 0.76, 0.14), [0.45, 1.52, -3.622], [0, PI, 0]);
  } else if (kind === 'tender') for (const q of [-1, 1]) on(letters(o.number ?? '', 0.62, 0.105), [q * 0.402, 1.17, 1.28], [0, (q * PI) / 2, 0]);
  g.matrix.copy(m);
  g.matrixAutoUpdate = false;
  g.updateMatrixWorld(true);
  return g;
}
export const parked = (x: number, z: number, turn: number, lean = 0) => matrix({ at: [x, 0, z], turn: [0, turn, lean] });
