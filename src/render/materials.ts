// One shading model for everything: a surface put together from photo-scans, relief that shifts with the eye, the tint of
// the part, dirt, dust and rain in world space, and lamps that throw shadows.
import * as T from 'three';
import { quality } from './quality.ts';
import noise from '../shaders/noise.glsl?raw';
import wick from '../shaders/wick.glsl?raw';
import { layers, paving, surfaces } from './surfaces.ts';
import { lampSight, most, near, type Lamps } from './lamps.ts';
import { probeLight, type Probes } from './probes.ts';
import { north, northLight } from './northlight.ts';

export interface Finish {
  surface: string;
  color?: number;
  rough?: number;
  metal?: number;
  bump?: number;
  // Grime that rises from the ground, in metres
  grime?: number;
  // 0 keeps the part dry (indoors, under a roof)
  wet?: number;
  // Drawn by the shader of the ground: 0 cobbles, 1 mud, 4 paving
  ground?: number;
  // How far dirt has filled the joints of the ground
  filled?: number;
  // Dust lying on what faces up
  dust?: number;
  both?: boolean;
  glass?: boolean;
  lime?: boolean;
  canopy?: boolean;
  glow?: number;
  power?: number;
  // Each part starts elsewhere in the texture
  free?: boolean;
  scale?: number;
  streaks?: number;
  // A thin line, kept about a pixel wide in the distance
  thin?: number;
}
const F = (surface: string, o: Partial<Finish> = {}): Finish => ({ surface, dust: o.wet === 0 ? 0.8 : 0, ...o });
export const finish = {
  rubble: F('rubble', { grime: 1.2, streaks: 0.6 }),
  // Mortar and brick show through the old finish, especially at ground level.
  washedStone: F('rubble', { lime: true, grime: 0.82, streaks: 0.53, wet: 0.8 }),
  washedBrick: F('brick', { lime: true, grime: 0.8, streaks: 0.6, wet: 0.8 }),
  brick: F('brick', { grime: 0.8, streaks: 0.6 }),
  limewash: F('limewash', { grime: 0.9, streaks: 0.5 }),
  marble: F('marble', { streaks: 0.34, grime: 0.66, free: true }),
  stone: F('stone', { streaks: 0.5, grime: 0.6, free: true }),
  ashlar: F('ashlar', { grime: 0 }),
  slabs: F('earth', { ground: 4, filled: 0.34 }),
  cobble: F('earth', { ground: 0, filled: 0.42 }),
  earth: F('earth', { ground: 1 }),
  floor: F('earth', { ground: 4, wet: 0, filled: 0.5 }),
  boards: F('boards', { free: true }),
  boardsIn: F('boards', { wet: 0, free: true }),
  timber: F('timber', { free: true }),
  timberIn: F('timber', { wet: 0, free: true }),
  siding: F('siding', { grime: 0.8, streaks: 0.7 }),
  tiles: F('tiles'),
  clay: F('clay', { wet: .95, bump: .7, free: true }),
  sheet: F('sheet'),
  sheetIn: F('sheet', { wet: 0, both: true, rough: 1.2 }),
  iron: F('iron', { free: true }),
  ironIn: F('iron', { wet: 0, free: true }),
  column: F('paint', { wet: 0, color: 0x59645f, rough: 0.8, free: true }),
  steel: F('steel', { free: true }),
  steelIn: F('steel', { wet: 0, free: true }),
  truss: F('truss', { wet: 0, free: true, dust: 0.5 }),
  barIn: F('truss', { wet: 0, free: true, thin: 0.017 }),
  brass: F('brass', { free: true }),
  paint: F('paint', { free: true }),
  paintIn: F('paint', { wet: 0, free: true }),
  canvas: F('canvas', { free: true }),
  cloth: F('canvas', { both: true, free: true }),
  clothIn: F('canvas', { both: true, wet: 0, free: true }),
  rubber: F('rubber', { free: true }),
  leather: F('leather', { free: true }),
  leatherIn: F('leather', { wet: 0, free: true, dust: 0.5 }),
  sack: F('sack', { free: true, wet: 0.5 }),
  rope: F('rope', { free: true }),
  cord: F('plain', { free: true, thin: 0.011 }),
  bark: F('bark', { free: true }),
  lead: F('lead', { streaks: 0.5 }),
  plain: F('plain', { free: true }),
  glass: F('plain', { glass: true, dust: 0 }),
  coal: F('earth', { color: 0x2a2a2e, rough: 0.6 }),
  mud: F('earth', { free: true }),
  walnut: F('walnut', { free: true }),
  walnutIn: F('walnut', { wet: 0, free: true, dust: 0.45 }),
  gunSteel: F('steel', { wet: 0, free: true, dust: 0.4 }),
  lamp: F('plain', { glow: 0xffb469, power: 9 }),
  wick: F('plain', { glow: 0xffab47 }),
  globe: F('plain', { glass: true, dust: 0 }),
  ember: F('earth', { color: 0x3c3430, wet: 0, glow: 0xff5311 }),
  window: F('plain', { glow: 0xffa550, power: 0.9 }),
} satisfies Record<string, Finish>;

// Values every material reads
export const shared = {
  time: { value: 0 },
  wet: { value: 0.6 },
  rain: { value: 0 },
  wind: { value: new T.Vector2(0.4, 0.2) },
  camera: { value: new T.Matrix4() },
  // The yard as a mirror
  pool: { value: null as T.Texture | null },
  poolMat: { value: new T.Matrix4() },
  poolOn: { value: 0 },
  // Smooth noise for dirt and puddles, 16 cells wide
  blot: { value: null as T.Texture | null },
  // Mud, wheel tracks, leaves and grass of the yard, painted by hand
  splat: { value: null as T.Texture | null },
  ground: { value: null as T.Texture | null },
  groundN: { value: null as T.Texture | null },
  hallMin: { value: new T.Vector3(-65.2, -0.5, -62.8) },
  hallMax: { value: new T.Vector3(65.2, 8.5, -0.35) },
};
// a: colour and height; b: slope, roughness, and occlusion or metal
export type Maps = { a: T.Texture; b: T.Texture };
const baked = new Map<string, Maps>();
let gl: T.WebGLRenderer, lampLight: Record<string, T.IUniform>;

