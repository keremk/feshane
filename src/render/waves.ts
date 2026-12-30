// The same wave field drives the shape of the water and its reflections. The
// wave vectors have integer periods over the patch so every edge joins. A
// second, rotated patch breaks the repetition of the first along the shore.
import * as T from 'three';
import { random } from './kit.ts';
import { shared } from './materials.ts';

const bands = 44;
const tile = 24;
export class Waves {
  private surface = new T.WebGLRenderTarget(256, 256, {
    type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true,
    wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter,
    anisotropy: 2,
  });
  private eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private waves: { value: T.Vector4; phase: number; omega: number; amplitude: number }[];
  private quad: T.Mesh;
  private last = -Infinity;
  readonly texture = this.surface.texture;

  constructor() {
    const r = random(1886);
    this.waves = Array.from({ length: bands }, (_, i) => {
      const t = (i + r()) / bands, angle = i * 2.4 + (r() - 0.5) * 0.7;
      const n = 2.6 * Math.pow(22, t), factor = 2 * Math.PI / tile;
      const x = factor * Math.round(n * Math.sin(angle)), z = factor * Math.round(n * Math.cos(angle));
      const k = Math.hypot(x, z);
      // Deep-water dispersion. Short waves oscillate faster, while their
      // crests travel more slowly than those of long waves.
      return {
        value: new T.Vector4(x, z, 0, 0), phase: r() * 2 * Math.PI,
        omega: Math.sqrt(9.81 * k), amplitude: (0.014 + r() * 0.009) / k,
      };
    });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { modes: { value: this.waves.map((w) => w.value) } },
      vertexShader: `varying vec2 p; void main(){p=uv*${tile}.;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
        varying vec2 p;
        uniform vec4 modes[${bands}];
        void main(){
          vec3 surface=vec3(0.);
          for(int i=0;i<${bands};i++){
            vec4 m=modes[i];
            float phase=dot(m.xy,p)+m.w;
            surface+=m.z*vec3(-cos(phase)*m.xy,sin(phase));
          }
          gl_FragColor=vec4(surface,1.);
        }`,
    }));
    this.quad.frustumCulled = false;
  }

  update(gl: T.WebGLRenderer) {
    const t = shared.time.value;
    if (t === this.last) return;
    this.last = t;
    const wind = shared.wind.value, magnitude = Math.max(0.01, wind.length());
    for (const { value: m, phase, omega, amplitude } of this.waves) {
      const dot = (m.x * wind.x + m.y * wind.y) / (magnitude * Math.hypot(m.x, m.y));
      m.z = amplitude * (0.29 + Math.max(0, dot) ** 2 * 1.48);
      m.w = (phase - omega * t) % (2 * Math.PI);
    }
    const before = gl.getRenderTarget();
    gl.setRenderTarget(this.surface);
    gl.render(this.quad, this.eye);
    gl.setRenderTarget(before);
  }
}

// A continuous grid follows the eye, with small facets at the lens, metre
// spacing in the middle distance, and a flat skirt stretching to the horizon.
export function waterGrid() {
  const size = 192;
  const g = new T.PlaneGeometry(2, 2, size, size).rotateX(-Math.PI / 2);
  const position = g.attributes.position as T.BufferAttribute;
  const stretch = (u: number) => Math.abs(u) > 0.999 ? Math.sign(u) * 7400 : Math.sinh(4.99 * u) * 2.42;
  for (let i = 0; i < position.count; ++i)
    position.setXYZ(i, stretch(position.getX(i)), 0, stretch(position.getZ(i)));
  return g;
}

export const waveField = `
  uniform sampler2D tWaves;
  uniform vec2 uWind;
  uniform vec4 uBoat[4];
  uniform float uTime;
  const mat2 rotation=mat2(.8,.6,-.6,.8);
  const float period=${tile}.;
  float chop(vec2 p){
    float sheltered=1.-smoothstep(33.,53.,p.y);
    return (.62+.57*sqrt(length(uWind)))*(1.-sheltered*.41);
  }
  vec2 heading(float t){return vec2(sin(t),cos(t));}
  // Distance from the ridge thrown out by the stem. The first couple
  // of metres follow the flare before the two arms fan out into open water.
  float bowArm(float aft,float beam){
    return beam-(.355*aft+.068+.139*smoothstep(.15,3.8,aft));
  }
`;

