// Light that has bounced. Small spheres of measured light fill the hall and the yard: how much lamplight arrives there
// from floors, walls and roof, and how much of the sky is seen. They are measured once (see "measure") and kept in a file.
import * as T from 'three';
import type { Lamps } from './lamps.ts';
import { most } from './lamps.ts';

interface Room {
  min: [number, number, number];
  max: [number, number, number];
  n: [number, number, number];
}
export const rooms: Room[] = [
  { min: [-64.4, 0.45, -62.0], max: [64.4, 4.45, -1.1], n: [41, 3, 21] },
  { min: [-212, 0.45, 0.7], max: [84, 8.4, 36], n: [62, 4, 12] },
];
export const measured = 3;
const count = (r: Room) => r.n[0] * r.n[1] * r.n[2];
// Four texels to a sphere: red, green, blue of the lamps, and the sky; each holds a mean and a direction
function volume(r: Room, data?: Uint16Array) {
  const [x, y, z] = r.n,
    t = new T.Data3DTexture((data ?? new Uint16Array(x * y * z * 16)) as unknown as Uint16Array<ArrayBuffer>, x, y, z * 4);
  t.type = T.HalfFloatType;
  t.format = T.RGBAFormat;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export class Probes {
  readonly uniforms = {
    tHall: { value: volume(rooms[0]) as T.Data3DTexture },
    tYard: { value: volume(rooms[1]) as T.Data3DTexture },
    uProbe: { value: 0 },
  };
  async load(url: string) {
    const r = await fetch(url).catch(() => null);
    if (!r?.ok || !(r.headers.get('content-type') ?? '').includes('octet')) return false;
    const all = new Uint16Array(await r.arrayBuffer());
    if (all.length !== rooms.reduce((s, q) => s + count(q) * 16, 0)) return false;
    this.fill(all);
    return true;
  }
  private fill(all: Uint16Array) {
    const a = count(rooms[0]) * 16;
    this.uniforms.tHall.value.dispose();
    this.uniforms.tYard.value.dispose();
    this.uniforms.tHall.value = volume(rooms[0], all.slice(0, a));
    this.uniforms.tYard.value = volume(rooms[1], all.slice(a));
    this.uniforms.uProbe.value = 1;
  }
  // Looks out of every sphere in six directions, "bounces" times over. Takes minutes; the result is written to a file.
  async measure(gl: T.WebGLRenderer, scene: T.Scene, lamps: Lamps, bounces: number, said: (s: string) => void) {
    const px = 16,
      row = 40,
      total = rooms.reduce((s, q) => s + count(q), 0),
      to = new T.WebGLRenderTarget(row * 6 * px, Math.ceil(total / row) * px, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
      eye = new T.PerspectiveCamera(90, 1, 0.05, 45);
    eye.layers.set(measured);
    to.scissorTest = true;
    const dirs: [T.Vector3, T.Vector3][] = [
      [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)], [new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0)], [new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)],
      [new T.Vector3(0, -1, 0), new T.Vector3(0, 0, 1)], [new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0)], [new T.Vector3(0, 0, -1), new T.Vector3(0, 1, 0)],
    ];
    let out = new Uint16Array(total * 16);
    const one = new Uint16Array(4);
    const colour = gl.getClearColor(new T.Color()).clone(),
      alpha = gl.getClearAlpha();
    gl.setClearColor(0, 0);
    const previous = gl.getRenderTarget();
    try {
      for (let b = 0; b < bounces; ++b) {
        let k = 0;
        for (const r of rooms)
          for (let z = 0; z < r.n[2]; ++z) for (let y = 0; y < r.n[1]; ++y) for (let x = 0; x < r.n[0]; ++x, ++k) {
            const at = [x, y, z].map((v, i) => r.min[i] + ((r.max[i] - r.min[i]) * v) / (r.n[i] - 1));
            eye.position.set(at[0], at[1], at[2]);
            lamps.gather(eye.position, most);
            for (let f = 0; f < 6; ++f) {
              to.viewport.set(((k % row) * 6 + f) * px, Math.floor(k / row) * px, px, px);
              to.scissor.copy(to.viewport);
              eye.up.copy(dirs[f][1]);
              eye.lookAt(at[0] + dirs[f][0].x, at[1] + dirs[f][0].y, at[2] + dirs[f][0].z);
              eye.updateMatrixWorld();
              gl.setRenderTarget(to);
              gl.clear();
              gl.render(scene, eye);
            }
            // wait for the graphics card, or the queue grows until the browser takes the card away
            if (k % 6 === 5) gl.readRenderTargetPixels(to, 0, 0, 1, 1, one);
            if (k % 30 === 0) {
              if (k % 600 === 0) said(`bounce ${b + 1} of ${bounces}: ${k} of ${total}`);
              await new Promise((q) => setTimeout(q, 4));
              if (gl.getContext().isContextLost()) throw new Error('The graphics card was taken away');
            }
          }
        const w = row * 6 * px,
          h = to.height,
          raw = new Uint16Array(w * h * 4);
        gl.readRenderTargetPixels(to, 0, 0, w, h, raw);
        out = new Uint16Array(total * 16);
        const d = new T.Vector3(),
          right = dirs.map(([f, u]) => new T.Vector3().crossVectors(f, u));
        let base = 0;
        k = 0;
        for (const r of rooms) {
          const [nx, ny, nz] = r.n;
          for (let z = 0; z < nz; ++z) for (let y = 0; y < ny; ++y) for (let x = 0; x < nx; ++x, ++k) {
            const sum = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
            let all = 0;
            for (let f = 0; f < 6; ++f) for (let j = 0; j < px; ++j) for (let i = 0; i < px; ++i) {
              const u = ((i + 0.5) / px) * 2 - 1,
                v = ((j + 0.5) / px) * 2 - 1,
                o = ((Math.floor(k / row) * px + j) * w + ((k % row) * 6 + f) * px + i) * 4,
                wt = Math.pow(1 + u * u + v * v, -1.5);
              d.copy(dirs[f][0]).addScaledVector(right[f], u).addScaledVector(dirs[f][1], v).normalize();
              all += wt;
              for (let c = 0; c < 4; ++c) {
                // the lamps' own glass is already counted
                let s = T.DataUtils.fromHalfFloat(raw[o + c]);
                s = c === 3 ? 1 - Math.min(1, s) : Math.min(Number.isFinite(s) ? s : 0, 1.5);
                sum[c][0] += s * wt;
                sum[c][1] += s * wt * d.x;
                sum[c][2] += s * wt * d.y;
                sum[c][3] += s * wt * d.z;
              }
            }
            // light that falls on a surface facing n: mean + direction · n
            for (let c = 0; c < 4; ++c) {
              const to1 = base + (((z + c * nz) * ny + y) * nx + x) * 4;
              for (let q = 0; q < 4; ++q) out[to1 + q] = T.DataUtils.toHalfFloat((sum[c][q] / all) * (q ? 2 : 1));
            }
          }
          base += nx * ny * nz * 16;
        }
        this.fill(out);
      }
      return out;
    } finally {
      gl.setRenderTarget(previous);
      gl.setClearColor(colour, alpha);
      to.dispose();
    }
  }
}
const box = (r: Room, name: string) => `
mat4 ${name}(vec3 p,out float on){
  vec3 lo=vec3(${r.min.map((v) => v.toFixed(3))}),hi=vec3(${r.max.map((v) => v.toFixed(3))}),c=vec3(${r.n.map((v) => v.toFixed(1))});
  vec3 u=(p-lo)/(hi-lo),o=max(max(-u,u-1.),0.)*(hi-lo);on=1.-smoothstep(1.,8.,max(o.x,max(o.y-2.,o.z)));
  if(on==0.)return mat4(0.);
  u=(clamp(u,0.,1.)*(c-1.)+.5)/c;
  #define PT(k) textureLod(${name === 'probeHall' ? 'tHall' : 'tYard'},vec3(u.xy,(u.z+k)*.25),0.)
  mat4 r=mat4(PT(0.),PT(1.),PT(2.),PT(3.));
  #undef PT
  return r;
}`;
// rgb: lamplight that has bounced; a: the part of the sky that is seen
export const probeLight = `
uniform highp sampler3D tHall,tYard;uniform float uProbe;
${box(rooms[0], 'probeHall')}
${box(rooms[1], 'probeYard')}
// The diffuse normal and the reflection ray use the same four trilinear
// samples. Only the direction of the incoming light changes.
void bounced(vec3 p,vec3 n,vec3 r,out vec4 diffuse,out vec4 reflected){
  if(uProbe<.5){diffuse=reflected=vec4(0.,0.,0.,1.);return;}
  float on;
  mat4 light=p.z<-.38?probeHall(p,on):probeYard(p,on);
  diffuse=mix(vec4(0.,0.,0.,.5+.5*n.y),max(vec4(1.,n)*light,0.),on);
  reflected=mix(vec4(0.,0.,0.,.5+.5*r.y),max(vec4(1.,r)*light,0.),on);
}`;