const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  vertexShader = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
quad.frustumCulled = false;

type Scan = Record<'c' | 'n' | 'a' | 'h', T.Texture>;
const scans = new Map<string, Scan>();
const resize = quality.mobile ? { resizeWidth: quality.surface, resizeHeight: quality.surface } : {};
const loader = new T.ImageBitmapLoader().setOptions({ ...resize, imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const upright = new T.ImageBitmapLoader().setOptions({ ...resize, premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
export async function picture(url: string, srgb: boolean, flip = true) {
  const t = new T.Texture(await (flip ? loader : upright).loadAsync(url));
  t.flipY = false;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
// Bake the ground and the scanned surfaces before building geometry. Only
// keep a source image until the last recipe that samples it has run.
export async function loadScans(said: (part: number) => void) {
  const recipes = [
    { names: [...new Set([...paving.scans, ...layers.map(l => l.scan).filter(Boolean)])], run: layGround },
    ...Object.entries(surfaces).filter(([, s]) => s.scans).map(([name, s]) => ({
      names: s.scans!, run: () => bake(name),
    })),
  ];
  const last = new Map<string, number>();
  recipes.forEach(({ names }, i) => names.forEach(name => last.set(name, i)));
  // Fetch in first-use order, a few sets at a time to avoid a network
  // round trip per recipe. Each set contains four separate images.
  const pending = [...last.keys()];
  let done = 0;
  for (const [i, { names, run }] of recipes.entries()) {
    if (names.some(n => !scans.has(n))) {
      const batch = pending.splice(0, Math.max(5, names.length));
      await Promise.all(batch.map(async n => {
        const [c, normal, a, h] = await Promise.all((['c', 'n', 'a', 'h'] as const).map(k =>
          picture(`${import.meta.env.BASE_URL}scans/${n}-${k}.jpg`, k === 'c')));
        scans.set(n, { c, n: normal, a, h });
        said(++done / last.size);
      }));
    }
    run();
    for (const n of names) if (last.get(n) === i) {
      for (const t of Object.values(scans.get(n)!)) {
        t.dispose();
        (t.image as ImageBitmap).close?.();
      }
      scans.delete(n);
    }
  }
}

export function openWorkshop(renderer: T.WebGLRenderer, lamps: Lamps, probes: Probes) {
  gl = renderer;
  lampLight = { ...lamps.light, ...probes.uniforms, ...north };
  const to = new T.WebGLRenderTarget(256, 256, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }),
    m = new T.ShaderMaterial({ vertexShader, fragmentShader: `varying vec2 vUv;${noise}\nvoid main(){gl_FragColor=vec4(vn(vUv*16.,vec2(16)));}`, depthTest: false, depthWrite: false });
  quad.material = m;
  gl.setRenderTarget(to);
  gl.render(quad, flat);
  gl.setRenderTarget(null);
  m.dispose();
  shared.blot.value = to.texture;
}

const pass = (m: T.Material, to: T.WebGLRenderTarget, layer = 0) => {
  quad.material = m;
  gl.setRenderTarget(to, layer);
  gl.render(quad, flat);
};
const readers = (n: number) =>
  Array.from({ length: n }, (_, k) => `uniform sampler2D c${k},n${k},a${k},h${k};
  vec3 C${k}(vec2 u){return texture(c${k},u).rgb;}vec3 A${k}(vec2 u){return texture(a${k},u).rgb;}float H${k}(vec2 u){return texture(h${k},u).r;}
  vec2 N${k}(vec2 u){vec3 q=texture(n${k},u).rgb*2.-1.;return q.xy/max(q.z,.25);}`).join('\n');
// Runs a recipe and writes its two maps, into textures of their own or into layer "to" of the ground
function cook(recipe: { size: number; px: number; scans?: string[]; metal?: boolean; deep?: number; body: string }, to: [T.WebGLRenderTarget, T.WebGLRenderTarget], layer = 0) {
  const { px, size, metal, deep = 0, body } = recipe,
    raw = new T.WebGLRenderTarget(px, px, { count: 3, type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }),
    uniforms: Record<string, T.IUniform> = {};
  (recipe.scans ?? []).forEach((n, k) => {
    const s = scans.get(n)!;
    for (const q of ['c', 'n', 'a', 'h'] as const) uniforms[`${q}${k}`] = { value: s[q] };
  });
  const paint = new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms,
      vertexShader: vertexShader.replace('varying', 'out'),
      fragmentShader: `precision highp float;in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
      ${noise}
      ${readers(recipe.scans?.length ?? 0)}
      void main(){vec2 uv=vUv,nxy=vec2(0.);vec3 col=vec3(.5);float h=0.,hb=0.,rough=.9,metal=0.,ao=1.;${body}
      o0=vec4(max(col,0.),${deep ? `clamp(h/${deep.toFixed(4)},0.,1.)` : '1.'});o1=vec4(clamp(ao,0.,1.),clamp(rough,.05,1.),clamp(metal,0.,1.),hb);o2=vec4(nxy,0.,1.);}`,
      depthTest: false,
      depthWrite: false,
    }),
    copy = (fragment: string) =>
      new T.ShaderMaterial({
        uniforms: { a: { value: raw.textures[0] }, b: { value: raw.textures[1] }, c: { value: raw.textures[2] }, px: { value: 1 / px }, size: { value: size } },
        vertexShader,
        fragmentShader: `varying vec2 vUv;uniform sampler2D a,b,c;uniform float px,size;void main(){${fragment}}`,
        depthTest: false,
        depthWrite: false,
      }),
    before = gl.getRenderTarget(),
    m0 = copy('gl_FragColor=texture2D(a,vUv);'),
    m1 = copy(`float l=texture2D(b,vUv-vec2(px,0)).a,r=texture2D(b,vUv+vec2(px,0)).a,d=texture2D(b,vUv-vec2(0,px)).a,u=texture2D(b,vUv+vec2(0,px)).a;
      float k=1./(2.*px*size);vec4 q=texture2D(b,vUv);vec3 n=normalize(vec3(texture2D(c,vUv).xy+vec2(l-r,d-u)*k,1.));gl_FragColor=vec4(n.xy*.5+.5,q.g,${metal ? 'q.b' : 'q.r'});`);
  pass(paint, raw);
  pass(m0, to[0], layer);
  pass(m1, to[1], layer);
  for (const m of [paint, m0, m1]) m.dispose();
  raw.dispose();
  gl.setRenderTarget(before);
}
const shelf = (px: number, srgb: boolean) =>
  new T.WebGLRenderTarget(px, px, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8, colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace });
function bake(name: string): Maps {
  const have = baked.get(name);
  if (have) return have;
  const s = surfaces[name],
    px = Math.min(s.px ?? 1024, quality.surface),
    to: [T.WebGLRenderTarget, T.WebGLRenderTarget] = [shelf(px, true), shelf(px, false)];
  cook({ ...s, px }, to);
  to[0].texture.repeat.setScalar(1 / s.size);
  const maps = { a: to[0].texture, b: to[1].texture };
  baked.set(name, maps);
  return maps;
}
// The layers of the ground, in one array
function layGround() {
  const px = Math.min(2048, quality.surface),
    make = (srgb: boolean) => {
      const t = new T.WebGLArrayRenderTarget(px, px, layers.length, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8 });
      t.texture.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
      return t;
    },
    to: [T.WebGLArrayRenderTarget, T.WebGLArrayRenderTarget] = [make(true), make(false)];
  layers.forEach((l, i) => cook(l.scan ? { size: l.size, px, deep: 1, scans: [l.scan], body: 'vec3 m=A0(uv);col=C0(uv);nxy=N0(uv);ao=m.r;rough=m.g;h=H0(uv);' } : { size: l.size, px, deep: l.deep, ...paving }, to, i));
  shared.ground.value = to[0].texture;
  shared.groundN.value = to[1].texture;
}
// A scanned object brings its own pictures
export function scanned(c: T.Texture, n: T.Texture, a: T.Texture, o: Partial<Finish> & { cut?: number; leaf?: boolean; metal?: number; vertex?: string; colour?: string; pars?: string; key?: string; tint?: number } = {}) {
  const px = Math.min(c.image.width, quality.surface),
    to: [T.WebGLRenderTarget, T.WebGLRenderTarget] = [shelf(px, true), shelf(px, false)];
  const name = `scan ${c.uuid}`;
  scans.set(name, { c, n, a, h: a });
  // in these files the pictures stand on their heads, so the slope across is turned as well; a cut-out keeps its shape in "h"
  cook({ size: 1, px, scans: [name], metal: !!o.metal, deep: o.cut ? 1 : 0, body: `vec3 m=A0(uv);col=C0(uv);nxy=N0(uv)*vec2(1.,-1.);ao=m.r;rough=m.g;metal=m.b;${o.cut ? 'h=texture(c0,uv).a;' : ''}` }, to);
  scans.delete(name);
  const m = new T.MeshStandardMaterial({ color: o.tint ?? 0xffffff, map: to[0].texture, roughness: o.rough ?? 1, metalness: 1, side: o.both ? T.DoubleSide : T.FrontSide });
  return patch(m, { ...o, metalMap: !!o.metal, maps: { a: to[0].texture, b: to[1].texture }, size: 1 });
}

