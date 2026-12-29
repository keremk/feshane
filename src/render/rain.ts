// Falling rain around the camera, lit by the sky and by the lamps it passes.
import * as T from 'three';
import { shared } from './materials.ts';
import type { Lamps } from './lamps.ts';

export class Rain {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  // Places under a roof: x0, x1, z0, z1
  readonly roofs = Array.from({ length: 6 }, () => new T.Vector4(1, 0, 1, 0));
  constructor(lamps: Lamps, amb: T.IUniform, key: T.IUniform) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const n = 9000,
      seed = new Float32Array(n * 4).map(() => Math.random());
    g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4));
    g.instanceCount = n;
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...lamps.air, uTime: shared.time, uRain: shared.rain, uWind: shared.wind, uAmb: amb, uKeyCol: key, uRoof: { value: this.roofs } },
        vertexShader: `attribute vec4 seed;uniform float uTime,uRain;uniform vec2 uWind;uniform vec3 uAmb,uKeyCol;uniform vec4 uLampPos[12],uLampCol[12],uRoof[6];varying vec3 vC;varying vec2 vQ;
        void main(){
          vec3 B=vec3(30.,16.,30.);float sp=7.5+seed.w*2.5;
          vec3 v=vec3(uWind.x*1.4,-sp,uWind.y*1.4);
          vec3 p=seed.xyz*B+v*uTime*vec3(1.,1.,1.);
          p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition;
          vec3 up=normalize(v),toEye=normalize(cameraPosition-p),side=normalize(cross(up,toEye));
          float d=distance(p,cameraPosition);
          float w=max(.0011,d*.00042);
          vec3 q=p+side*position.x*w-up*position.y*(.16+.16*seed.w);
          vec3 c=uAmb*1.5+uKeyCol*.18;
          for(int i=0;i<12;i++){if(uLampPos[i].w>.5)continue;vec3 l=uLampPos[i].xyz-p;c+=uLampCol[i].rgb*uLampCol[i].w/(dot(l,l)+.15)*.33;}
          float keep=step(seed.w*.97+.03*seed.x,uRain)*step(-1.2,p.y)*smoothstep(.35,1.2,d)*smoothstep(15.,9.,d);
          for(int i=0;i<6;i++){vec4 r=uRoof[i];if(p.x>r.x&&p.x<r.y&&p.z>r.z&&p.z<r.w)keep=0.;}
          vC=c*keep*.30*(.0011/w+.12);vQ=position.xy;
          gl_Position=keep>0.?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);
        }`,
        fragmentShader: 'varying vec3 vC;varying vec2 vQ;void main(){float a=(1.-abs(vQ.x))*smoothstep(0.,.2,vQ.y)*smoothstep(1.,.5,vQ.y);gl_FragColor=vec4(vC*a,1.);}',
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }
  roof(i: number, x0: number, x1: number, z0: number, z1: number) {
    this.roofs[i].set(x0, x1, z0, z1);
  }
  tick() {
    this.mesh.visible = shared.rain.value > 0.03;
  }
}
