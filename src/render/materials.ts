// One shading model for everything: baked surface, tint of the part, dirt and rain in world space,
// and lamps that know whether they hang inside or outside the hall.
import * as T from 'three';
import noise from '../shaders/noise.glsl?raw';
import { surfaces } from './surfaces.ts';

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
  puddles?: boolean;
  both?: boolean;
  glass?: boolean;
  glow?: number;
  power?: number;
  // Each part starts elsewhere in the texture
  free?: boolean;
  scale?: number;
  streaks?: number;
  // A thin line, kept about a pixel wide in the distance
  thin?: number;
}
const F = (surface: string, o: Partial<Finish> = {}): Finish => ({ surface, ...o });
export const finish = {
  rubble: F('rubble', { grime: 1.2, streaks: 0.6 }),
  brick: F('brick', { grime: 0.8, streaks: 0.6 }),
  limewash: F('limewash', { grime: 0.9, streaks: 0.5 }),
  marble: F('marble', { streaks: 0.9, grime: 0.7, free: true }),
  stone: F('marble', { color: 0xb9ab90, rough: 1.25, streaks: 1, grime: 0.6, free: true }),
  ashlar: F('ashlar', { grime: 0 }),
  slabs: F('slabs', { puddles: true }),
  cobble: F('cobble', { puddles: true }),
  earth: F('earth', { puddles: true }),
  floor: F('slabs', { wet: 0, color: 0xc4bba8, bump: 0.45 }),
  boards: F('boards', { free: true }),
  boardsIn: F('boards', { wet: 0, free: true }),
  timber: F('timber', { free: true }),
  timberIn: F('timber', { wet: 0, free: true }),
  siding: F('siding', { grime: 0.8, streaks: 0.7 }),
  tiles: F('tiles'),
  sheet: F('sheet'),
  sheetIn: F('sheet', { wet: 0, both: true, rough: 1.2 }),
  iron: F('iron', { free: true }),
  ironIn: F('iron', { wet: 0, free: true }),
  column: F('paint', { wet: 0, color: 0x59645f, rough: 0.8, free: true }),
  steel: F('steel', { free: true }),
  steelIn: F('steel', { wet: 0, free: true }),
  brass: F('brass', { free: true }),
  paint: F('paint', { free: true }),
  paintIn: F('paint', { wet: 0, free: true }),
  canvas: F('canvas', { free: true }),
  cloth: F('canvas', { both: true, free: true }),
  clothIn: F('canvas', { both: true, wet: 0, free: true }),
  rubber: F('rubber', { free: true }),
  leather: F('leather', { free: true }),
  sack: F('sack', { free: true, wet: 0.5 }),
  rope: F('rope', { free: true }),
  cord: F('plain', { free: true, thin: 0.011 }),
  bark: F('bark', { free: true }),
  lead: F('lead', { streaks: 0.5 }),
  plain: F('plain', { free: true }),
  glass: F('plain', { glass: true }),
  coal: F('earth', { color: 0x1a1a1c, rough: 0.7, bump: 2 }),
  lamp: F('plain', { glow: 0xffb469, power: 9 }),
  ember: F('plain', { glow: 0xff5a1c, power: 5 }),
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
  hallMin: { value: new T.Vector3(-65.2, -0.5, -62.8) },
  hallMax: { value: new T.Vector3(65.2, 8.5, -0.35) },
};
type Maps = { map: T.Texture; normal: T.Texture; orm: T.Texture };
const baked = new Map<string, Maps>();
let gl: T.WebGLRenderer;

const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  vertexShader = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
quad.frustumCulled = false;

export function openWorkshop(renderer: T.WebGLRenderer) {
  gl = renderer;
  const to = new T.WebGLRenderTarget(256, 256, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }),
    m = new T.ShaderMaterial({ vertexShader, fragmentShader: `varying vec2 vUv;${noise}\nvoid main(){gl_FragColor=vec4(vn(vUv*16.,vec2(16)));}`, depthTest: false, depthWrite: false });
  quad.material = m;
  gl.setRenderTarget(to);
  gl.render(quad, flat);
  gl.setRenderTarget(null);
  m.dispose();
  shared.blot.value = to.texture;
}