const groundCode = (f: Partial<Finish>) => `
uniform highp sampler2DArray tGA,tGB;uniform sampler2D uSplat;
const float GS[5]=float[5](${layers.map((l) => l.size.toFixed(2))});
vec4 gA(vec2 p,float k,vec2 dx,vec2 dy){float s=1./GS[int(k)];return textureGrad(tGA,vec3(p*s,k),dx*s,dy*s);}
vec4 gB(vec2 p,float k,vec2 dx,vec2 dy){float s=1./GS[int(k)];return textureGrad(tGB,vec3(p*s,k),dx*s,dy*s);}
float n2(vec2 p){return texture2D(uBlot,p*.0625).r;}
vec2 slopeOf(vec4 b){vec2 n=b.xy*2.-1.;return n/sqrt(max(1.-dot(n,n),.08));}
struct Soil{vec3 c;vec2 s;float r,ao,h;};
Soil ground(vec3 P,vec3 V,float dist){
  vec2 p=P.xz,dx=dFdx(p),dy=dFdy(p);float base=${(f.ground ?? 1).toFixed(1)};
  vec4 sp=texture2D(uSplat,(p-vec2(-216.,-1.))/vec2(304.,36.));
  float in1=step(-216.,p.x)*step(p.x,88.)*step(-1.,p.y)*step(p.y,35.);sp=mix(vec4(${f.wet === 0 ? '0.,0.,0.,0.' : '.5,0.,.3,.5'}),sp,in1);
  float a=n2(p*.31),b=n2(p*1.13+7.),c=n2(p*4.7+3.),d=n2(p*.083+11.);float rough1=a*.5+b*.32+c*.18;
  // The scan is laid in fields of about four metres, each from another place, so it doesn't repeat; dirt hides the joins
  vec2 g=p/4.3+vec2(a-.5,b-.5)*.55,ci=floor(g),cf=fract(g);float seam=min(min(cf.x,1.-cf.x),min(cf.y,1.-cf.y))*4.3;
  vec2 off=${f.ground === 4 ? 'vec2(0.)' : 'vec2(h3(vec3(ci,1.)),h3(vec3(ci,2.)))*7.'};
  float dirt=${(f.filled ?? 0).toFixed(2)}+(rough1-.5)*1.1+sp.r*.55${f.ground === 4 ? '' : '+smoothstep(.45,.05,seam)*.4'};
  float D=${(layers[f.ground ?? 1].deep).toFixed(3)};
  float near1=smoothstep(15.,9.,dist);vec2 q=p+off;float h;
  if(near1>0.){
    float vy=max(V.y,.16);vec2 run=-V.xz/vy*D*near1;float n=mix(26.,9.,vy),st=1./n,t=0.,prev=1.,hh=1.;
    for(int i=0;i<27;i++){hh=max(gA(q+run*t,base,dx,dy).a,dirt);if(1.-t<=hh)break;prev=hh;t+=st;}
    float e0=1.-(t-st)-prev,e1=hh-(1.-t);t-=st*clamp(e1/max(e0+e1,1e-4),0.,1.);t=max(t,0.);
    q+=run*t;
  }
  vec4 A=gA(q,base,dx,dy),B=gB(q,base,dx,dy);
  vec2 mq=p+vec2(h3(vec3(ci,3.)),h3(vec3(ci,4.)))*5.;vec4 mA=gA(mq,1.,dx,dy),mB=gB(mq,1.,dx,dy);
  Soil o;o.c=A.rgb;o.s=slopeOf(B);o.r=B.b;o.ao=B.a;o.h=A.a;
  ${f.ground === 1 ? '' : `{float k=smoothstep(.07,-.07,A.a-dirt+(mA.a-.5)*.16);
    o.c=mix(o.c,mA.rgb${f.wet === 0 ? '*vec3(1.5,1.5,1.55)+.02' : ''},k);o.s=mix(o.s,slopeOf(mB),k);o.r=mix(o.r,mB.b,k);o.ao=mix(o.ao,mB.a,k);o.h=mix(A.a,max(dirt,A.a)*.9+mA.a*.1,k);
    // a skin of dried mud over the stones as well
    o.c=mix(o.c,mA.rgb*.9+o.c*.25,smoothstep(.42,.75,rough1+.25*sp.r)*.55*(1.-k));}`}
  // wheels have cut into the soft ground; the scan of the tracks runs along z
  float tr=sp.g*smoothstep(.25,.5,b*.6+a*.5);
  if(tr>.01){vec2 tq=${f.ground === 1 ? 'vec2(p.y,-p.x)' : 'p'};vec4 tA=gA(tq,2.,${f.ground === 1 ? 'vec2(dx.y,-dx.x),vec2(dy.y,-dy.x)' : 'dx,dy'}),tB=gB(tq,2.,${f.ground === 1 ? 'vec2(dx.y,-dx.x),vec2(dy.y,-dy.x)' : 'dx,dy'});vec2 ts=slopeOf(tB);
    float k=smoothstep(.35,.65,tr+(tA.a-o.h)*.5);vec3 tc=tA.rgb;tc=mix(vec3(dot(tc,vec3(.33))),tc,.45)*vec3(1.0,.93,.82);
    o.c=mix(o.c,tc,k);o.s=mix(o.s,${f.ground === 1 ? 'vec2(-ts.y,ts.x)' : 'ts'},k);o.r=mix(o.r,tB.b,k);o.ao=mix(o.ao,tB.a,k);o.h=mix(o.h,tA.a*.8,k);}
  // leaves and litter blown into the corners
  float lf=smoothstep(.52,.66,sp.b*.55+c*.35+b*.25-.12);
  if(lf>.01){vec4 lA=gA(mq*1.07,3.,dx,dy),lB=gB(mq*1.07,3.,dx,dy);float k=lf*smoothstep(.32,.5,lA.a+lf*.25);o.c=mix(o.c,lA.rgb*vec3(.8,.72,.62),k);o.s=mix(o.s,slopeOf(lB),k);o.r=mix(o.r,lB.b,k);o.ao=mix(o.ao,lB.a,k);o.h=mix(o.h,max(o.h,.6+.4*lA.a),k);}
  // roots, moss and trodden stalks where grass grows
  float gr=sp.a*smoothstep(.25,.6,b*.5+c*.5+sp.a*.2);o.c=mix(o.c,o.c*vec3(.62,.66,.36)+vec3(.012,.013,.004),gr*.75);
  o.c*=mix(.62,1.22,d*.5+a*.3+c*.2);
  return o;
}`;

