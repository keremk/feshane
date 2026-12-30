// Puffs of smoke: soft sprites that rise, spread and drift with the wind.
import * as T from 'three';
import { shared } from './materials.ts';
import type { Lamps } from './lamps.ts';
import { random } from './kit.ts';

export class Smoke {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  private at: T.InstancedBufferAttribute;
  private born: T.InstancedBufferAttribute;
  private velocity: T.InstancedBufferAttribute;
  private lastPuff?: number;
  private readonly r = random(406);
  private readonly loop = { value: 0 };
  private n: number;
  constructor(n: number, o: { life: number; size: number; grow: number; rise: number; dark: number; thick: number }, noise: T.Texture, amb: T.IUniform, key: T.IUniform, lamps: Lamps) {
    this.n = n;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    this.born = new T.InstancedBufferAttribute(new Float32Array(n * 4).fill(-999), 4).setUsage(T.DynamicDrawUsage);
    this.velocity = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage);
    g.setAttribute('at', this.at);
    g.setAttribute('born', this.born);
    g.setAttribute('velocity', this.velocity);
    g.instanceCount = n;
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...lamps.air, uNoise: { value: noise }, uTime: shared.time, uWind: shared.wind, uAmb: amb, uKeyCol: key, uLoop: this.loop, o1: { value: new T.Vector4(o.life, o.size, o.grow, o.rise) }, o2: { value: new T.Vector2(o.dark, o.thick) } },
        vertexShader: `attribute vec3 at;attribute vec4 born;attribute vec2 velocity;uniform float uTime,uLoop;uniform vec2 uWind;uniform vec4 o1;uniform vec3 uAmb,uKeyCol;uniform vec4 uLampPos[12],uLampCol[12];varying vec2 vQ;varying vec4 vA;varying vec3 vC;
        void main(){
          float age=uTime-born.x;
          if(uLoop>.5)age=mod(age,o1.x);
          float t=age/o1.x;
          if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
          float s=o1.y+o1.z*(1.-exp(-t*3.1))*(.8+born.y*.48);
          float slow=1.-exp(-age*.74);
          vec3 p=at;
          p.y+=o1.w*(slow*1.53+age*.39)*(1.+.14*(born.z-.5));
          // A hot column rises vertically before the wind catches it.
          float drift=age-slow/.74;
          p.xz+=uWind*drift*1.74+velocity*((1.-exp(-age*2.65))/2.65);
          p.xz+=s*.26*slow*vec2(sin(born.y*20.+age*.54),cos(born.y*31.+age*.42));
          p.xz+=s*slow*.31*vec2(sin(uTime*.52-drift*.83),cos(uTime*.39-drift*.6));
          vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
          float a=born.y*6.3+age*(born.z-.5)*.38;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
          vec3 c=uAmb*1.19+uKeyCol*.28;for(int i=0;i<12;i++){if(uLampPos[i].w>.5)continue;vec3 l=uLampPos[i].xyz-p;c+=uLampCol[i].rgb*uLampCol[i].w/(dot(l,l)+1.)*.17;}
          float d=distance(p,cameraPosition);
          vC=c;vQ=position.xy;vA=vec4(t,born.y,born.w*smoothstep(s*.35,s*1.15,d)*exp(-d*.00275),q.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(p+(r*q.x+u*q.y)*s,1.);}`,
        fragmentShader: `uniform sampler2D uNoise;uniform vec2 o2;uniform float uLoop;varying vec2 vQ;varying vec4 vA;varying vec3 vC;
        void main(){
          float d=dot(vQ,vQ);
          if(d>.998)discard;
          vec2 uv=vQ*.154+vA.y*3.1+vA.x*vec2(.082,-.147);
          vec3 p=texture2D(uNoise,uv).rgb;
          vec3 wisps=texture2D(uNoise,uv*2.44+p.rg*.18-vA.x*.06).rgb;
          float n=dot(p,vec3(.39,.23,.09))+dot(wisps,vec3(.15,.09,.05));
          float mask=(1.-smoothstep(.45,1.,d))*smoothstep(.245,.73,n-.28*d);
          float a=mask*smoothstep(0.,mix(.004,.032,uLoop),vA.x)*pow(1.-vA.x,1.72)*o2.y*vA.z;
          float light=.89-.54*n+.25*vA.w+.37*wisps.g;
          gl_FragColor=vec4(vC*(1.-o2.x)*light,a);
        }`,
        transparent: true,
        depthWrite: false,
        // Keep the remaining visibility of the background in the alpha
        // channel. Otherwise distant haze washes out a nearby plume.
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
  }
  // Fixed chimneys need a fully developed plume on the first frame.
  // Their particles wrap on the GPU with no uploads during playback.
  stream(...sources: [number, number, number, number][]) {
    this.loop.value = 1;
    for (let i = 0; i < this.n; ++i) {
      const [x, y, z, power] = sources[i % sources.length];
      this.at.setXYZ(i, x, y, z);
      this.born.setXYZW(i, -this.mesh.material.uniforms.o1.value.x * i / this.n, this.r(), this.r(), power);
    }
    return this.mesh;
  }
  // Sample a moving stack at the instant of each exhaust stroke. A cut
  // back in time reconstructs its trail, including the seconds before frame 0.
  trail(time: number, rate: number, stack: (t: number) => T.Vector3) {
    const last = Math.floor(time * rate);
    if (this.lastPuff === last) return;
    const first = this.lastPuff === undefined || last < this.lastPuff
      ? last - this.n + 1 : Math.max(this.lastPuff + 1, last - this.n + 1);
    for (let j = first; j <= last; ++j) {
      const i = ((j % this.n) + this.n) % this.n;
      const p = stack(j / rate), r = random(491 + j);
      this.at.setXYZ(i, p.x, p.y, p.z);
      const x = p.x, z = p.z;
      const next = stack(j / rate + .1);
      this.velocity.setXY(i, (next.x - x) * 10, (next.z - z) * 10);
      // Three samples per engine stroke, with a denser leading puff.
      this.born.setXYZW(i, j / rate, r(), r(), (.65 + r() * .35) * (j % 3 ? .65 : 1.28));
    }
    this.lastPuff = last;
    this.at.needsUpdate = this.born.needsUpdate = this.velocity.needsUpdate = true;
  }
}