function bake(name: string): Maps {
  const have = baked.get(name);
  if (have) return have;
  const { size, px = 1024, body } = surfaces[name],
    target = (count: number, type: T.TextureDataType, mip: boolean) =>
      new T.WebGLRenderTarget(px, px, {
        count,
        type,
        depthBuffer: false,
        generateMipmaps: mip,
        minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter,
        wrapS: T.RepeatWrapping,
        wrapT: T.RepeatWrapping,
        anisotropy: mip ? 8 : 1,
      }),
    raw = target(2, T.HalfFloatType, false),
    paint = new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: vertexShader.replace('varying', 'out'),
      fragmentShader: `precision highp float;in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
      ${noise}
      void main(){vec2 uv=vUv;vec3 col=vec3(.5);float h=0.,rough=.9,metal=0.,ao=1.;${body}
      o0=vec4(max(col,0.),h);o1=vec4(clamp(ao,0.,1.),clamp(rough,.05,1.),clamp(metal,0.,1.),1.);}`,
      depthTest: false,
      depthWrite: false,
    }),
    before = gl.getRenderTarget(),
    pass = (m: T.Material, to: T.WebGLRenderTarget) => {
      quad.material = m;
      gl.setRenderTarget(to);
      gl.render(quad, flat);
    };
  pass(paint, raw);
  const make = (fragment: string, srgb: boolean) => {
    const to = target(1, T.UnsignedByteType, true);
    if (srgb) to.texture.colorSpace = T.SRGBColorSpace;
    const m = new T.ShaderMaterial({
      uniforms: { a: { value: raw.textures[0] }, b: { value: raw.textures[1] }, px: { value: 1 / px }, size: { value: size } },
      vertexShader,
      fragmentShader: `varying vec2 vUv;uniform sampler2D a,b;uniform float px,size;void main(){${fragment}}`,
      depthTest: false,
      depthWrite: false,
    });
    pass(m, to);
    m.dispose();
    to.texture.repeat.setScalar(1 / size);
    return to.texture;
  };
  const maps: Maps = {
    map: make('gl_FragColor=vec4(texture2D(a,vUv).rgb,1.);', true),
    normal: make(
      `float l=texture2D(a,vUv-vec2(px,0)).a,r=texture2D(a,vUv+vec2(px,0)).a,d=texture2D(a,vUv-vec2(0,px)).a,u=texture2D(a,vUv+vec2(0,px)).a;
      float k=1./(2.*px*size);gl_FragColor=vec4(normalize(vec3((l-r)*k,(d-u)*k,1.))*.5+.5,1.);`,
      false,
    ),
    orm: make('gl_FragColor=vec4(texture2D(b,vUv).rgb,1.);', false),
  };
  paint.dispose();
  raw.dispose();
  gl.setRenderTarget(before);
  baked.set(name, maps);
  return maps;
}

