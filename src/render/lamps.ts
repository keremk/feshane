// Lanterns, stove fires and headlamps. Each lamp near the site keeps its shadows in one large map, six views per
// lamp, drawn when the scene opens. The graphics card lights each point with the nearest dozen.
import * as T from 'three';

export interface Lamp {
  at: T.Vector3;
  color: T.Color;
  // Candela, in the units of the scene
  power: number;
  reach: number;
  room: 0 | 1;
  flicker: number;
  // Moves with a boat
  on?: T.Object3D;
  local?: T.Vector3;
  shadow?: boolean;
  level: number;
  lit: boolean;
  tile: number;
}
export const flame = 0xffcb92;
export const near = 12;
// 42 lamps of six views fill a map of 16 by 16 tiles
export const most = 42;
const side = 16,
  tile = 512,
  zNear = 0.16,
  zFar = 40,
  spread = 1.02;
const faces: [T.Vector3, T.Vector3][] = [
  [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)],
  [new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0)],
  [new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)],
  [new T.Vector3(0, -1, 0), new T.Vector3(0, 0, 1)],
  [new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0)],
  [new T.Vector3(0, 0, -1), new T.Vector3(0, 1, 0)],
];
// Layer 2 holds what throws shadows
export const casts = 2;

export class Lamps {
  readonly all: Lamp[] = [];
  readonly air = {
    uLampPos: { value: Array.from({ length: near }, () => new T.Vector4()) },
    uLampCol: { value: Array.from({ length: near }, () => new T.Vector4()) },
  };
  readonly light = {
    // place and tile; colour and reach
    uL: { value: Array.from({ length: most }, () => new T.Vector4(0, -99, 0, -1)) },
    uLC: { value: Array.from({ length: most }, () => new T.Vector4()) },
    uLampMap: { value: null as T.Texture | null },
    uLampFrame: { value: 0 },
  };
  private map: T.WebGLRenderTarget;
  private eye = new T.PerspectiveCamera((Math.atan(spread) * 360) / Math.PI, 1, zNear, zFar);
  private flat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 });
  private turn = 0;
  constructor() {
    const depth = new T.DepthTexture(side * tile, side * tile, T.UnsignedShortType);
    depth.compareFunction = T.LessEqualCompare;
    depth.minFilter = depth.magFilter = T.LinearFilter;
    this.map = new T.WebGLRenderTarget(side * tile, side * tile, { depthTexture: depth, format: T.RedFormat, type: T.UnsignedByteType });
    this.map.scissorTest = true;
    this.light.uLampMap.value = depth;
    this.eye.layers.set(casts);
  }
  add(at: [number, number, number], power = 3, o: Partial<Omit<Lamp, 'at' | 'color'>> & { color?: number } = {}) {
    const n = this.all.filter((l) => l.tile >= 0).length,
      close = o.on || (Math.abs(at[0]) < 230 && at[2] < 80 && at[2] > -80),
      lamp: Lamp = {
        at: new T.Vector3(...at),
        power,
        reach: o.reach ?? 9 + power * 2.2,
        room: o.room ?? 0,
        flicker: o.flicker ?? 0.12,
        on: o.on,
        local: o.on ? new T.Vector3(...at) : undefined,
        level: 1,
        lit: true,
        tile: close && power > 0 && n < most ? n : -1,
        color: new T.Color(o.color ?? flame),
      };
    this.all.push(lamp);
    return lamp;
  }
  private face(gl: T.WebGLRenderer, scene: T.Scene, l: Lamp, f: number) {
    const i = l.tile * 6 + f,
      x = (i % side) * tile,
      y = Math.floor(i / side) * tile;
    this.map.viewport.set(x, y, tile, tile);
    this.map.scissor.set(x, y, tile, tile);
    this.eye.position.copy(l.at);
    this.eye.up.copy(faces[f][1]);
    this.eye.lookAt(l.at.x + faces[f][0].x, l.at.y + faces[f][0].y, l.at.z + faces[f][0].z);
    this.eye.updateMatrixWorld();
    const was = { to: gl.getRenderTarget(), over: scene.overrideMaterial };
    scene.overrideMaterial = this.flat;
    gl.setRenderTarget(this.map);
    gl.clear(false, true, false);
    gl.render(scene, this.eye);
    scene.overrideMaterial = was.over;
    gl.setRenderTarget(was.to);
  }
  // Every lamp once
  cast(gl: T.WebGLRenderer, scene: T.Scene) {
    this.place();
    for (const l of this.all) if (l.tile >= 0) for (let f = 0; f < 6; ++f) this.face(gl, scene, l, f);
  }
  // Lamps on boats swing, so their views are renewed one by one
  renew(gl: T.WebGLRenderer, scene: T.Scene, eye: T.Vector3) {
    const m = this.all.filter((l) => l.on && l.tile >= 0 && l.at.distanceTo(eye) < 40);
    if (!m.length) return;
    this.turn = (this.turn + 1) % (m.length * 6);
    this.face(gl, scene, m[Math.floor(this.turn / 6)], this.turn % 6);
  }
  private place() {
    for (const l of this.all) if (l.on) l.at.copy(l.local!).applyMatrix4(l.on.matrixWorld);
  }
  tick(time: number, eye: T.Vector3) {
    this.place();
    for (const [i, l] of this.all.entries()) {
      const f = Math.sin(time * 9.1 + i * 7) * 0.4 + Math.sin(time * 23.7 + i * 3.1) * 0.3 + Math.sin(time * 4.3 + i) * 0.3;
      l.level = l.lit ? 1 + f * l.flicker : 0;
    }
    this.gather(eye);
    this.light.uLampFrame.value = (this.light.uLampFrame.value + 1) % 64;
  }
  // The nearest lamps, or with n = most all of them; the last one in the row fades out before it leaves
  gather(eye: T.Vector3, n = near) {
    const by = this.all.filter((l) => l.lit && l.power > 0).map((l) => ({ l, d: l.at.distanceTo(eye) / Math.sqrt(l.power) }));
    by.sort((a, b) => a.d - b.d);
    const end = by[n]?.d ?? 1e9;
    for (let i = 0; i < most; ++i) {
      const q = i < n ? by[i] : undefined,
        { uL, uLC } = this.light;
      if (!q) {
        uL.value[i].set(0, -99, 0, -1);
        uLC.value[i].set(0, 0, 0, 0);
        if (i < near) this.air.uLampCol.value[i].w = 0;
        continue;
      }
      const { l } = q,
        k = l.power * l.level * T.MathUtils.smoothstep(end, q.d, q.d * 1.15);
      uL.value[i].set(l.at.x, l.at.y, l.at.z, l.tile);
      uLC.value[i].set(l.color.r * k, l.color.g * k, l.color.b * k, l.reach);
      if (i < near) {
        this.air.uLampPos.value[i].set(l.at.x, l.at.y, l.at.z, l.room);
        this.air.uLampCol.value[i].set(l.color.r, l.color.g, l.color.b, k);
      }
    }
  }
}
// How much of a lamp a point sees. d runs from the lamp to the point
export const lampSight = `
uniform highp sampler2DShadow uLampMap;uniform float uLampFrame;
float lampSeen(vec3 d,float id,float turn){
  vec3 a=abs(d);float m,f;vec2 q;
  if(a.x>=a.y&&a.x>=a.z){m=a.x;f=d.x>0.?0.:1.;q=vec2(d.x>0.?d.z:-d.z,d.y);}
  else if(a.y>=a.z){m=a.y;f=d.y>0.?2.:3.;q=vec2(d.y>0.?d.x:-d.x,d.z);}
  else{m=a.z;f=d.z>0.?4.:5.;q=vec2(d.z>0.?-d.x:d.x,d.y);}
  if(m<${zNear.toFixed(2)})return 1.;
  q=q/(m*${spread.toFixed(3)})*.5+.5;
  float z=${((zFar + zNear) / (zFar - zNear)).toFixed(7)}-${((2 * zFar * zNear) / (zFar - zNear)).toFixed(7)}/m;z=z*.5+.5;
  float i=id*6.+f;vec2 t=vec2(mod(i,${side}.),floor(i/${side}.));float s=0.;
  float r=(1.3+m*.22)/${tile}.;
  for(int k=0;k<5;k++){float b=turn*6.2832+float(k)*2.39996,w=sqrt((float(k)+.5)/5.)*r;
    s+=texture(uLampMap,vec3((t+clamp(q+vec2(cos(b),sin(b))*w,.0015,.9985))/${side}.,z));}
  return s*.2;
}`;
