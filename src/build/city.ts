// Istanbul around the depot in 1920: timber houses, the great mosques on their hills, cypresses of Eyüp, the depot of
// Karaağaç on the other shore, and the power station of Silahtarağa at the head of the Haliç.
import * as T from 'three';
import { Build, matrix, random, skin, sweep, type V3 } from '../render/kit.ts';
import { finish, shared, type Finish } from '../render/materials.ts';
import { Smoke } from '../render/smoke.ts';
import { atDepot, landmarks as at, opposite, waterLevel } from '../site.ts';
import type { Context } from '../world.ts';
import { inland, landAt } from './ground.ts';
import { chimney, leafSkin, openingPath, planeLeaf, roofOver, slope } from './parts.ts';
import { gulls } from './gulls.ts';

type R = () => number;
const pick = <X,>(r: R, a: readonly X[]) => a[Math.floor(r() * a.length)];
const dark = 0x15181a,
  weathered = [0x6f6253, 0x7a6b58, 0x5d5247, 0x84745c, 0x64594c],
  washed = [0x8c5b45, 0xa58a5e, 0x8f8f7c, 0x9c8f78, 0x7b5a4b];

// A timber house of the old quarters: a closed ground floor, an upper floor on brackets, bay window, wide eaves
// detail: 2 near, 1 with dark panes, 0 only the shape
function house(name: string, seed: number, detail: 0 | 1 | 2) {
  const near = detail === 2;
  const panes: T.Matrix4[] = [];
  const b = new Build(name),
    r = random(seed),
    w = 5.6 + r() * 3.6,
    d = 7.5 + r() * 3,
    floors = r() < 0.35 ? 3 : 2,
    h = 2.85,
    jut = 0.35 + r() * 0.3,
    tint = new T.Color(pick(r, r() < 0.55 ? weathered : washed)).multiplyScalar(1.25 + .92 * Math.sin(seed * .32) ** 2).getHex(),
    stone = r() < 0.4,
    trim = new T.Color(tint).multiplyScalar(0.75).getHex();
  const top = h * floors;
  if (!detail) {
    // At half a kilometre and beyond keep the footprint, eaves and hip roof.
    b.box(w, top + 4, d + jut, finish.siding, { at: [0, (top - 4) / 2, jut / 2], tint });
  } else {
    b.box(w, 4.4, d, finish.rubble, { at: [0, -1.7, 0] });
    b.box(w, h - 0.5, d, stone ? finish.limewash : finish.siding, { at: [0, 0.5 + (h - 0.5) / 2, 0], tint: stone ? 0xb9b09a : tint });
    b.box(w, top - h, d + jut, finish.siding, { at: [0, (h + top) / 2, jut / 2], tint });
  }
  const bay = r() < 0.7 ? w * (0.4 + r() * 0.15) : 0,
    bx = (r() - 0.5) * (w - bay) * 0.6,
    face = d / 2 + jut;
  if (bay && detail) {
    b.box(bay, top - h - 0.1, 0.95, finish.siding, { at: [bx, (h + top) / 2, face + 0.47], tint });
    if (near) for (const s of [-1, 0, 1]) b.bar([bx + s * bay * 0.4, h - 0.75, d / 2 + 0.05], [bx + s * bay * 0.4, h, face + 0.85], 0.06, finish.timber, { tint: trim }, 4, 0.06);
  }
  const pane = (x: number, y: number, z: number, turn: number, ww = 0.82, hh = 1.45, grille = false) =>
    b.within({ at: [x, y, z], turn: [0, turn, 0] }, () => {
      if (y > h && Math.abs(turn) !== Math.PI / 2)
        panes.push(b.top.clone().multiply(matrix({ at: [0, 0, near ? .022 : .119], scale: [ww * .93, hh * .94, 1] })));
      if (!near) {
        // Keep enough separation for the depth buffer on long-lens views
        // across the water. A pale frame catches a little of the sky.
        b.add(new T.PlaneGeometry(ww + .13, hh + .18), finish.plain, { at: [0, 0, .046], tint: 0x927c64 });
        b.add(new T.PlaneGeometry(ww, hh), finish.plain, { at: [0, 0, .097], tint: dark });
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
    if (f) b.box(w + 0.1, 0.16, 0.1, finish.timber, { at: [0, h * f, face + 0.02], tint: trim });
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
    const clay = [0xe8c698, 0xc3b9ab, 0x929f90, 0xdfdfde, 0xa2aca9, 0xa9947e][seed % 6];
    slope(b, [[x, y, z1], [x, y, z0], q, p], finish.tiles, clay);
    slope(b, [[-x, y, z0], [-x, y, z1], p, q], finish.tiles, clay);
    slope(b, [[-x, y, z1], [x, y, z1], p], finish.tiles, clay);
    slope(b, [[x, y, z0], [-x, y, z0], q], finish.tiles, clay);
    if (detail) b.box(2 * x, 0.05, z1 - z0, finish.timber, { at: [0, y - 0.03, m], tint: 0x4d4338 });
  }
  const flue = new T.Vector3((seed % 2 ? 1 : -1) * w * .22, top + rise * .6 + 1.45, -d * .18);
  if (detail || seed % 2) {
    b.box(.6, 1.9, .6, detail ? finish.brick : finish.siding, { at: [flue.x, flue.y - .95, flue.z], tint: 0x9d8166 });
    if (near) b.box(.79, .19, .79, finish.brick, { at: [flue.x, flue.y - .17, flue.z] });
  }
  return Object.assign(b, { panes, flue });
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
const tree: Finish = { ...finish.mud, canopy: true, color: 0x566949, wet: .26, bump: 2.2, rough: 1.1, scale: .61 };
// At this distance individual leaves are well below a pixel. Uneven
// branches, autumn colour and gaps between crowns still read in silhouette.
function orchard(places: T.Matrix4[], tints: T.Color[]) {
  const b = new Build('Garden trees'), r = random(610);
  const crown = new T.IcosahedronGeometry(1, 0);
  crown.setAttribute('normal', crown.getAttribute('position').clone());
  const leaves: Finish = { ...finish.mud, canopy: true, wet: .31, rough: 1.25, bump: 1.86 };
  b.bar([0, -.35, 0], [.29, 6.1, 0], .31, finish.bark, { tint: 0x66533b }, 5, .127);
  for (let k = 0; k < 10; ++k) {
    const a = k * 2.4 + r() * .46;
    const d = 2.84 - k * .247, radius = 1.57 + .69 * r();
    const tip: V3 = [Math.cos(a) * d, 5.34 + k * .416 + .8 * r(), Math.sin(a) * d];
    if (k < 5) b.bar([.19, 3.18 + .35 * k, 0], tip, .161, finish.bark, { tint: 0x654738 }, 4, .037);
    b.add(crown, leaves, { at: tip, turn: [r() * 6, r() * 6, r() * 6], scale: [radius, radius * 1.17, radius * .92],
      tint: new T.Color(.36 + .039 * k, .45 + .041 * k, .19 + .025 * k) });
  }
  return b.instances(places, { cast: false, reflect: false, tints });
}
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
    const lean = y * y * .21;
    p.setXYZ(i, Math.cos(a) * q + lean, y, Math.sin(a) * q + lean * .3);
  }
  g.computeVertexNormals();
  b.add(g, tree, { scale: [1.35, 14, 1.35], at: [0, 0.9, 0] });
  if (seg > 6) {
    b.rod(.22, 1.75, finish.bark, { at: [0, -.4, 0] }, 6);
    // Break the contour into upright sprays. The lower boughs droop out
    // from the trunk while the crown closes around the leader.
    const spray = new T.IcosahedronGeometry(1, 0);
    spray.setAttribute('normal', spray.getAttribute('position').clone());
    for (let k = 0; k < 39; ++k) {
      const u = (k + .5) / 39, a = k * 2.4 + r() * .8;
      const w = Math.pow(Math.sin(Math.PI * Math.pow(u * .94 + .03, .62)), .69);
      const s = .24 + r() * .29, x = w * (1.09 + r() * .31);
      b.add(spray, tree, {
        at: [Math.sin(a) * x + u * u * .27, 1.83 + u * 12.52, Math.cos(a) * x],
        turn: [.06 + (.23 + r() * .29) * (1 - u), a, (r() - .5) * .19],
        scale: [s * w, .71 + r() * 1.32, s * w],
        tint: new T.Color(.46 + r() * .55, .64 + r() * .53, .58 + r() * .44),
      });
    }
  }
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

// A few lamps survive behind shutters. Place each in its actual sash so
// the hill, buildings and window frames in front occlude the light.
function lamplitWindows(places: T.Matrix4[], day: T.IUniform) {
  const m = new T.ShaderMaterial({
    uniforms: { day, time: shared.time },
    vertexShader: `
      uniform float day,time;
      varying vec3 vC;
      varying vec2 vUv;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        float variation=1.+.046*sin(time*6.3+p.x+p.z*2.);
        vC=instanceColor*(1.-day)*variation;
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 vC;
      varying vec2 vUv;
      void main(){
        vec2 d=abs(vUv-.5);
        float bars=smoothstep(.011,.044,d.x)*smoothstep(.007,.03,d.y);
        float gradient=1.16-vUv.y*.43+.16*cos(vUv.x*21.);
        gl_FragColor=vec4(vC*gradient*mix(.17,1.,bars),1.);
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const g = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, places.length), r = random(426);
  g.name = 'Windows on the hillside';
  places.forEach((p, i) => {
    g.setMatrixAt(i, p);
    g.setColorAt(i, new T.Color(r() < .28 ? 0xffc48d : 0xff9f58).multiplyScalar(.026 + r() ** 3 * .46));
  });
  g.computeBoundingSphere();
  g.layers.enable(1);
  return g;
}

export function city(c: Context) {
  const all = new T.Group(),
    r = random(1453),
    lights: [number, number, number, number, number][] = [],
    lit: T.Matrix4[] = [],
    windowsOn = random(645), shades = random(879),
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
  const bank = place(sheds(), at.karaagac, opposite.turn, opposite.level);
  for (let i = 0; i < 9; i++) {
    // Use the rotated bracket tips for the visible flame and its light.
    const tip = new T.Vector3((i - 4) * 24, 4.12, 14.85).applyMatrix4(bank.matrixWorld);
    const color = i % 4 === 1 ? 0xffdcae : 0xffb46a;
    const power = i === 3 || i === 7 ? .28 : 5 + r() * 3;
    lights.push([tip.x, tip.y, tip.z, power, color]);
    c.lamps.add([tip.x, tip.y, tip.z], power, { reach: 18, color, flicker: .063 });
  }
  const [sx, sz] = at.silahtaraga,
    sy = Math.max(1, landAt(sx, sz));
  place(powerStation(), at.silahtaraga, 0.6, sy);
  for (let i = 0; i < 16; ++i) lights.push([sx + (r() - 0.5) * 130, sy + 3 + r() * 13, sz + (r() - 0.5) * 90, 5, 0xfff0d2]);
  const plume = new Smoke(60, { life: 60, size: 9, grow: 42, rise: 2.1, dark: 0.1, thick: 0.4 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
  // These are behind the power house, in its rotated frame.
  const flue = (x: number): [number, number, number, number] =>
    [sx + x * Math.cos(.6) - 36 * Math.sin(.6), sy + 46, sz - x * Math.sin(.6) - 36 * Math.cos(.6), .8];
  all.add(plume.stream(flue(-16), flue(16)));

  // Quarters: rows of houses along narrow streets that follow the shore
  const kinds = Array.from({ length: 6 }, (_, i) => house(`House ${i}`, 11 + i * 17, 2)),
    plain = Array.from({ length: 6 }, (_, i) => house(`Far house ${i}`, 11 + i * 17, 1)),
    shape = Array.from({ length: 6 }, (_, i) => house(`House shape ${i}`, 11 + i * 17, 0)),
    sets = [kinds, plain, shape.slice(0, 4)],
    free = (x: number, z: number) => {
      if (x > -236 && x < 112 && z > -104 && z < 100) return false;
      if (inland(x, z) < 9) return false;
      const { along, depth } = atDepot(x, z);
      if (Math.abs(along) < 121 && Math.abs(depth) < 29) return false;
      // the cemetery on the hill above Eyüp stays open
      if (x > 640 && x < 1500 && z > -420 && z < 330 && Math.hypot((x - 1020) / 420, (z + 30) / 230) < 1) return false;
      return keep.every(([a, b, d]) => Math.hypot(x - a, z - b) > d);
    };
  const kitchen = random(353);
  const pots: [number, number, number, number][] = [];
  const canopy = random(607), gardens: T.Matrix4[] = [], autumn: T.Color[] = [];
  function garden(x: number, z: number) {
    const w = .68 + canopy() * .6;
    gardens.push(matrix({ at: [x, landAt(x, z), z], turn: [0, canopy() * Math.PI * 2, (canopy() - .5) * .16], scale: [w, .75 + .73 * canopy(), w] }));
    autumn.push(new T.Color(pick(canopy, [0x8c9359, 0xbeb176, 0x97783f, 0x778452, 0x526755, 0x949363])));
  }
  const quarter = (x0: number, x1: number, z0: number, z1: number, chance: number, step = 1) => {
    const lists = sets.map((k) => k.map(() => [] as T.Matrix4[])),
      tints = sets.map((k) => k.map(() => [] as T.Color[]));
    for (let z = z0, j = 0; z < z1; z += 13.5 * step, ++j) for (let x = x0; x < x1; ) {
      const wide = 8 + r() * 3.4;
      x += wide * step;
      const bend = Math.sin(x * 0.011 + z * 0.004) * 7 + Math.sin(x * 0.031 + j) * 2.4,
        px = x;
      if (r() > chance) {
        const edge = z + bend, d = Math.hypot(x, edge);
        if (d < 1220 && canopy() < (d < 500 ? .53 : .128) && free(x, edge)) garden(x, edge);
        continue;
      }
      const pz = z + bend + (r() - 0.5) * 1.6;
      if (!free(px, pz)) continue;
      const e = 5,
        y = Math.min(landAt(px - e, pz - e), landAt(px + e, pz + e), landAt(px - e, pz + e), landAt(px + e, pz - e)),
        s = landAt(px, pz + 20) < landAt(px, pz - 20) ? 0 : Math.PI,
        turn = (j % 2 ? 0 : Math.PI) * (r() < 0.85 ? 1 : 0) + (r() < 0.2 ? s : 0) + (r() - 0.5) * .23 + Math.cos(x * .011 + z * .024) * -.16,
        d = Math.hypot(Math.max(0, px - 150, -245 - px), Math.max(0, -92 - pz, pz - 60)),
        l = d < 42 ? 0 : d < 480 || Math.hypot(px - at.karaagac[0], pz - at.karaagac[1]) < 227 ? 1 : 2,
        k = Math.floor(r() * sets[l].length),
        q = .34 + r() * .78;
      const building = matrix({ at: [px, y + .4, pz], turn: [0, turn, 0],
        scale: [.93 + shades() * .13, .86 + r() * .28, .9 + shades() * .17] });
      lists[l][k].push(building);
      if ((px > -1050 && px < -315 && pz > -170 || px > -110 && px < 320 && pz > -170 && pz < 1)
          && (l < 2 || k % 2 === 0) && kitchen() < .019) {
        const q = sets[l][k].flue.clone().applyMatrix4(building);
        pots.push([q.x, q.y - .06, q.z, .63 + kitchen() * .28]);
      }
      const limestone = shades() < .25 ? 1.32 : 1;
      tints[l][k].push(new T.Color(q, q * (.85 + r() * .2) * limestone, q * (.71 + r() * .33) * limestone));
      if (l === 2) {
        if (r() < .027) lights.push([px + Math.sin(turn) * 6, y + 4.8 + r() * .5, pz + Math.cos(turn) * 6, .32, 0xff9d4a]);
      } else if (windowsOn() < .15) {
        const panes = sets[l][k].panes;
        const i = Math.floor(windowsOn() * panes.length);
        lit.push(building.clone().multiply(panes[i]));
        if (i > 0 && windowsOn() < .43 && panes[i].elements[13] === panes[i - 1].elements[13])
          lit.push(building.clone().multiply(panes[i - 1]));
      }
    }
    sets.forEach((set, l) => set.forEach((h, k) => {
      if (!lists[l][k].length) return;
      all.add(h.instances(lists[l][k], { cast: false, tints: tints[l][k], reflect: l === 2 }));
      if (l === 2) return;
      // The mirror is smaller and filtered by the moving surface. Keep
      // the roof line, silhouette and lights. Individual shutters disappear.
      const twin = (l ? shape[k] : plain[k]).instances(lists[l][k], { cast: false, tints: tints[l][k] });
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
  // Narrow streets down to the old shoreline and irregular clusters
  // above the edge of town. Leave open ground around the cemeteries.
  quarter(-1370, -488, 113, 290, .76);
  quarter(-1000, -560, 290, 396, .57, 1.2);
  quarter(-480, -330, 42, 213, .6);
  quarter(-1250, 52, -710, -338, .46, 1.18);
  quarter(140, 470, -610, -333, .28, 1.3);
  all.add(orchard(gardens, autumn));
  if (pots.length) {
    const smoke = new Smoke(pots.length * 15, { life: 19, size: .68, grow: 4.7, rise: 1.43, dark: .54, thick: .31 }, c.noise, c.air.uAmb, c.air.uKeyCol, c.lamps);
    all.add(smoke.stream(...pots));
  }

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
  all.add(pier(c, lights), warship(lights), gulls(c));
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
  all.add(far1, lamplitWindows(lit, (far1.material as T.ShaderMaterial).uniforms.uDay));
  const bufferSize = new T.Vector2();
  c.views.push((eye) => {
    // Deep in the hall nothing of the city can be seen
    if (!eye) {
      all.visible = true;
      return;
    }
    const e = eye.matrixWorld.elements;
    const under = e[14] < -0.6 && e[14] > -62.5 && Math.abs(e[12]) < 65 && e[13] < 6;
    // e[10] > 0: the camera looks away from the gate
    all.visible = !(under && e[10] > .35);
    const u = (far1.material as T.ShaderMaterial).uniforms;
    u.uDay.value = T.MathUtils.smoothstep((c.air.uAmb.value as T.Color).g, 0.09, 0.3);
    u.uPx.value = Math.max(1, c.gl.getDrawingBufferSize(bufferSize).y / 800);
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
  const leaf = new Build('Leaves');
  leaf.add(planeLeaf(), leafSkin);
  const l: T.Matrix4[] = [];
  for (const t of tips) {
    const theta = r() * Math.PI * 2;
    const twig: V3 = [t[0] + Math.sin(theta) * .68, t[1] + r() * .52 - .11, t[2] + Math.cos(theta) * .68];
    b.bar(t, twig, .009, finish.bark, {}, 3);
    for (let i = 0; i < 6; ++i) {
      const u = (i + .5) / 6;
      l.push(matrix({ at: [t[0] + (twig[0] - t[0]) * u + Math.cos(theta) * (i % 2 - .5) * .19,
        t[1] + (twig[1] - t[1]) * u, t[2] + (twig[2] - t[2]) * u - Math.sin(theta) * (i % 2 - .5) * .19],
        turn: [r() * 1.7 - .46, theta + (i % 2 - .5) * 2.5, r() - .5], scale: .58 + r() * .93 }));
    }
  }
  const all = new T.Group();
  all.add(b.finish(), leaf.instances(l, { reflect: false, cast: false, tints: l.map(() =>
    new T.Color().setHSL(.07 + r() * .19, .45 + r() * .1, .31 + r() * .26, T.SRGBColorSpace)) }));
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
  // The octagonal drum, stepped brick cornice and small lantern on the
  // cupola distinguish the Fener school from the domes along the ridge.
  b.lathe([[6.65, 0], [6.65, 8.6], [7.28, 9.4], [7.28, 9.86], [0, 9.86]], f, { at: [0, 30, 0] }, 8);
  for (let i = 0; i < 8; ++i) {
    const a = i * Math.PI / 4;
    b.within({ turn: [0, a + Math.PI / 8, 0] }, () => windows(b, 4.05, 32, 2, 1.64, 5, 6.16, 0));
    b.rod(.49, 1.37, f, { at: [Math.sin(a) * 6.61, 39.5, Math.cos(a) * 6.61] }, 4);
  }
  dome(b, 6.45, 39.8, [0, 0, 0], .84, 16);
  b.rod(1.31, 1.92, finish.lead, { at: [0, 45.4, 0] }, 8);
  dome(b, 1.42, 47.32, [0, 0, 0], .94, 10);
  b.rod(.131, 1.74, finish.iron, { at: [0, 48.51, 0] }, 5, .02);
  for (const x of [-33, -23, 23, 33]) for (const z of [-12, 12])
    b.lathe([[1.38, 0], [1.38, 4], [1.8, 4.84], [1.8, 5.41], [0, 5.41]], f, { at: [x, 22.25, z] }, 8);
  for (let i = -10; i <= 10; ++i) b.box(1.33, .92, 1.26, f, { at: [i * 3, 26.28, 12.22] });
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
  const b = new Build('Karaağaç depot'), r = random(3134);
  // A continuous foundation from behind the sheds to the coping stones.
  b.box(220, 4.2, 39, finish.ashlar, { at: [0, -2.175, .98] });
  b.box(220, .16, 38.8, finish.slabs, { at: [0, -.081, .91] });
  for (let k = -44; k < 44; k++)
    b.box(2.48, .47, .76, finish.stone, { at: [k * 2.5 + 1.25, -.187, 20.25], tint: 0xc3b9a2 });
  for (let i = 0; i < 5; ++i) {
    const x = (i - 2) * 42, high = i === 2 ? .72 : 0;
    const f = i % 2 ? finish.limewash : finish.washedBrick;
    b.box(37, 8.57 + high, 15, f, { at: [x, 2.2 + high / 2, 0], tint: i % 2 ? 0xb9ae9a : 0xdcd3c0 });
    for (const sign of [-1, 1]) windows(b, 13.26, 1.6, 3, 1.8, 3.2, 7.5, 0, [x + sign * 9.84, 0, 0]);
    for (const x1 of [-14.26,-9.84,-5.42,5.42,9.84,14.26]) {
      b.box(2.13, .14, .31, finish.stone, { at: [x + x1, 1.545, 7.623] });
      b.box(1.81, .08, .11, finish.timber, { at: [x + x1, 3.67, 7.56], tint: 0x645540 });
      b.box(.094, 3.13, .09, finish.timber, { at: [x + x1, 3.16, 7.57], tint: 0x56493a });
    }
    for (const x1 of [-18.25,-12.15,-3.12,3.12,12.15,18.25])
      b.box(.54, 6.32 + high, .215, f, { at: [x + x1, 3.15 + high / 2, 7.537] });
    b.box(4.42, 4.64, .18, finish.boards, { at: [x, 2.32, 7.54], tint: 0x5c5144 });
    b.box(.118, 4.62, .096, finish.timber, { at: [x, 2.31, 7.654], tint: 0x493d32 });
    for (const y of [.48, 2.2, 4.12]) b.box(4.37, .13, .087, finish.iron, { at: [x, y, 7.686] });
    b.box(5.41, .18, 1.62, finish.sheet, { at: [x, 4.82, 8.2], turn: [.21, 0, 0] });
    b.box(37.39, .31, .55, finish.stone, { at: [x, 6.27 + high, 7.542] });
    roofOver(b, x - 19.5, x + 19.5, -8.6, 8.6, 6.5 + high, 4.2, i % 2 ? finish.tiles : finish.sheet, { hip: .14, along: 'x' });
    // The short hip returns stop just beyond the end walls.
    if (!(i % 2)) {
      b.box(22, 1.47, 2.28, finish.siding, { at: [x, 10.77 + high, 0], tint: 0x635b51 });
      roofOver(b, x - 11.6, x + 11.6, -1.42, 1.42, 11.51 + high, .69, finish.sheet);
    }
    if (i === 0 || i === 3) chimney(b, x + 7, -4.92, 1.15, 13.87, false);
  }
  for (let i = 0; i < 22; i++) {
    const x = -103 + i * 9.52 + r() * 2, z = 10.68 + r() * 6.27;
    for (let j = 0; j < 5; j++) for (let k = 0; k < 1 + Math.floor(r() * 2.77); k++)
      b.box(1.39, .484, .689, finish.timber, { at: [x + (j % 2) * 1.46, .242 + .489 * k, z + Math.floor(j/2) * .724], turn: [0, (r()-.5) * .073, 0], tint: pick(r, weathered) });
  }
  for (let i = -4; i <= 4; ++i) {
    const x = i * 24;
    b.box(.19, 4.67, .19, finish.timber, { at: [x, 2.33, 14], tint: 0x63513d, uvTurn: true });
    b.bar([x, 4.46, 14], [x, 4.46, 14.88], .064, finish.timber, { tint: 0x6a5941 });
    b.bar([x, 3.63, 14], [x, 4.46, 14.68], .041, finish.timber, { tint: 0x6a5941 });
    b.rod(.196, .146, finish.iron, { at: [x, 4.274, 14.85] }, 8, .048);
    b.rod(.092, .28, finish.glass, { at: [x, 3.99, 14.85] }, 9);
    b.rod(.136, .097, finish.iron, { at: [x, 3.916, 14.85] });
    if (i < 4) b.add(sweep([[x, 4.56, 14], [x + 12, 3.83 + r() * .28, 14], [x + 24, 4.56, 14]], .018, 5, 14), finish.cord, { tint: 0x332b22 });
  }
  const sea = waterLevel - opposite.level;
  for (let x = -106; x < 110; x += 8 + r() * 6)
    b.rod(.18, 3 + r() * .58, finish.bark, { at: [x, -2.94, 20.83] }, 9);
  // Small lighters alongside the quay. Run the sheer and beam down
  // together towards the ends so that their bows have a real silhouette.
  for (const x of [-67, -14, 51]) {
    const length = x === -14 ? 14.2 : 10.7;
    b.within({ at: [x, sea, 23.31], turn: [0, r() * .14 - .07, 0] }, () => {
      const rows: V3[][] = [];
      for (let i = 0; i <= 18; ++i) {
        const a = i / 9 - 1, w = 1.58 * (1 - .91 * Math.abs(a) ** 2.7), h = .756 + a * a * .793, d = length * a * .5;
        rows.push([[d, h, -w], [d, h, w], [d, -.543, w * .72], [d, -.543, -w * .72]]);
      }
      b.add(skin(rows, true, true), finish.timber, { tint: 0x4a3628 });
      for (const s of [-1, 1]) b.add(sweep(rows.map(p => p[s > 0 ? 1 : 0]), .084, 6, 19), finish.timber, { tint: 0xa4895e });
      b.rod(.09, 4.8, finish.timber, { at: [-2.4, .87, 0], tint: 0x927c5d });
      b.bar([-2.4, 5.57, 0], [length * .436, 1.35, 0], .023, finish.cord, { tint: 0x423325 });
      b.box(2.55, .91, 1.51, finish.canvas, { at: [.65, 1.23, .032], tint: 0x665b43 });
    });
  }
  chimney(b, 105, -7, 3, 27, true);
  return b.finish({ cast: false });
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
