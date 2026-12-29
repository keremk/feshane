// Istanbul around the depot in 1920: timber houses, the great mosques on their hills, cypresses of Eyüp, the depot of
// Karaağaç on the other shore, and the power station of Silahtarağa at the head of the Haliç.
import * as T from 'three';
import { Build, matrix, random, type V3 } from '../render/kit.ts';
import { finish, shared, type Finish } from '../render/materials.ts';
import { Smoke } from '../render/smoke.ts';
import { landmarks as at, waterLevel } from '../site.ts';
import type { Context } from '../world.ts';
import { inland, landAt } from './ground.ts';
import { chimney, openingPath, roofOver, slope } from './parts.ts';

type R = () => number;
const pick = <X,>(r: R, a: readonly X[]) => a[Math.floor(r() * a.length)];
const dark = 0x15181a,
  weathered = [0x6f6253, 0x7a6b58, 0x5d5247, 0x84745c, 0x64594c],
  washed = [0x8c5b45, 0xa58a5e, 0x8f8f7c, 0x9c8f78, 0x7b5a4b];

// A timber house of the old quarters: a closed ground floor, an upper floor on brackets, bay window, wide eaves
// detail: 2 near, 1 with dark panes, 0 only the shape
function house(name: string, seed: number, detail: 0 | 1 | 2) {
  const near = detail === 2;
  const b = new Build(name),
    r = random(seed),
    w = 5.6 + r() * 3.6,
    d = 7.5 + r() * 3,
    floors = r() < 0.35 ? 3 : 2,
    h = 2.85,
    jut = 0.35 + r() * 0.3,
    tint = pick(r, r() < 0.55 ? weathered : washed),
    stone = r() < 0.4,
    trim = new T.Color(tint).multiplyScalar(0.75).getHex();
  b.box(w, 4.4, d, finish.rubble, { at: [0, -1.7, 0] });
  b.box(w, h - 0.5, d, stone ? finish.limewash : finish.siding, { at: [0, 0.5 + (h - 0.5) / 2, 0], tint: stone ? 0xb9b09a : tint });
  const top = h * floors;
  b.box(w, top - h, d + jut, finish.siding, { at: [0, (h + top) / 2, jut / 2], tint });
  const bay = r() < 0.7 ? w * (0.4 + r() * 0.15) : 0,
    bx = (r() - 0.5) * (w - bay) * 0.6,
    face = d / 2 + jut;
  if (bay) {
    b.box(bay, top - h - 0.1, 0.95, finish.siding, { at: [bx, (h + top) / 2, face + 0.47], tint });
    if (near) for (const s of [-1, 0, 1]) b.bar([bx + s * bay * 0.4, h - 0.75, d / 2 + 0.05], [bx + s * bay * 0.4, h, face + 0.85], 0.06, finish.timber, { tint: trim }, 4, 0.06);
  }
  const pane = (x: number, y: number, z: number, turn: number, ww = 0.82, hh = 1.45, grille = false) =>
    b.within({ at: [x, y, z], turn: [0, turn, 0] }, () => {
      if (!near) {
        b.add(new T.PlaneGeometry(ww, hh), finish.plain, { at: [0, 0, 0.03], tint: dark });
        return;
      }
      b.box(ww + 0.2, 0.1, 0.12, finish.timber, { at: [0, hh / 2 + 0.05, 0.03], tint: trim });
      b.box(ww + 0.24, 0.07, 0.16, finish.timber, { at: [0, -hh / 2 - 0.03, 0.05], tint: trim });
      for (const s of [-1, 1]) b.box(0.1, hh, 0.08, finish.timber, { at: [s * (ww / 2 + 0.03), 0, 0.03], tint: trim, uvTurn: true });
      b.add(new T.PlaneGeometry(ww, hh), finish.plain, { at: [0, 0, 0.012], tint: dark });
      b.box(ww, 0.05, 0.05, finish.timber, { at: [0, 0.06, 0.03], tint: trim });
      b.box(0.045, hh, 0.045, finish.timber, { at: [0, 0, 0.03], tint: trim, uvTurn: true });
      if (grille) {
        // the lattice before the lower half
        for (let i = -4; i <= 4; ++i) for (const s of [-1, 1]) {
          const x0 = i * 0.17,
            half = hh * 0.25;
          const a = T.MathUtils.clamp(x0 - s * half * 0.6, -ww / 2, ww / 2),
            e = T.MathUtils.clamp(x0 + s * half * 0.6, -ww / 2, ww / 2);
          if (Math.abs(a - e) > 0.05) b.bar([a, -hh / 2 + 0.02, 0.09], [e, 0, 0.09], 0.011, finish.timber, { tint: trim }, 4, 0.006);
        }
        b.box(ww + 0.06, 0.05, 0.05, finish.timber, { at: [0, 0.02, 0.09], tint: trim });
      }
    });
  if (detail) for (let f = 0; f < floors; ++f) {
    const y = h * f + 1.65,
      z = f ? face : d / 2,
      n = Math.max(2, Math.floor(w / 1.75));
    for (let i = 0; i < n; ++i) {
      const x = ((i + 0.5) / n - 0.5) * w * 0.94;
      if (f && bay && Math.abs(x - bx) < bay / 2 + 0.45) continue;
      if (!f && i === 0) {
        b.box(1.1, 2.2, 0.08, finish.boards, { at: [x, 1.2, z + 0.02], tint: 0x4c3a2a, uvTurn: false });
        continue;
      }
      pane(x, y, z, 0, 0.82, f ? 1.45 : 1.0);
    }
    if (f && bay) {
      const k = Math.max(2, Math.round(bay / 1.15));
      for (let i = 0; i < k; ++i) pane(bx + ((i + 0.5) / k - 0.5) * bay * 0.96, y, face + 0.95, 0, 0.78, 1.5, true);
      for (const s of [-1, 1]) pane(bx + (s * bay) / 2, y, face + 0.48, (s * Math.PI) / 2, 0.5, 1.5);
    }
    for (const s of [-1, 1]) for (const zz of [-d * 0.25, d * 0.2]) if (r() < 0.7) pane((s * w) / 2, y, zz, (s * Math.PI) / 2, 0.78, f ? 1.4 : 0.9);
    for (const x of [-w * 0.27, w * 0.27]) pane(x, y, -d / 2, Math.PI, 0.78, f ? 1.4 : 0.9);
    if (near && f) b.box(w + 0.1, 0.16, 0.1, finish.timber, { at: [0, h * f, face + 0.02], tint: trim });
  }
  if (near) for (const s of [-1, 1]) for (const z of [-d / 2, face]) b.box(0.18, top - h, 0.18, finish.timber, { at: [s * (w / 2 - 0.02), (h + top) / 2, z - Math.sign(z) * 0.04], tint: trim, uvTurn: true });
  const e = 0.75,
    z1 = face + (bay ? 0.95 : 0) + 0.5,
    rise = 1.2 + r() * 0.5;
  if (near) roofOver(b, -w / 2 - e, w / 2 + e, -d / 2 - e, z1, top + 0.08, rise, finish.tiles, { hip: 0.9 });
  else {
    const x = w / 2 + e,
      z0 = -d / 2 - e,
      y = top,
      m = (z1 + z0) / 2,
      k = Math.max(0.3, (z1 - z0) / 2 - x * 0.85),
      p: V3 = [0, y + rise, m + k],
      q: V3 = [0, y + rise, m - k];
    slope(b, [[x, y, z1], [x, y, z0], q, p], finish.tiles);
    slope(b, [[-x, y, z0], [-x, y, z1], p, q], finish.tiles);
    slope(b, [[-x, y, z1], [x, y, z1], p], finish.tiles);
    slope(b, [[x, y, z0], [-x, y, z0], q], finish.tiles);
    if (detail) b.box(2 * x, 0.05, z1 - z0, finish.timber, { at: [0, y - 0.03, m], tint: 0x4d4338 });
  }
  if (detail) b.box(0.6, 1.9, 0.6, finish.brick, { at: [w * 0.22, top + rise * 0.6 + 0.5, -d * 0.18] });
  return b;
}
function windows(b: Build, w: number, y: number, n: number, ww: number, hh: number, z: number, turn: number, at0: V3 = [0, 0, 0]) {
  b.within({ at: at0, turn: [0, turn, 0] }, () => {
    for (let i = 0; i < n; ++i) b.add(new T.ShapeGeometry(new T.Shape(openingPath({ x: ((i + 0.5) / n - 0.5) * w, y, top: y + hh - ww * 0.4, w: ww }, 0, 6).map(([p, q]) => new T.Vector2(p, q)))), finish.plain, { at: [0, 0, z + 0.06], tint: dark });
  });
}
const dome = (b: Build, r: number, y: number, put: V3 = [0, 0, 0], flat = 0.86, seg = 32) => {
  const pts: [number, number][] = [[r * 1.05, 0], [r * 1.05, r * 0.05]];
  for (let i = 0; i <= 12; ++i) pts.push([Math.max(0.0001, Math.cos((i / 12) * Math.PI * 0.5) * r), r * 0.05 + Math.sin((i / 12) * Math.PI * 0.5) * r * flat]);
  b.lathe(pts, finish.lead, { at: [put[0], y, put[2]] }, seg);
  // finial with its crescent
  const t = y + r * (0.05 + flat),
    k = Math.max(0.35, r * 0.09);
  b.lathe([[0, 0], [k * 0.5, 0.05], [k * 0.12, k * 0.5], [k * 0.42, k * 0.9], [k * 0.1, k * 1.4], [k * 0.28, k * 1.8], [0.03, k * 2.4], [0, k * 3]], finish.brass, { at: [put[0], t, put[2]] }, 10);
};
function minaret(b: Build, x: number, z: number, h: number, r = 1.25, balconies = 1) {
  const base = h * 0.24;
  b.box(r * 2.9, base, r * 2.9, finish.ashlar, { at: [x, base / 2, z] });
  b.lathe([[r * 1.75, 0], [r * 1.05, r * 1.7]], finish.ashlar, { at: [x, base, z] }, 12);
  b.rod(r, h * 0.76 - base, finish.ashlar, { at: [x, base, z] }, 16, r * 0.94);
  for (let i = 0; i < balconies; ++i) {
    const y = h * (0.7 - i * 0.16);
    b.lathe([[r * 0.95, -r * 1.3], [r * 1.25, -r * 0.8], [r * 1.35, -r * 0.6], [r * 1.65, -r * 0.2], [r * 1.75, 0], [r * 1.75, r * 0.85], [r * 1.66, r * 0.85], [r * 1.66, 0], [0, 0]], finish.stone, { at: [x, y, z] }, 16);
  }
  b.rod(r * 0.8, h * 0.13, finish.ashlar, { at: [x, h * 0.7, z] }, 16);
  b.lathe([[r * 0.98, 0], [r * 0.98, 0.15], [r * 0.5, h * 0.085], [0.05, h * 0.17]], finish.lead, { at: [x, h * 0.83, z] }, 16);
  b.lathe([[0, 0], [0.22, 0.2], [0.06, 0.5], [0.16, 0.8], [0.03, 1.3], [0, 1.9]], finish.brass, { at: [x, h - 0.05, z] }, 8);
}
interface Mosque {
  side: number;
  h: number;
  r: number;
  semi?: ('n' | 's' | 'e' | 'w')[];
  minarets: [number, number, number, number?][];
  porch?: boolean;
  f?: Finish;
}
function mosque(name: string, m: Mosque) {
  const b = new Build(name),
    { side: s, h, r, semi = [], f = finish.ashlar } = m;
  b.box(s, h + 6, s, f, { at: [0, h / 2 - 3, 0] });
  b.box(s + 0.8, 0.5, s + 0.8, finish.stone, { at: [0, h, 0] });
  const n = Math.max(3, Math.round(s / 5));
  for (let k = 0; k < 4; ++k) {
    windows(b, s * 0.9, h * 0.1, n, 1.4, 2.6, s / 2, (k * Math.PI) / 2);
    windows(b, s * 0.9, h * 0.48, n, 1.3, 2.4, s / 2, (k * Math.PI) / 2);
    windows(b, s * 0.7, h * 0.76, n - 1, 1.1, 1.8, s / 2, (k * Math.PI) / 2);
  }
  let y = h + 0.2;
  if (semi.length) {
    // half domes lean on a raised block below the great dome
    const q = r * 2.05;
    b.box(q, r * 0.62, q, f, { at: [0, y + r * 0.31, 0] });
    for (const d of semi) {
      const p: V3 = d === 'e' ? [q / 2, 0, 0] : d === 'w' ? [-q / 2, 0, 0] : d === 'n' ? [0, 0, -q / 2] : [0, 0, q / 2];
      dome(b, r * 0.92, y, p, 0.62, 24);
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      dome(b, r * 0.3, y + 0.4, [x * s * 0.39, 0, z * s * 0.39], 0.8, 16);
      b.rod(r * 0.13, r * 0.95, f, { at: [x * q * 0.5, y, z * q * 0.5] }, 8);
      dome(b, r * 0.14, y + r * 0.95, [x * q * 0.5, 0, z * q * 0.5], 1, 10);
    }
    y += r * 0.62;
  } else for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b.rod(r * 0.16, r * 0.42, f, { at: [x * s * 0.42, y, z * s * 0.42] }, 8);
    dome(b, r * 0.17, y + r * 0.42, [x * s * 0.42, 0, z * s * 0.42], 0.9, 10);
  }
  b.rod(r * 1.06, r * 0.3, f, { at: [0, y, 0] }, 28);
  for (let i = 0; i < 24; ++i) {
    const a = (i / 24) * Math.PI * 2;
    b.within({ at: [Math.sin(a) * r * 1.062, y + r * 0.15, Math.cos(a) * r * 1.062], turn: [0, a, 0] }, () => b.add(new T.PlaneGeometry(r * 0.1, r * 0.2), finish.plain, { at: [0, 0, 0.04], tint: dark }));
  }
  dome(b, r, y + r * 0.3, [0, 0, 0], 0.88);
  if (m.porch ?? true) {
    const k = s / 5;
    for (let i = 0; i < 5; ++i) {
      const x = (i - 2) * k;
      dome(b, k * 0.42, h * 0.42, [x, 0, s / 2 + k * 0.5], 0.75, 14);
    }
    b.box(s, 0.9, k, f, { at: [0, h * 0.42 - 0.45, s / 2 + k * 0.5] });
    for (let i = 0; i <= 5; ++i) b.rod(0.32, h * 0.42 - 0.9, finish.marble, { at: [(i - 2.5) * k * 0.97, 0, s / 2 + k * 0.92] }, 10);
  }
  for (const [x, z, mh, bal] of m.minarets) minaret(b, x, z, mh, 1.05 + mh * 0.008, bal ?? 1);
  return b.finish();
}
const tree = { ...finish.earth, puddles: false, color: 0x2c3524, bump: 2.6, rough: 1.1 } as Finish;
tree.surface = 'earth';
function cypress(seg: number, rings: number, seed: number) {
  const b = new Build('Cypress'),
    r = random(seed),
    g = new T.CylinderGeometry(0.02, 1, 1, seg, rings, true),
    p = g.attributes.position as T.BufferAttribute,
    ph = r() * 9;
  for (let i = 0; i < p.count; ++i) {
    const y = p.getY(i) + 0.5,
      a = Math.atan2(p.getZ(i), p.getX(i)),
      q = Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, y * 0.97 + 0.03), 0.62)), 0.7) * (1 + Math.sin(a * 5 + y * 19 + ph) * 0.13 + Math.sin(a * 3 - y * 31) * 0.1);
    p.setXYZ(i, Math.cos(a) * q, y, Math.sin(a) * q);
  }
  g.computeVertexNormals();
  b.add(g, tree, { scale: [1.35, 14, 1.35], at: [0, 0.9, 0] });
  if (seg > 6) b.rod(0.22, 1.6, finish.bark, { at: [0, -0.4, 0] }, 6);
  return b;
}
// Lamps too far away to light anything: points that keep a size on the film
function farLights(list: [number, number, number, number, number][]) {
  const g = new T.BufferGeometry(),
    col = new T.Color();
  g.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(([x, y, z]) => [x, y, z]), 3));
  g.setAttribute('color', new T.Float32BufferAttribute(list.flatMap(([, , , p, c]) => (col.set(c), [col.r * p, col.g * p, col.b * p])), 3));
  const m = new T.ShaderMaterial({
    uniforms: { uTime: shared.time, uDay: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 color;uniform float uTime,uDay,uPx;varying vec3 vC;void main(){vec4 v=viewMatrix*vec4(position,1.);float d=length(v.xyz);gl_Position=projectionMatrix*v;
      float s=clamp(520.*uPx/d,1.6*uPx,5.*uPx);gl_PointSize=s;float f=1.+.12*sin(uTime*7.+position.x)*sin(uTime*3.1+position.z);
      vC=color*f*(1.-uDay)*exp(-d*.0007)*min(3.,40000./(d*s*s)*uPx*uPx*.02);}`,
    fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.2,r),1.);}',
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const p = new T.Points(g, m);
  p.frustumCulled = false;
  p.layers.enable(1);
  p.renderOrder = 8;
  return p;
}

export function city(c: Context) {
  const all = new T.Group(),
    r = random(1453),
    lights: [number, number, number, number, number][] = [],
    place = (g: T.Object3D, [x, z]: [number, number], turn: number, y = landAt(x, z)) => {
      g.position.set(x, y, z);
      g.rotation.y = turn;
      g.updateMatrixWorld(true);
      all.add(g);
      keep.push([x, z, 34]);
      return g;
    },
    keep: [number, number, number][] = [],
    qibla = 2.55;

  // Landmarks
  place(mosque('Zal Mahmut Paşa', { side: 22, h: 17, r: 6.2, minarets: [[-14, 9, 38]], f: finish.ashlar }), at.zal, qibla);
  place(mosque('Eyüp Sultan', { side: 26, h: 13, r: 8.8, semi: ['n', 's', 'e', 'w'], minarets: [[-16, 15, 50, 2], [16, 15, 50, 2]] }), at.eyup, qibla);
  place(mosque('Defterdar', { side: 13, h: 8, r: 4.8, minarets: [[8, 6, 27]] }), at.defterdar, qibla);
  place(mosque('Cezeri Kasım Paşa', { side: 13, h: 8.5, r: 4.9, minarets: [[8, 6, 28]] }), at.cezeri, qibla);
  place(mosque('Shah Sultan', { side: 12, h: 7.5, r: 4.4, minarets: [[-8, 6, 25]], f: finish.limewash }), at.shah, qibla);
  place(mosque('Yavuz Selim', { side: 32, h: 20, r: 12.4, minarets: [[-22, 17, 50], [22, 17, 50]] }), at.yavuz, qibla);
  place(mosque('Fatih', { side: 42, h: 23, r: 13.2, semi: ['n', 's', 'e', 'w'], minarets: [[-26, 22, 62, 2], [26, 22, 62, 2]] }), at.fatih, qibla);
  place(mosque('Süleymaniye', { side: 58, h: 30, r: 13.4, semi: ['n', 's'], minarets: [[-31, 30, 74, 3], [31, 30, 74, 3], [-31, 78, 56, 2], [31, 78, 56, 2]] }), at.suleymaniye, qibla);
  place(mosque('Mihrimah', { side: 27, h: 25, r: 10.2, minarets: [[-18, 13, 42]] }), at.mihrimah, qibla);
  for (const [x, z] of [[-560, -170], [-880, -60], [-1240, -330], [420, -260], [-900, 640], [-420, 610], [760, 640], [-1700, -160], [320, -190], [-2100, 40]] as [number, number][]) place(mosque('Mescit', { side: 11, h: 7.5, r: 4.2, minarets: [[7, 5, 22 + r() * 6]], porch: false, f: r() < 0.5 ? finish.limewash : finish.ashlar }), [x, z], qibla + r() * 0.4);
  place(school(), at.greekSchool, 0.5);
  place(ironChurch(), at.bulgar, 0.9);
  place(galata(), at.galata, 0);
  place(walls(), at.ayvansaray, 0, 0);
  place(barracks(), at.humbarahane, Math.PI, Math.max(1, landAt(...at.humbarahane)));
  const [kx, kz] = at.karaagac,
    ky = Math.max(0.6, landAt(kx, kz));
  place(sheds(), at.karaagac, Math.PI + 0.12, ky);
  for (let i = 0; i < 9; ++i) lights.push([kx - 96 + i * 24 + (r() - 0.5) * 5, ky + 4.6, kz - 16 - (i % 2) * 3, 4, i % 4 === 1 ? 0xffdcae : 0xffb46a]);
  const [sx, sz] = at.silahtaraga,
    sy = Math.max(1, landAt(sx, sz));
  place(powerStation(), at.silahtaraga, 0.6, sy);
  for (let i = 0; i < 16; ++i) lights.push([sx + (r() - 0.5) * 130, sy + 3 + r() * 13, sz + (r() - 0.5) * 90, 5, 0xfff0d2]);
  const plume = new Smoke(60, { life: 60, size: 9, grow: 42, rise: 2.1, dark: 0.1, thick: 0.4 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  all.add(plume.mesh);
  let puff = 0;
  c.ticks.push((_, dt) => {
    puff += dt;
    if (puff < 1.1) return;
    puff = 0;
    plume.puff(sx + (Math.random() < 0.5 ? -16 : 16), sy + 46, sz, 0.8);
  });

  // Quarters: rows of houses along narrow streets that follow the shore
  const kinds = Array.from({ length: 6 }, (_, i) => house(`House ${i}`, 11 + i * 17, 2)),
    plain = Array.from({ length: 6 }, (_, i) => house(`Far house ${i}`, 11 + i * 17, 1)),
    shape = Array.from({ length: 4 }, (_, i) => house(`House shape ${i}`, 11 + i * 17, 0)),
    sets = [kinds, plain, shape],
    free = (x: number, z: number) => {
      if (x > -236 && x < 112 && z > -104) return false;
      if (inland(x, z) < 9) return false;
      if (Math.abs(x - at.karaagac[0]) < 150 && Math.abs(z - at.karaagac[1]) < 42) return false;
      // the cemetery on the hill above Eyüp stays open
      if (x > 640 && x < 1500 && z > -420 && z < 330 && Math.hypot((x - 1020) / 420, (z + 30) / 230) < 1) return false;
      return keep.every(([a, b, d]) => Math.hypot(x - a, z - b) > d);
    };
  const quarter = (x0: number, x1: number, z0: number, z1: number, chance: number, step = 1) => {
    const lists = sets.map((k) => k.map(() => [] as T.Matrix4[])),
      tints = sets.map((k) => k.map(() => [] as T.Color[]));
    for (let z = z0, j = 0; z < z1; z += 13.5 * step, ++j) for (let x = x0; x < x1; ) {
      const wide = 8 + r() * 3.4;
      x += wide * step;
      if (r() > chance) continue;
      const bend = Math.sin(x * 0.011 + z * 0.004) * 7 + Math.sin(x * 0.031 + j) * 2.4,
        px = x,
        pz = z + bend + (r() - 0.5) * 1.6;
      if (!free(px, pz)) continue;
      const e = 5,
        y = Math.min(landAt(px - e, pz - e), landAt(px + e, pz + e), landAt(px - e, pz + e), landAt(px + e, pz - e)),
        s = landAt(px, pz + 20) < landAt(px, pz - 20) ? 0 : Math.PI,
        turn = (j % 2 ? 0 : Math.PI) * (r() < 0.85 ? 1 : 0) + (r() < 0.2 ? s : 0) + (r() - 0.5) * 0.16 + Math.cos(x * 0.011) * -0.06,
        d = Math.hypot(Math.max(0, px - 150, -245 - px), Math.max(0, -92 - pz, pz - 60)),
        l = d < 42 ? 0 : d < 480 ? 1 : 2,
        k = Math.floor(r() * sets[l].length),
        q = 0.62 + r() * 0.5;
      lists[l][k].push(matrix({ at: [px, y + 0.4, pz], turn: [0, turn, 0], scale: [1, 0.94 + r() * 0.14, 1] }));
      tints[l][k].push(new T.Color(q, q * (0.95 + r() * 0.05), q * (0.88 + r() * 0.1)));
      if (r() < 0.022) lights.push([px + Math.sin(turn) * 6, y + 4.8 + r() * 0.5, pz + Math.cos(turn) * 6, 0.32, 0xff9d4a]);
    }
    sets.forEach((set, l) => set.forEach((h, k) => {
      if (!lists[l][k].length) return;
      all.add(h.instances(lists[l][k], { cast: false, tints: tints[l][k], reflect: l > 0 }));
      if (l) return;
      // The mirrors see the plain form
      const twin = plain[k].instances(lists[l][k], { cast: false, tints: tints[l][k] });
      twin.traverse((o) => o.layers.set(1));
      all.add(twin);
    }));
  };
  quarter(-490, 130, -330, -100, 0.86);
  quarter(-490, -236, -100, 40, 0.86);
  quarter(112, 520, -330, 70, 0.8);
  quarter(520, 760, -420, 120, 0.72);
  quarter(-1400, -490, -520, 120, 0.8);
  quarter(-2600, -1400, -560, 420, 0.7, 1.35);
  quarter(-4200, -2600, -900, 900, 0.6, 2.1);
  quarter(-1500, 260, 430, 900, 0.62, 1.15);
  quarter(-2900, -1500, 640, 1500, 0.55, 1.7);
  quarter(420, 1300, 470, 760, 0.16, 1.2);

  // Cypresses: the hill of Eyüp, and the small graveyards between the houses
  const near: T.Matrix4[] = [],
    far: T.Matrix4[] = [];
  const grow = (x: number, z: number, k = 1) => {
    if (inland(x, z) < 5 || (x > -232 && x < 106 && z > -98)) return;
    (Math.hypot(x, z) < 330 ? near : far).push(matrix({ at: [x, landAt(x, z) - 0.2, z], turn: [0, r() * 6.28, (r() - 0.5) * 0.05], scale: [k * (0.75 + r() * 0.6), k * (0.6 + r() * 0.75), k * (0.75 + r() * 0.6)] }));
  };
  for (let i = 0; i < 1500; ++i) {
    const a = r() * 6.283,
      q = Math.sqrt(r());
    grow(1020 + Math.cos(a) * q * 430, -30 + Math.sin(a) * q * 240);
  }
  for (const [x, z, n, d] of [[136, -158, 16, 26], [-214, -140, 12, 20], [-14, -190, 14, 20], [532, -190, 40, 60], [-560, -200, 14, 24], [-880, -90, 14, 26], [330, -220, 24, 40], [-300, -240, 16, 26], [-60, -132, 7, 12], [66, -126, 6, 12], [-420, 640, 60, 90], [-900, 700, 50, 90], [...at.yavuz, 20, 60], [...at.suleymaniye, 30, 90], [...at.fatih, 20, 80]] as [number, number, number, number][])
    for (let i = 0; i < n; ++i) grow(x + (r() + r() - 1) * d, z + (r() + r() - 1) * d);
  all.add(cypress(9, 12, 3).instances(near, { cast: false }), cypress(6, 5, 4).instances(far.filter((m) => m.elements[12] > 330), { cast: false }), cypress(5, 5, 4).instances(far.filter((m) => m.elements[12] <= 330), { cast: false }));
  // Graves on the hill
  const stone = new Build('Headstone');
  stone.box(0.34, 1.5, 0.12, finish.marble, { at: [0, 0.6, 0] });
  stone.lathe([[0, 0], [0.13, 0.02], [0.17, 0.12], [0.13, 0.24], [0, 0.28]], finish.marble, { at: [0, 1.35, 0] }, 5);
  const graves: T.Matrix4[] = [];
  for (const [x, z, n, d] of [[136, -158, 60, 22], [-214, -140, 50, 18], [-14, -190, 50, 18], [700, -60, 700, 90]] as const) for (let i = 0; i < n; ++i) {
    const px = x + (r() - 0.5) * 2 * d,
      pz = z + (r() - 0.5) * 2 * d;
    if (pz > -100 && px < 110) continue;
    graves.push(matrix({ at: [px, landAt(px, pz) - 0.1, pz], turn: [(r() - 0.5) * 0.3, qibla + (r() - 0.5) * 0.3, (r() - 0.5) * 0.3] }));
  }
  all.add(stone.instances(graves, { cast: false, reflect: false }));

  for (const [x, z, t] of [[-190, -106, 1], [-120, -110, 0.8], [40, -112, 1.1], [106, -52, 0.9], [-246, -30, 1.1], [118, 8, 1]] as const) all.add(plane(x, z, t, r));
  all.add(pier(c, lights), warship(lights));
  for (let i = 0; i < 26; ++i) {
    const x = -2600 + i * 170 + r() * 60;
    for (const [z0, z1] of [[-500, 420], [900, 380]] as const) for (let k = 0; k <= 60; ++k) {
      const z = z0 + ((z1 - z0) * k) / 60;
      if (inland(x, z) < 3 && inland(x, z) > -14) {
        if (r() < 0.4 && !(x > -240 && x < 110 && z < 60)) lights.push([x, Math.max(1, landAt(x, z)) + 3.2, z, 0.5, 0xffc27a]);
        break;
      }
    }
  }
  const far1 = farLights(lights);
  all.add(far1);
  c.ticks.push(() => {
    // Deep in the hall nothing of the city can be seen
    const e = shared.camera.value.elements;
    const under = e[14] < -0.6 && e[14] > -62.5 && Math.abs(e[12]) < 65 && e[13] < 6;
    // e[10] > 0: the camera looks away from the gate
    all.visible = !(under && (e[14] < -9 || e[10] > 0.35));
    const u = (far1.material as T.ShaderMaterial).uniforms;
    u.uDay.value = T.MathUtils.smoothstep((c.air.uAmb.value as T.Color).g, 0.09, 0.3);
    u.uPx.value = Math.max(1, c.gl.getDrawingBufferSize(new T.Vector2()).y / 800);
  });
  return all;
}
// Plane tree in October: half its leaves are gone
function plane(x: number, z: number, k: number, r: R) {
  const b = new Build('Plane tree'),
    tips: V3[] = [];
  const grow = (p: T.Vector3, d: T.Vector3, len: number, rad: number, n: number) => {
    const e = p.clone().addScaledVector(d, len);
    b.bar([p.x, p.y, p.z], [e.x, e.y, e.z], rad, finish.bark, { tint: 0xb0a890 }, n > 2 ? 9 : 5);
    if (n === 0) return void tips.push([e.x, e.y, e.z]);
    const m = n > 3 ? 3 : 2 + (r() < 0.5 ? 1 : 0);
    for (let i = 0; i < m; ++i) {
      const a = (i / m) * 6.28 + r() * 1.4,
        s = 0.45 + r() * 0.35,
        q = new T.Vector3(Math.cos(a) * s, 0, Math.sin(a) * s).add(d).add(new T.Vector3(0, 0.12, 0)).normalize();
      grow(e, q, len * (0.68 + r() * 0.16), rad * 0.62, n - 1);
    }
    if (n < 3) tips.push([e.x, e.y, e.z]);
  };
  grow(new T.Vector3(0, -0.4, 0), new T.Vector3((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize(), 4.2 * k, 0.5 * k, 5);
  const leaf = new Build('Leaves'),
    g = new T.BufferGeometry(),
    s = 0.13;
  g.setAttribute('position', new T.Float32BufferAttribute([-s, 0, 0, 0, 0.03, -s, s, 0, 0, -s, 0, 0, s, 0, 0, 0, -0.03, s, s, 0, 0, 0, 0.03, -s, -s, 0, 0, s, 0, 0, -s, 0, 0, 0, -0.03, s], 3));
  g.computeVertexNormals();
  leaf.add(g, finish.canvas, { tint: 0x8d7a35 });
  const l: T.Matrix4[] = [];
  for (const t of tips) for (let i = 0; i < 7; ++i) l.push(matrix({ at: [t[0] + (r() - 0.5) * 1.3, t[1] + (r() - 0.5) * 1.1, t[2] + (r() - 0.5) * 1.3], turn: [r() * 6, r() * 6, r() * 6], scale: 0.8 + r() * 0.9 }));
  const all = new T.Group();
  all.add(b.finish(), leaf.instances(l, { tints: l.map(() => new T.Color().setHSL(0.08 + r() * 0.09, 0.5, 0.45 + r() * 0.3)) }));
  all.position.set(x, landAt(x, z), z);
  return all;
}
// The Greek school above Fener: red brick, with its round tower
function school() {
  const b = new Build('Greek school'),
    f = finish.brick;
  b.box(56, 26, 22, f, { at: [0, 9, 0] });
  for (const x of [-28, 28]) b.box(10, 30, 26, f, { at: [x, 11, 0] });
  for (let k = 0; k < 4; ++k) for (const s of [0, Math.PI]) windows(b, 48, 2 + k * 5, 11, 1.7, 3.2, 11, s);
  b.box(18, 34, 25, f, { at: [0, 13, 0] });
  b.rod(6.4, 12, f, { at: [0, 30, 0] }, 20);
  for (let i = 0; i < 12; ++i) b.within({ at: [0, 0, 0], turn: [0, i * 0.5236, 0] }, () => windows(b, 1, 33, 1, 1.4, 4, 6.42, 0));
  dome(b, 6.6, 42, [0, 0, 0], 0.95);
  for (const x of [-33, -23, 23, 33]) b.lathe([[1.4, 0], [1.4, 3], [0, 7]], f, { at: [x, 26, 12] }, 10);
  return b.finish();
}
function ironChurch() {
  const b = new Build('Bulgarian church'),
    f = finish.paint,
    tint = 0x8b8f8a;
  b.box(14, 14, 30, f, { at: [0, 6, 0], tint });
  b.box(20, 11, 12, f, { at: [0, 5, -6], tint });
  roofOver(b, -7.4, 7.4, -15.4, 15.4, 13, 4, finish.sheet, { hip: 0, along: 'z' });
  b.box(6.4, 26, 6.4, f, { at: [0, 12, 14], tint });
  for (const [y, q] of [[25, 3], [31, 2.4]] as const) b.rod(q, 6, f, { at: [0, y, 14], tint }, 8);
  b.lathe([[2.8, 0], [2.4, 1.4], [0.7, 4], [0.3, 6.5], [0, 8]], finish.lead, { at: [0, 37, 14] }, 12);
  for (const s of [0, 1]) windows(b, 24, 3, 6, 1.6, 7, 7, (s ? 1 : -1) * (Math.PI / 2));
  return b.finish();
}
// The tower of Galata lost its pointed roof in the storm of 1875; in 1920 it ended in two low storeys and a flagstaff
function galata() {
  const b = new Build('Galata Tower');
  b.rod(8.4, 44, finish.rubble, { at: [0, -2, 0] }, 28, 8.0);
  b.lathe([[8, 0], [8.8, 0.8], [8.8, 1.8], [8.2, 2]], finish.stone, { at: [0, 41, 0] }, 28);
  b.rod(7.2, 6.5, finish.ashlar, { at: [0, 42.5, 0] }, 28);
  for (let i = 0; i < 14; ++i) b.within({ turn: [0, i * 0.4488, 0] }, () => windows(b, 1, 43.4, 1, 1.7, 4.2, 7.22, 0));
  b.rod(5, 5, finish.siding, { at: [0, 49, 0], tint: 0xa59a80 }, 20);
  b.lathe([[5.6, 0], [5.6, 0.3], [3, 1.4], [0, 1.9]], finish.lead, { at: [0, 54, 0] }, 20);
  b.rod(0.16, 9, finish.timber, { at: [0, 55.6, 0] }, 6);
  return b.finish();
}
// Byzantine land walls where they come down to Ayvansaray
function walls() {
  const b = new Build('Land walls'),
    r = random(447),
    [ox, oz] = at.ayvansaray;
  for (let i = 0; i < 13; ++i) {
    const x = Math.sin(i * 0.5) * 9,
      z = 60 - i * 34;
    if (inland(ox + x, oz + z) < 4) continue;
    const y = landAt(ox + x, oz + z),
      h = 10 + r() * 5;
    b.box(9.5, h + 5, 10, finish.rubble, { at: [x, y + h / 2 - 2.5, z], turn: [0, r() * 0.2, 0] });
    const n = landAt(ox + Math.sin(i * 0.5 + 0.25) * 9, oz + z - 17),
      q = 6.5 + r() * 2.5;
    b.box(3.6, q + 6, 28, finish.rubble, { at: [Math.sin(i * 0.5 + 0.25) * 9, n + q / 2 - 3, z - 17] });
    for (let k = 0; k < 9; ++k) if (r() < 0.7) b.box(1.2, 1.2, 1.5, finish.rubble, { at: [Math.sin(i * 0.5 + 0.25) * 9 - 1, n + q + 0.5, z - 29 + k * 2.9] });
  }
  return b.finish();
}
function barracks() {
  const b = new Build('Barracks');
  b.box(128, 15, 17, finish.limewash, { at: [0, 4.5, 0], tint: 0xb8a98c });
  for (let k = 0; k < 2; ++k) for (const s of [0, Math.PI]) windows(b, 124, 1.4 + k * 5, 34, 1.5, 3, 8.5, s);
  b.box(18, 20, 20, finish.limewash, { at: [0, 6, 0.6], tint: 0xb8a98c });
  roofOver(b, -65, 65, -9.6, 9.6, 12, 4.4, finish.tiles, {});
  roofOver(b, -10, 10, -10.6, 12, 16, 4.4, finish.tiles, {});
  return b.finish();
}
// Karaağaç: sheds along the opposite shore where the raid of October 1920 took place
function sheds() {
  const b = new Build('Karaağaç depot');
  for (let i = 0; i < 5; ++i) {
    const x = (i - 2) * 42;
    b.box(37, 8.5, 15, i % 2 ? finish.limewash : finish.brick, { at: [x, 2.2, 0], tint: i % 2 ? 0xa79f8c : 0xffffff });
    windows(b, 33, 1.6, 7, 1.8, 3.2, 7.5, 0, [x, 0, 0]);
    roofOver(b, x - 19.5, x + 19.5, -8.6, 8.6, 6.5, 4.2, i % 2 ? finish.tiles : finish.sheet, { hip: 0, along: 'x', gable: { f: i % 2 ? finish.limewash : finish.brick, inset: 1, tint: i % 2 ? 0xa79f8c : 0xffffff } });
  }
  // chests on the quay, waiting for the boats
  for (let i = 0; i < 26; ++i) b.box(1.5, 0.5 + (i % 3) * 0.5, 1, finish.timber, { at: [-70 + Math.floor(i / 2) * 11 + (i % 2) * 1.8, 0.1 + (i % 3) * 0.25, 13 + (i % 4)], turn: [0, (i % 5) * 0.06, 0], tint: 0x8a7350 });
  for (const x of [-52, -8, 46]) b.box(9, 1.1, 2.6, finish.timber, { at: [x, -1.7, 22.4], tint: 0x4b4236 }, 0.3);
  for (let i = 0; i < 10; ++i) b.box(0.18, 5, 0.18, finish.timber, { at: [-96 + i * 24 - 12, 2, 14], tint: 0x5c5040 });
  b.box(214, 3.4, 5, finish.ashlar, { at: [0, -1.9, 18] });
  chimney(b, 118, -6, 3, 27, true);
  return b.finish();
}
function powerStation() {
  const b = new Build('Silahtarağa');
  b.box(74, 17, 26, finish.brick, { at: [0, 5.5, 0] });
  b.box(50, 22, 20, finish.brick, { at: [-6, 8, -22] });
  roofOver(b, -38, 38, -14, 14, 14, 6, finish.sheet, { hip: 0, along: 'x', gable: { f: finish.brick, inset: 0.8 } });
  roofOver(b, -32, 20, -33, -11, 19, 5, finish.sheet, { hip: 0, along: 'x', gable: { f: finish.brick, inset: 0.8 } });
  for (const s of [0, Math.PI]) b.within({ turn: [0, s, 0] }, () => { for (let i = 0; i < 13; ++i) b.add(new T.PlaneGeometry(2.8, 8), finish.window, { at: [(i - 6) * 5.4, 6.5, 13.1], tint: 0xffe6bb }); });
  for (const x of [-16, 16]) b.rod(1.7, 46, finish.iron, { at: [x, 0, -36] }, 16, 1.3);
  return b.finish();
}
// The ferry pier of Defterdar: planks on piles, and a ticket house of wood
function pier(c: Context, lights: [number, number, number, number, number][]) {
  const b = new Build('Defterdar pier'),
    r = random(6),
    x0 = -322;
  let z0 = 52;
  while (z0 > -40 && inland(x0, z0) < 4) z0 -= 1;
  const y = 0.35;
  for (let z = z0 - 2; z < 58; z += 0.24) b.box(7.4 + r() * 0.1, 0.06, 0.225, finish.boards, { at: [x0, y + (r() - 0.5) * 0.02, z], uvTurn: true, tint: 0x9a8b74 });
  for (let z = z0; z < 58; z += 3.2) for (const s of [-1, 1]) {
    b.rod(0.17, 5, finish.bark, { at: [x0 + s * 3.4, -4.4, z] }, 8);
    b.bar([x0 + s * 3.4, waterLevel + 0.2, z], [x0 - s * 3.4, y - 0.1, z], 0.07, finish.timber, { tint: 0x57493a }, 4, 0.05);
  }
  b.box(5.4, 3.2, 7.5, finish.siding, { at: [x0, y + 1.6, 46], tint: 0x8c8a72 });
  windows(b, 6.6, y + 1, 4, 0.9, 1.6, 2.7, Math.PI / 2, [x0, 0, 46]);
  windows(b, 6.6, y + 1, 4, 0.9, 1.6, 2.7, -Math.PI / 2, [x0, 0, 46]);
  roofOver(b, x0 - 3.9, x0 + 3.9, 41, 51, y + 3.3, 1.3, finish.tiles, {});
  c.lamps.add([x0 + 3.2, y + 2.7, 52], 5, { reach: 18 });
  lights.push([x0 + 3.2, y + 2.7, 52, 0.5, 0xffb062]);
  // boats of the quarter pulled up, piles in the water
  for (let i = 0; i < 14; ++i) b.rod(0.12, 4.2, finish.bark, { at: [x0 + 24 + i * 5 + r() * 2, -3.2, 41 + r() * 9], turn: [(r() - 0.5) * 0.14, 0, (r() - 0.5) * 0.14] }, 7);
  return b.finish();
}
// A warship of the disarmed Ottoman fleet, laid up in the Haliç
function warship(lights: [number, number, number, number, number][]) {
  const b = new Build('Laid-up warship'),
    p = finish.paint,
    t = 0x5d6265;
  const g = new T.Group();
  const hull: [number, number][] = [[-57, 0], [-56, 5.6], [-30, 5.4], [30, 5.8], [59, 7.4], [55, 3], [55.5, 0], [52, -2], [-54, -2]];
  b.add(new T.ExtrudeGeometry(new T.Shape(hull.map(([x, y]) => new T.Vector2(x, y))), { depth: 14, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 2.4, bevelSegments: 2 }).translate(0, 0, -7), p, { tint: t });
  for (const [x, y, w, h, d] of [[0, 9, 48, 6, 12], [18, 14, 12, 5, 9], [-20, 13.5, 9, 4, 8], [19, 18, 8, 3, 7]] as const) b.box(w, h, d, p, { at: [x, y, 0], tint: t });
  for (const x of [7, -6]) b.rod(2, 14, p, { at: [x, 11, 0], tint: t }, 16);
  for (const [x, y, h] of [[24, 15, 27], [-22, 13, 25]] as const) {
    b.rod(0.55, h, p, { at: [x, y, 0], tint: t }, 8, 0.25);
    b.rod(1.7, 1.6, p, { at: [x, y + 9, 0], tint: t }, 12);
    b.bar([x, y + h * 0.75, -6], [x, y + h * 0.75, 6], 0.16, p, { tint: t }, 5);
  }
  for (const [x, y, s] of [[36, 6.5, 1], [-34, 6, -1]] as const) {
    b.rod(4, 3, p, { at: [x, y, 0], tint: t }, 18);
    for (const z of [-1, 1]) b.bar([x, y + 1.8, z], [x + s * 12, y + 2.6, z], 0.34, p, { tint: t }, 8);
  }
  g.add(b.finish());
  let z = 300;
  while (z < 700 && inland(-1150, z) < -70) z += 5;
  while (z > -200 && inland(-1150, z) > -70) z -= 5;
  g.position.set(-1150, waterLevel, z);
  g.rotation.y = 0.35;
  lights.push([-1150 + 22, 22, z, 0.6, 0xffc27a], [-1150 - 50, 8, z + 17, 0.5, 0xffc27a]);
  return g;
}