// Lamps that don't reach a point cost nothing there
const lampLoop = T.ShaderChunk.lights_fragment_begin.replace(/\bRE_Direct\( directLight/g, 'if ( directLight.visible ) RE_Direct( directLight');
const lampChunk = T.ShaderChunk.lights_pars_begin.replace(
  /void getPointLightInfo\([\s\S]*?\n\t\}/,
  `void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
    vec3 lVector = pointLight.position - geometryPosition;
    light.direction = normalize( lVector );
    float d2 = dot( lVector, lVector ), cut = pointLight.distance;
    // decay carries the room: 2 outside, 12 inside
    float inside = float( all( greaterThan( vWP, uHallMin ) ) && all( lessThan( vWP, uHallMax ) ) );
    float room = step( 7., pointLight.decay );
    float f = clamp( 1. - pow( d2 / ( cut * cut ), 2. ), 0., 1. );
    light.color = pointLight.color * ( f * f / ( d2 + .02 ) ) * ( 1. - abs( inside - room ) );
    light.visible = light.color.r > .0004 && dot( mat3( viewMatrix ) * vWN, light.direction ) * ( gl_FrontFacing ? 1. : -1. ) > -.3;
  }`,
);

export function patch(m: T.MeshStandardMaterial, f: Partial<Finish> & { vertex?: string; pars?: string; colour?: string; key?: string } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uBlot: shared.blot,
      uTime: shared.time,
      uWet: shared.wet,
      uRain: shared.rain,
      uWind: shared.wind,
      uCam: shared.camera,
      uHallMin: shared.hallMin,
      uHallMax: shared.hallMax,
      ...(f.puddles ? { tPool: shared.pool, uPoolMat: shared.poolMat, uPoolOn: shared.poolOn } : {}),
      uKeep: { value: new T.Vector4(f.wet ?? 1, f.grime ?? 0, f.streaks ?? 0, f.bump ?? 1) },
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
        varying vec3 vWP;varying vec3 vWN;uniform sampler2D uBlot;uniform float uTime,uWet,uRain;uniform vec2 uWind;uniform vec3 uHallMin,uHallMax;uniform vec4 uKeep;
        float wetness=0.,pool=0.;
        float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        float n3(vec3 p){return texture2D(uBlot,p.xz*.0625+p.y*vec2(.047,.033)).r;}
        ${f.puddles ? 'uniform sampler2D tPool;uniform mat4 uPoolMat;uniform float uPoolOn;' : ''}
        ${f.pars ?? ''}`,
      )
      .replace('#include <lights_pars_begin>', lampChunk)
      .replace('#include <lights_fragment_begin>', lampLoop)
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        ${
          f.puddles
            ? `if(uPoolOn>.5){ vec4 q=uPoolMat*vec4(vWP.x,0.,vWP.z,1.);vec2 u=q.xy/q.w;
          vec3 nw=inverseTransformDirection(normal,viewMatrix);float ro=material.roughness;
          u+=nw.xz*vec2(.10,.16)*(1.-abs(nw.y)*.3);
          float edge=smoothstep(0.,.04,u.x)*smoothstep(1.,.96,u.x)*smoothstep(0.,.03,u.y)*smoothstep(1.,.97,u.y);
          vec3 s=vec3(0.);float w=0.;float lod=ro*6.5;
          for(int i=-2;i<=2;i++){float k=exp(-float(i*i)*.35);s+=min(textureLod(tPool,clamp(u+vec2(0.,float(i)*ro*.055),.002,.998),lod).rgb,vec3(24.))*k;w+=k;}
          radiance=mix(radiance,s/w,edge); }`
            : ''
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { float macro=n3(vWP*.23)*.55+n3(vWP*1.1+7.)*.3+n3(vWP*4.7)*.15;
          diffuseColor.rgb*=mix(.72,1.22,macro);
          float side=1.-abs(vWN.y);
          if(uKeep.y>0.){float g=exp(-max(vWP.y,0.)/uKeep.y)*(.5+.8*n3(vWP*vec3(1.7,.9,1.7)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.40,.30),clamp(g,0.,1.)*side);}
          if(uKeep.z>0.){float st=n3(vec3(vWP.x*2.6,vWP.y*.16,vWP.z*2.6))*n3(vec3(vWP.x*7.,vWP.y*.3,vWP.z*7.)+4.);diffuseColor.rgb*=1.-uKeep.z*.75*side*smoothstep(.22,.55,st);}
          wetness=uWet*uKeep.x*mix(.55,1.,smoothstep(-.2,.6,vWN.y));
          ${
            f.puddles
              ? `vec2 wp2=vWP.xz+(vec2(n3(vWP*.9),n3(vWP*.9+31.))-.5)*2.6;float lo=n3(vec3(wp2.x*.34,1.,wp2.y*.34))*.6+n3(vec3(vWP.x*1.3,5.,vWP.z*1.3))*.28+n3(vec3(vWP.x*4.9,9.,vWP.z*4.9))*.12+(.22-dot(diffuseColor.rgb,vec3(.333)))*.45;
          pool=smoothstep(.64-.22*uWet,.73-.22*uWet,lo)*smoothstep(.12,.5,uWet)*uKeep.x;
          // from far off or high up a puddle is a glint, not a white patch
          pool*=mix(smoothstep(110.,35.,distance(vWP,cameraPosition)),1.,max(uPoolOn*smoothstep(260.,120.,distance(vWP,cameraPosition)),0.));`
              : ''
          }
          ${f.colour ?? ''}
          diffuseColor.rgb*=mix(1.,.52,wetness*(1.-metalness));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.52,.48),pool);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor=roughness,ormMetal=1.,ormAO=1.;
        #ifdef USE_ROUGHNESSMAP
          vec4 orm=texture2D(roughnessMap,vRoughnessMapUv);roughnessFactor*=orm.g;ormMetal=orm.b;ormAO=orm.r;
        #endif
        roughnessFactor=clamp(mix(roughnessFactor,roughnessFactor*.42+.06,wetness*.8),.04,1.);
        roughnessFactor=mix(roughnessFactor,.035,pool);`,
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*ormMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${
          f.puddles
            ? `{ vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
          vec2 rp=vWP.xz*3.2;vec2 ri=floor(rp);vec2 rn=vec2(0.);
          if(uRain>.01&&pool>.01)for(int k=0;k<2;k++){vec2 c=ri+float(k)*.5;float r0=h3(vec3(c,float(k))),t=fract(uTime*1.3+r0*7.);vec2 d=fract(rp+float(k)*.5)-.5-(vec2(h3(vec3(c,3.)),h3(vec3(c,4.)))-.5)*.5;float l=length(d);rn+=d/max(l,.001)*sin((l-t*.55)*48.)*smoothstep(.09,.0,abs(l-t*.55))*(1.-t)*uRain;}
          vec3 pn=normalize((viewMatrix*vec4(rn.x*.35,1.,rn.y*.35,0.)).xyz);
          normal=normalize(mix(normal,pn,pool*.97)); }`
            : ''
        }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `float ambientOcclusion=mix(ormAO,1.,pool);reflectedLight.indirectDiffuse*=ambientOcclusion;
        { float inside=float(all(greaterThan(vWP,uHallMin))&&all(lessThan(vWP,uHallMax)));
          reflectedLight.indirectDiffuse*=mix(1.,.16,inside);reflectedLight.indirectSpecular*=mix(ambientOcclusion,.10,inside); }`,
      );
  };
  m.customProgramCacheKey = () => [f.puddles ? 'p' : '', f.key ?? ''].join();
  return m;
}
const made = new Map<Finish, T.Material>();
export function material(f: Finish): T.Material {
  let m = made.get(f);
  if (m) return m;
  if (f.glass)
    m = patch(new T.MeshStandardMaterial({ color: 0x0c1212, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide, vertexColors: true }), { wet: 0, key: 'glass' });
  else {
    const { map, normal, orm } = bake(f.surface),
      std = new T.MeshStandardMaterial({
        color: f.color ?? 0xffffff,
        map,
        normalMap: normal,
        roughnessMap: orm,
        roughness: f.rough ?? 1,
        metalness: f.metal ?? 1,
        vertexColors: true,
        side: f.both ? T.DoubleSide : T.FrontSide,
      });
    std.normalScale.setScalar(f.bump ?? 1);
    if (f.glow !== undefined) {
      std.emissive.set(f.glow);
      std.emissiveIntensity = f.power ?? 1;
    }
    m = patch(std, f.thin ? { ...f, key: 'thin', vertex: `{vec3 q=(modelMatrix*vec4(transformed,1.)).xyz;transformed+=normal*max(0.,distance(q,cameraPosition)*.00062-${f.thin.toFixed(4)});}` } : f);
  }
  made.set(f, m);
  return m;
}
export const allMaterials = () => made.values();
export { bake };