// The same coat crosses the joints between meshes. Windblown rain erodes it
// in large islands, with fine chips where moisture lifts it from the masonry.
const limeCoat = `
  vec2 limeUv=U/(uSort.w*5.55);
  vec4 plaster=texture2D(tLime,limeUv),normalLime=texture2D(tLimeN,limeUv);
  vec2 wall=vec2(vWP.x+vWP.z,vWP.y);
  vec3 chips=texture2D(uBlot,wall*.21).rgb;
  float scuff=texture2D(uBlot,wall*vec2(.045,.037)+.63).r*.37+chips.r*.29+
    texture2D(uBlot,wall*.82).g*.18+chips.b*.16;
  float low=exp(-max(0.,vWP.y)*1.15);
  float scar=scuff-.17*low+(plaster.a-.64)*.23+(nra.a-.93)*.13;
  float coat=smoothstep(.27,.34,scar);
  vec3 chalk=vec3(.71,.66,.55)*clamp(dot(plaster.rgb,vec3(.43,.88,.19))+.35,.61,1.08);
  // A thin surviving veil of whitewash over the exposed courses
  tex.rgb=mix(mix(tex.rgb,chalk,.23),chalk,coat*.86);
  nra=mix(nra,normalLime,coat*.84);
  nra.xy=mix(nra.xy,vec2(.5),.44*coat);
  nra.a*=.86+.14*smoothstep(.27,.31,scar);
  // Rain streaks begin at the projecting stonework.
  float ledge=abs(vWP.x)<10.1 && vWP.z>0.?6.:4.75;
  float flow=n3(vWP*vec3(11.,.23,11.))*.45+n3(vWP*vec3(3.1,.14,3.1))*.55;
  float drop=ledge-vWP.y;
  float drip=exp(-max(drop,0.)*(2.5-flow*2.))*step(0.,drop);
  tex.rgb*=1.-drip*(.11+.30*smoothstep(.36,.78,flow));`;