export const displace = `
  varying vec3 vP;
  varying vec4 vM;
  uniform mat4 uMirror;
  ${waveField}
  void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    w.xz+=cameraPosition.xz;
    vM=uMirror*w;
    vec2 p=w.xz;
    float d=length(position.xz);
    // Filter waves shorter than two grid cells before displacing vertices.
    float lod=log2(1.34+.42*d);
    vec3 surface=textureLod(tWaves,p/period,lod).xyz;
    vec3 crossing=textureLod(tWaves,rotation*p*(.61/period)+.31,max(0.,lod-.7)).xyz;
    float strength=chop(p)*(1.-smoothstep(55.,142.,d));
    w.y+=strength*(surface.z+crossing.z*.58);
    w.xz+=.18*strength*(surface.xy+crossing.xy*rotation*.35);
    vec2 f=heading(uBoat[0].z),q=p-uBoat[0].xy;
    float aft=dot(-q,f)+8.08,beam=abs(dot(q,vec2(f.y,-f.x)));
    float arm=bowArm(aft,beam);
    float bow=exp(-arm*arm*1.63)*smoothstep(-.9,1.52,aft)*(1.-smoothstep(5.,25.,aft));
    w.y+=.186*bow*uBoat[0].w;
    vP=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;

// Short ballistic arcs from either side of the stem. The pressure ridge
// supplies the starting height. Gravity returns the spray to the same sea.
export function bowSpray(uniforms: Record<string, T.IUniform>) {
  const count = 224;
  const r = random(4401), geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, r), 4));
  geometry.instanceCount = count;
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: waveField + `
      attribute vec4 seed;
      varying vec2 uvDrop;
      varying float mist;
      void main(){
        vec4 boat=uBoat[0];
        vec2 f=heading(boat.z),r=vec2(f.y,-f.x)*sign(seed.x-.5);
        float s=fract(seed.x*2.);
        float d=distance(cameraPosition.xz,boat.xy);
        float pressure=.64+.15*sin(uTime*6.4)+.21*cos(uTime*3.1);
        float vy=.66+1.29*seed.w*pressure;
        float age=fract(uTime*(2.8+seed.y*1.28)+seed.z);
        float t=age*vy/4.905;
        float start=.42+s*s*2.35;
        float aft=start+t*(1.64+1.6*seed.z);
        float across=.082+start*.404+t*(1.02+.97*seed.y);
        vec2 xz=boat.xy+f*(8.08-aft)+r*across;
        float lod=log2(1.34+.42*d);
        float water=textureLod(tWaves,xz/period,lod).z*chop(xz);
        float y=water+boat.w*.127*smoothstep(-.7,1.3,start)+t*(vy-4.905*t);
        vec4 p=viewMatrix*vec4(xz.x,modelMatrix[3].y+y,xz.y,1.);
        float size=(.006+.021*seed.z*seed.z)*(1.-age*.37);
        p.xy+=position.xy*size*vec2(1.,1.43);
        uvDrop=position.xy;
        mist=(1.-age*age)*smoothstep(0.,.17,age)*pressure*boat.w*(1.-smoothstep(38.,80.,d));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform vec3 uAmb,uKeyCol,uKeyDir;
      varying vec2 uvDrop;
      varying float mist;
      void main(){
        float q=max(0.,1.-dot(uvDrop,uvDrop));
        vec3 light=uAmb*2.23+uKeyCol*max(0.,uKeyDir.y)*.65;
        gl_FragColor=vec4(light,mist*q*.9);
      }`,
  }));
  mesh.name = 'Bow spray';
  mesh.frustumCulled = false;
  return mesh;
}
