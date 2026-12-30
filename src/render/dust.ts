// The haze gives a shaft its shape. Dry fibres moving slowly through
// the shaft provide a scale cue, especially at the short focus distances.
import * as T from 'three';
import { random } from './kit.ts';
import { shared } from './materials.ts';
import { north, northLight } from './northlight.ts';
import type { Lamps } from './lamps.ts';

export function fibres(lamps: Lamps) {
  const r = random(1881), points: number[] = [], seed: number[] = [];
  const scatter = (count: number, x: number, z: number, w: number, d: number, h: number) => {
    for (let k = 0; k < count; ++k) {
      points.push(x + w * (r() - .5), .21 + h * r(), z + d * (r() - .5));
      seed.push(r(), r(), r());
    }
  };
  scatter(12700, 0, -31, 68, 60, 5.14);
  scatter(5800, 0, -13.6, 25, 25, 4.5);
  scatter(400, 6.46, -10.26, 3.78, 4.8, 2.67);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('seed', new T.Float32BufferAttribute(seed, 3));
  const height = { value: 900 };
  const shader = new T.ShaderMaterial({
    uniforms: { ...north, ...lamps.air, uTime: shared.time, height },
    vertexShader: `
      ${northLight}
      uniform vec4 uLampPos[12],uLampCol[12];
      uniform float uTime,height;
      attribute vec3 seed;
      varying vec3 energy;
      void main(){
        float a=uTime*(.23+seed.x*.26)+seed.y*93.;
        vec3 p=position+vec3(.17*sin(a),.143*cos(a*.71),.12*sin(.37*a+position.y*1.72));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float d=-v.z;
        gl_PointSize=1.;
        energy=vec3(0.);
        if(d>22.||d<.27||abs(gl_Position.x)>d||abs(gl_Position.y)>d)return;
        float sun=fromRoof(p,0.,0.);
        vec3 E=uNorthCol*sun*.39;
        for(int i=0;i<12;i++){
          if(uLampPos[i].w==0.||uLampCol[i].w==0.)continue;
          vec3 q=uLampPos[i].xyz-p;
          float d2=dot(q,q);
          E+=uLampCol[i].rgb*uLampCol[i].w*max(0.,1.-d2*.09)/(.56+d2);
        }
        // Limit energy to the projected cross-section of each fibre.
        float px=height*projectionMatrix[1][1]*(.00039+.0014*seed.z*seed.z)/d;
        float size=clamp(px+1.3,1.67,4.2);
        float glint=pow(.5+.5*cos(a*3.47+seed.z*5.),2.);
        float fade=smoothstep(.35,1.1,d)*(1.-smoothstep(12.,22.,d));
        gl_PointSize=size;
        energy=min(vec3(1.7),E)*min(.55,px*px/(size*size))*fade*(.033+.21*glint);
      }`,
    fragmentShader: `
      varying vec3 energy;
      void main(){
        vec2 d=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(energy*max(0.,1.-dot(d,d)),1.);
      }`,
    blending: T.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const dust = new T.Points(g, shader);
  dust.name = 'Cotton fibres in the light';
  dust.onBeforeRender = renderer => { height.value = renderer.getRenderTarget()?.height ?? 900; };
  dust.renderOrder = 5;
  return dust;
}