const oldGlass = `
  // Old rolled sheets diffuse the reflection in bands. Each pane bends
  // the sky a little differently. Vertical condensation smears the surface.
  float stain=n3(vWP*vec3(5.,.65,5.))*.6+n3(vWP*14.)*.4;
  float bead=n3(vWP*vec3(56.,8.,56.)+stain);
  float streak=smoothstep(.62,.85,bead)*uWet;
  vec2 waviness=vec2(n3(vWP*3.1),n3(vWP*2.7+5.))-.5;
  if(abs(vWN.y)>.2 && vWP.z<-.6 && vWP.y>4.9 && abs(vWP.x)<65.5){
    vec3 pane=floor(vec3((vWP.x+65.5)/5.24,(vWP.y-5.12)/.815,(vWP.z+62.25)/.65));
    stain+=.38*(h3(pane)-.5);
    waviness+=vec2(h3(pane+12.),h3(pane-8.))-.5;
  }
  Nf=normalize(Ng+vec3(waviness.x,waviness.y,waviness.x)*(.07+.07*streak));
  float grime=smoothstep(.31,.77,stain);
  nra.b=.56+.98*grime+.55*streak;
  diffuseColor.rgb*=mix(vec3(.4,.63,.63),vec3(2.4,2.,1.4),grime);
  diffuseColor.a=clamp(.24+.44*grime+.15*streak+.48*pow(1.-abs(dot(Ng,toEye)),3.),.2,.92);`;
