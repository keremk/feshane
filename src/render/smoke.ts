// Puffs of smoke: soft sprites that rise, spread and drift with the wind.
import * as T from 'three';
import { shared } from './materials.ts';
import type { Lamps } from './lamps.ts';

export class Smoke {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  private at: T.InstancedBufferAttribute;
  private born: T.InstancedBufferAttribute;
  private next = 0;
  private n: number;
  constructor(n: number, o: { life: number; size: number; grow: number; rise: number; dark: number; thick: number }, noise: T.Texture, amb: T.IUniform, key: T.IUniform, lamps: Lamps) {
    this.n = n;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    this.born = new T.InstancedBufferAttribute(new Float32Array(n * 4).fill(-999), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('at', this.at);
    g.setAttribute('born', this.born);
    g.instanceCount = n;
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...lamps.air, uNoise: { value: noise }, uTime: shared.time, uWind: shared.wind, uAmb: amb, uKeyCol: key, o1: { value: new T.Vector4(o.life, o.size, o.grow, o.rise) }, o2: { value: new T.Vector2(o.dark, o.thick) } },
        vertexShader: `attribute vec3 at;attribute vec4 born;uniform float uTime;uniform vec2 uWind;uniform vec4 o1;uniform vec3 uAmb,uKeyCol;uniform vec4 uLampPos[12],uLampCol[12];varying vec2 vQ;varying vec4 vA;varying vec3 vC;
        void main(){float age=uTime-born.x,t=age/o1.x;if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
          vec3 p=at;float slow=1.-exp(-age*.9);
          p.y+=o1.w*slow*1.6+o1.w*age*.28;p.xz+=uWind*age*1.7+vec2(sin(born.y*20.+age*.7),cos(born.y*31.+age*.6))*.10*age;
          float s=o1.y+o1.z*(1.-exp(-age*.55))*(1.+born.y*.5);
          vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
          float a=born.y*6.3+age*(born.z-.5)*.5;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
          vec3 c=uAmb*2.6+uKeyCol*.55;for(int i=0;i<12;i++){if(uLampPos[i].w>.5)continue;vec3 l=uLampPos[i].xyz-p;c+=uLampCol[i].rgb*uLampCol[i].w/(dot(l,l)+1.)*.25;}
          vC=c;vQ=position.xy;vA=vec4(t,born.y,born.w,0.);
          gl_Position=projectionMatrix*viewMatrix*vec4(p+(r*q.x+u*q.y)*s,1.);}`,
        fragmentShader: `uniform sampler2D uNoise;uniform vec2 o2;varying vec2 vQ;varying vec4 vA;varying vec3 vC;
        void main(){float d=length(vQ);float n=texture2D(uNoise,vQ*.11+vA.y*3.+vA.x*.06).r*.7+texture2D(uNoise,vQ*.31+vA.y).g*.3;
          float a=smoothstep(1.,.1,d+(n-.5)*.9)*smoothstep(0.,.04,vA.x)*pow(1.-vA.x,1.6)*o2.y*vA.z;
          gl_FragColor=vec4(vC*(1.-o2.x)*(.6+.6*n),a);}`,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
  }
  puff(x: number, y: number, z: number, strength = 1) {
    const i = this.next;
    this.next = (i + 1) % this.n;
    this.at.setXYZ(i, x, y, z);
    this.born.setXYZW(i, shared.time.value, Math.random(), Math.random(), strength);
    this.at.needsUpdate = this.born.needsUpdate = true;
  }
}