type Patch = Partial<Finish> & { vertex?: string; pars?: string; colour?: string; key?: string; maps?: Maps; size?: number; metalMap?: boolean; deep?: number; cut?: number; leaf?: boolean };
export function patch(m: T.MeshStandardMaterial, f: Patch = {}) {
  const wild = f.ground !== undefined,
    own = !!f.maps && !wild,
    lime = f.lime ? bake('limewash') : undefined;
  const lit = m as T.MeshStandardMaterial & { defines: Record<string, unknown> };
  lit.defines = { ...lit.defines, LAMPS: near };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lampLight, {
      uBlot: shared.blot,
      uTime: shared.time,
      uWet: shared.wet,
      uRain: shared.rain,
      uWind: shared.wind,
      uCam: shared.camera,
      uHallMin: shared.hallMin,
      uHallMax: shared.hallMax,
      ...(wild ? { tPool: shared.pool, uPoolMat: shared.poolMat, uPoolOn: shared.poolOn, tGA: shared.ground, tGB: shared.groundN, uSplat: shared.splat } : {}),
      ...(own ? { tB: { value: f.maps!.b } } : {}),
      ...(lime ? { tLime: { value: lime.a }, tLimeN: { value: lime.b } } : {}),
      uKeep: { value: new T.Vector4(f.wet ?? 1, f.grime ?? 0, f.streaks ?? 0, f.bump ?? 1) },
      uSort: { value: new T.Vector4(f.metalMap ? 1 : 0, f.dust ?? 0, f.deep ?? 0, 1 / (f.size ?? 1)) },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform float uTime;uniform vec2 uWind;${f.pars ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${f.vertex ?? ''}`)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        { vec4 wp=vec4(transformed,1.); vec3 wn=objectNormal;
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
        #endif
        vWP=(modelMatrix*wp).xyz; vWN=normalize(mat3(modelMatrix)*wn); }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWP;varying vec3 vWN;uniform sampler2D uBlot;uniform float uTime,uWet,uRain;uniform vec2 uWind;uniform vec3 uHallMin,uHallMax;uniform vec4 uKeep,uSort;
        uniform vec4 uL[LAMPS],uLC[LAMPS];uniform float uLantern[LAMPS];
        float wetness=0.,pool=0.,dusty=0.;
        float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        float n3(vec3 p){return texture2D(uBlot,p.xz*.0625+p.y*vec2(.047,.033)).r;}
        ${lampSight}
        ${probeLight}
        ${northLight}
        ${own ? 'uniform sampler2D tB;' : ''}
        ${lime ? 'uniform sampler2D tLime,tLimeN;' : ''}
        ${wild ? `uniform sampler2D tPool;uniform mat4 uPoolMat;uniform float uPoolOn;${groundCode(f)}` : ''}
        ${f.pars ?? ''}`,
      )
      .replace(
        '#include <map_fragment>',
        `vec3 Ng=normalize(vWN)*(gl_FrontFacing?1.:-1.),toEye=cameraPosition-vWP;float eyeDist=length(toEye);toEye/=eyeDist;
        vec3 Nf=Ng;vec4 nra=vec4(.5,.5,1.,1.);
        ${
          wild
            ? `Soil soil=ground(vWP,toEye,eyeDist);diffuseColor.rgb*=soil.c;nra.b=soil.r;nra.a=soil.ao;Nf=normalize(Ng+vec3(soil.s.x,0.,soil.s.y)*uKeep.w*smoothstep(.3,.6,Ng.y));`
            : own
              ? `vec2 U=vMapUv,Ux=dFdx(U),Uy=dFdy(U);vec3 Px=dFdx(vWP),Py=dFdy(vWP),X1=cross(Py,Ng),X2=cross(Ng,Px);
          vec3 Tw=X1*Ux.x+X2*Uy.x,Bw=X1*Ux.y+X2*Uy.y;float inv=inversesqrt(max(max(dot(Tw,Tw),dot(Bw,Bw)),1e-24));Tw*=inv;Bw*=inv;
          float near1=uSort.z>0.?smoothstep(14.,8.,eyeDist):0.;
          if(near1>0.){vec2 run=-vec2(dot(toEye,Tw),dot(toEye,Bw))/max(dot(toEye,Ng),.2)*uSort.z*uSort.w*near1;
            float n=mix(20.,8.,clamp(dot(toEye,Ng),0.,1.)),st=1./n,t=0.,prev=1.,hh=1.;
            for(int i=0;i<21;i++){hh=textureGrad(map,U+run*t,Ux,Uy).a;if(1.-t<=hh)break;prev=hh;t+=st;}
            float e0=1.-(t-st)-prev,e1=hh-(1.-t);t=max(t-st*clamp(e1/max(e0+e1,1e-4),0.,1.),0.);U+=run*t;}
          vec4 tex=textureGrad(map,U,Ux,Uy);nra=textureGrad(tB,U,Ux,Uy);
          ${lime ? limeCoat : ''}
          ${f.cut ? `if(tex.a<mix(.42,.16,smoothstep(1.5,14.,eyeDist)))discard;` : ''}
          diffuseColor.rgb*=tex.rgb;vec2 sl=nra.xy*2.-1.;Nf=normalize((Tw*sl.x+Bw*sl.y)*uKeep.w+Ng*sqrt(max(1.-dot(sl,sl),.05)));`
              : `
          #ifdef USE_MAP
            vec4 tex=texture2D(map,vMapUv);diffuseColor*=tex;
          #endif`
        }
        ${f.leaf ? 'Nf=normalize(mix(Nf,vec3(0.,1.,0.),.55));' : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { float macro=n3(vWP*.23)*.55+n3(vWP*1.1+7.)*.3+n3(vWP*4.7)*.15;
          diffuseColor.rgb*=mix(.70,1.24,macro);
          float side=1.-abs(vWN.y);
          if(uKeep.y>0.){float g=exp(-max(vWP.y,0.)/uKeep.y)*(.5+.8*n3(vWP*vec3(1.7,.9,1.7)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.36,.35,.25),clamp(g,0.,1.)*side);
            // splashed mud and green damp at the foot
            float sp=smoothstep(.55,.05,vWP.y+.5*n3(vWP*6.)-.25)*side*smoothstep(-.4,.1,vWP.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.066,.044),sp*.65);
            float gr=smoothstep(1.1,.0,vWP.y+1.3*n3(vWP*.8+5.)-.35)*side*step(vWP.z,99.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.068,.028),gr*.45*uKeep.x);}
          if(uKeep.z>0.){float st=n3(vec3(vWP.x*2.6,vWP.y*.16,vWP.z*2.6))*n3(vec3(vWP.x*7.,vWP.y*.3,vWP.z*7.)+4.);diffuseColor.rgb*=1.-uKeep.z*.8*side*smoothstep(.20,.52,st);}
          if(uSort.y>0.){dusty=uSort.y*smoothstep(.30,.92,Nf.y)*(.35+.75*n3(vWP*2.3+2.)*n3(vWP*9.)*1.9);dusty=clamp(dusty,0.,.92);
            diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.8,uSort.y),vec3(.215,.180,.135)*(.7+.6*n3(vWP*31.)),dusty);}
          wetness=uWet*uKeep.x*mix(.55,1.,smoothstep(-.2,.6,vWN.y));
          ${
            wild
              ? `vec2 w2=vWP.xz+(vec2(n3(vWP*.9),n3(vWP*.9+31.))-.5)*2.6;float lo=n3(vec3(w2.x*.34,1.,w2.y*.34))*.62+n3(vec3(vWP.x*1.3,5.,vWP.z*1.3))*.28+n3(vec3(vWP.x*4.9,9.,vWP.z*4.9))*.10;
          float level=(lo-(.655-.20*uWet))*5.;
          pool=smoothstep(-.035,.035,level-soil.h)*smoothstep(.12,.5,uWet)*uKeep.x*smoothstep(.8,.95,Ng.y);
          float damp=smoothstep(-.9,.1,level-soil.h)*uKeep.x;wetness=clamp(wetness*(.55+.6*damp),0.,1.);
          // from far off or high up a puddle is a glint, not a white patch
          pool*=mix(smoothstep(110.,35.,eyeDist),1.,max(uPoolOn*smoothstep(260.,120.,eyeDist),0.));`
              : ''
          }
          ${f.colour ?? ''}
          diffuseColor.rgb*=mix(1.,.50,wetness*(1.-metalness*uSort.x));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.46,.40),pool);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor=clamp(roughness*nra.b,.04,1.);
        roughnessFactor=clamp(mix(roughnessFactor,roughnessFactor*.42+.06,wetness*.8),.04,1.);
        roughnessFactor=mix(mix(roughnessFactor,.96,dusty),.035,pool);`,
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*uSort.x*nra.a*(1.-dusty);float hollow=mix(nra.a,1.,uSort.x);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${
          wild
            ? `{ vec2 rp=vWP.xz*3.2;vec2 ri=floor(rp);vec2 rn=vec2(0.);
          if(uRain>.01&&pool>.01)for(int k=0;k<2;k++){vec2 c=ri+float(k)*.5;float r0=h3(vec3(c,float(k))),t=fract(uTime*1.3+r0*7.);vec2 d=fract(rp+float(k)*.5)-.5-(vec2(h3(vec3(c,3.)),h3(vec3(c,4.)))-.5)*.5;float l=length(d);rn+=d/max(l,.001)*sin((l-t*.55)*48.)*smoothstep(.09,.0,abs(l-t*.55))*(1.-t)*uRain;}
          if(pool>0.){
            vec2 film=texture2D(uBlot,vWP.xz*1.33-uTime*uWind*.012).rg-.5;
            vec2 drift=texture2D(uBlot,vWP.xz*vec2(.24,.62)-uTime*uWind*.025).rg-.5;
            rn+=(film*.12+drift*.093)*min(1.,.34+length(uWind))*smoothstep(68.,8.,eyeDist);
            Nf=normalize(mix(Nf,normalize(vec3(rn.x*.35,1.,rn.y*.35)),pool*.96));
          } }`
            : ''
        }
        normal=normalize((viewMatrix*vec4(Nf,0.)).xyz);`,
      )
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>
        float launchSun=launchShadow(vWP+Ng*.007);
        reflectedLight.directDiffuse*=launchSun;
        reflectedLight.directSpecular*=launchSun;
        { IncidentLight lamp;lamp.visible=true;float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy+uLampFrame*5.588,vec2(.06711056,.00583715))));
          for(int i=0;i<LAMPS;i++){vec4 L=uL[i],K=uLC[i];if(K.w<=0.)break;
            vec3 l=L.xyz-vWP;float d2=dot(l,l),r2=K.w*K.w;if(d2>r2)continue;
            float fa=1.-d2*d2/(r2*r2);vec3 c=K.rgb*(fa*fa/(d2+.02));if(max(c.r,c.b)<.0004)continue;
            vec3 ld=l*inversesqrt(d2);float nl=dot(Nf,ld);if(nl<=${f.leaf ? '-.6' : '0.'})continue;
            // The metal reservoir shields the surface immediately below
            // the flame. Close to the glass the source has appreciable area.
            if(d2<1.6&&uLantern[i]>.5){
              float shade=smoothstep(.57,.84,abs(ld.y));
              float nearLamp=1.-smoothstep(.027,1.6,d2);
              c*=mix(1.,.51-.508*shade,nearLamp);
            }
            // small hollows lie in the shade of their own rims
            c*=clamp(nl*2.2+hollow*2.-1.,0.,1.);
            if(L.w>=0.)c*=lampSeen(vWP+Ng*(.010+.0045*sqrt(d2))-L.xyz,L.w,turn);
            lamp.color=c;lamp.direction=(viewMatrix*vec4(ld,0.)).xyz;
            RE_Direct(lamp,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          ${f.leaf ? 'reflectedLight.directDiffuse+=c*max(-nl+.15,0.)*BRDF_Lambert(material.diffuseColor)*vec3(.55,.7,.2);' : ''}}
          if(uNorthCol.b>0. && all(greaterThan(vWP,uHallMin)) && all(lessThan(vWP,uHallMax)) && dot(Nf,uNorthDir)>0.){
            float radius=.032+.022*max(0.,5.8-vWP.y);
            vec3 p=vWP+Ng*.026;
            float sky=0.;
            for(int i=0;i<4;i++){
              float w=(float(i)+.5)*.25;
              sky+=fromRoof(p,turn*6.283+float(i)*2.39996,radius*sqrt(w));
            }
            vec3 roof=p+uNorthDir*((5.8-p.y)/uNorthDir.y);
            float pane=n3(roof*.65)*.82+n3(roof*3.1)*.18;
            lamp.color=uNorthCol*(.25*sky)*(.27+.91*smoothstep(.22,.74,pane));
            lamp.direction=mat3(viewMatrix)*uNorthDir;
            RE_Direct(lamp,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          }
        }`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        { vec3 Rw=reflect(-toEye,Nf);vec4 bo,br;bounced(vWP+Ng*.15,Nf,Rw,bo,br);
          float inside=float(all(greaterThan(vWP,uHallMin))&&all(lessThan(vWP,uHallMax)));
          float see=mix(mix(1.,.16,inside),clamp((bo.a+.012)/(.5+.5*Nf.y+.05),0.,1.),uProbe),seeR=mix(mix(1.,.1,inside),clamp((br.a+.01)/(.5+.5*Rw.y+.06),0.,1.),uProbe);
          // points measured inside the masonry of the front see no sky; out of doors a wall always sees some
          see=mix(see,1.,(1.-inside)*.42);seeR=mix(seeR,1.,(1.-inside)*.25);
          irradiance+=bo.rgb*PI;
          #ifdef USE_ENVMAP
            iblIrradiance*=see;
          #endif
          radiance=radiance*seeR+br.rgb*.8; }
        ${
          wild
            ? `if(uPoolOn>.5){ vec4 q=uPoolMat*vec4(vWP.x,0.,vWP.z,1.);vec2 u=q.xy/q.w;
          vec3 nw=Nf;float ro=material.roughness;
          u+=nw.xz*vec2(.10,.16)*(1.-abs(nw.y)*.3);
          // past the rim of the mirror its last column goes on; the sky would be a white patch there
          float edge=smoothstep(-.35,-.1,u.x)*smoothstep(1.35,1.1,u.x)*smoothstep(-.35,-.1,u.y)*smoothstep(1.35,1.1,u.y);
          vec3 s=vec3(0.);float w=0.;float lod=ro*6.5;
          for(int i=-2;i<=2;i++){float k=exp(-float(i*i)*.35);s+=min(textureLod(tPool,clamp(u+vec2(0.,float(i)*ro*.055),.002,.998),lod).rgb,vec3(24.))*k;w+=k;}
          radiance=mix(radiance,s/w,edge); }`
            : ''
        }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `float ambientOcclusion=mix(hollow,1.,pool);reflectedLight.indirectDiffuse*=ambientOcclusion;reflectedLight.indirectSpecular*=mix(ambientOcclusion,1.,.3);`,
      );
  };
  m.customProgramCacheKey = () => [wild ? `g${f.ground},${f.filled},${f.wet}` : own ? 'o' : '', f.key ?? '', f.leaf ? 'l' : '', f.cut ? 'c' : '', lime ? 'lime' : ''].join();
  patched.add(m);
  return m;
}
// All materials of this model, so the number of lamps can be raised while light is measured
const patched = new Set<T.MeshStandardMaterial>();
export function countLamps(all: boolean) {
  for (const m of patched) (((m as T.MeshStandardMaterial & { defines: Record<string, unknown> }).defines.LAMPS = all ? most : near), (m.needsUpdate = true));
}
const made = new Map<Finish, T.Material>();
export function material(f: Finish): T.Material {
  let m = made.get(f);
  if (m) return m;
  if (f === finish.wick)
    m = new T.ShaderMaterial({
      uniforms: { time: shared.time },
      transparent: true, blending: T.AdditiveBlending, depthWrite: true, vertexColors: true,
      vertexShader: `
        varying vec3 local,direction;
        varying float phase;
        void main(){
          local=color;
          phase=dot(position-local,vec3(.28,.44,.34));
          vec4 view=modelViewMatrix*vec4(position,1.);
          direction=view.xyz*mat3(modelViewMatrix);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader: wick,
    });
  else if (f === finish.globe)
    m = patch(new T.MeshStandardMaterial({ color: 0x342d24, roughness: .134, transparent: true, depthWrite: false, side: T.DoubleSide }), {
      wet: 0, key: 'globe', pars: 'varying vec3 globe;', vertex: 'globe=position;',
      colour: `
        // Mould marks, oil and smoke around the lip of the chimney stay in
        // the glass's own frame as the launch rolls.
        float film=n3(globe*125.+1.)*.65+n3(globe*860.)*.35;
        float soot=smoothstep(.108,.133,globe.y+.01*(film-.5));
        float edge=pow(1.-abs(dot(Ng,toEye)),2.55);
        vec3 streaks=texture2D(uBlot,globe.xz*4.1+globe.y*.57).rgb-.5;
        Nf=normalize(Ng+.043*streaks);
        float glint=pow(max(0.,1.-abs(dot(Nf,toEye))),5.);
        float warmth=1.+.06*sin(uTime*9.7)+.035*sin(uTime*17.4);
        diffuseColor.a=clamp(.065+.12*film+.245*soot+.54*edge,.05,.92);
        nra.b=.64+film+soot;
        totalEmissiveRadiance+=vec3(.41,.164,.035)*warmth*(.11*film+glint*.82+.13*edge)*(1.-soot*.6);`,
    });
  else if (f.glass)
    m = patch(new T.MeshStandardMaterial({ color: 0x262b26, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide, vertexColors: true }), { wet: 0, key: 'glass', colour: oldGlass });
  else if (f.ground !== undefined) m = patch(new T.MeshStandardMaterial({ color: f.color ?? 0xffffff, roughness: f.rough ?? 1, metalness: 0, vertexColors: true }), f);
  else {
    const maps = bake(f.surface),
      { size, metal, deep } = surfaces[f.surface],
      std = new T.MeshStandardMaterial({ color: f.color ?? 0xffffff, map: maps.a, roughness: f.rough ?? 1, metalness: f.metal ?? 1, vertexColors: true, side: f.both ? T.DoubleSide : T.FrontSide });
    if (f.glow !== undefined) {
      std.emissive.set(f.glow);
      std.emissiveIntensity = f.power ?? 1;
    }
    const q: Patch = { ...f, maps, size, deep, metalMap: metal };
    if (f.canopy) {
      q.key = 'leaves';
      q.colour = `
        // Gaps between sprays break up the outline of a distant crown.
        float foliage=.48*n3(vWP*2.7)+.33*n3(vWP.yzx*6.9)+.19*n3(vWP.zxy*19.);
        float rim=max(0.,dot(Ng,toEye));
        if(foliage+.51*rim<.631)discard;
        diffuseColor.rgb*=mix(.53,2.25,smoothstep(.33,.73,foliage));
      `;
    }
    // The heat shows through cracks in a layer of grey clinker.
    if (f === finish.ember) {
      q.key = 'clinker';
      q.colour = `
        float cinder=n3(vWP*36.)*.51+n3(vWP.zxy*81.+6.)*.29+n3(vWP.yzx*220.)*.2;
        float hot=smoothstep(.22,.74,cinder+.04*sin(uTime*3.1+vWP.x*23.+vWP.z*17.));
        float vein=1.-smoothstep(.007,.045,abs(cinder-.42));
        diffuseColor.rgb*=mix(5.,.53,hot);
        totalEmissiveRadiance=vec3(1.,.04+.117*hot*hot,.017*hot)*(.012+1.93*hot*hot+.88*vein);
      `;
    }
    m = patch(std, f.thin ? { ...q, key: 'thin', vertex: `{vec3 q=(modelMatrix*vec4(transformed,1.)).xyz;transformed+=normal*max(0.,distance(q,cameraPosition)*.00062-${f.thin.toFixed(4)});}` } : q);
  }
  made.set(f, m);
  return m;
}
export const allMaterials = () => made.values();
