// A small volume of flame just above the vented iron drum. It can be
// photographed from above or through the smoke without turning a card.
import * as T from 'three';
import { shared } from './materials.ts';
import { random } from './kit.ts';

export function brazierFire(noise: T.Texture) {
  const uniforms = { noiseMap: { value: noise }, time: shared.time, wind: shared.wind };
  const additive = { uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const glow = new T.Mesh(new T.BoxGeometry(.54, .324, .54), new T.ShaderMaterial({
    ...additive,
    vertexShader: `
      varying vec3 local,eye;
      void main(){
        local=position; eye=cameraPosition-modelMatrix[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform float time;
      uniform vec2 wind;
      varying vec3 local,eye;
      void main(){
        vec3 ray=normalize(local-eye);
        vec3 ends=(sign(ray)*vec3(.27,.162,.27)-local)/(ray+1.e-7);
        float stepSize=min(ends.x,min(ends.y,ends.z))/19.;
        // The iron lip can hide part of a low flame from a seated observer.
        float lip=-.117;
        float rim=(lip-local.y)/(ray.y+1.e-7);
        float radius=length(local.xz+ray.xz*rim);
        if(eye.y<lip && ray.y>0. && radius<.274) discard;
        vec3 light=vec3(0.);
        for(int i=0;i<19;++i){
          vec3 q=local+ray*(float(i)+.5)*stepSize;
          if(q.y<lip && (eye.y<lip || radius>.266))continue;
          float y=q.y+.162;
          vec2 xy=q.xz-wind*y*y*.96;
          float up=y-time*.51;
          vec3 vortex=texture2D(noiseMap,xy*.51+vec2(.12,.39)*up).rgb-.5;
          xy+=vortex.xy*(.035+y*.27);
          vec3 tongue=texture2D(noiseMap,xy*.86+vec2(-.52,.23)*up+vortex.z*.059).rgb;
          float n=dot(tongue,vec3(.32,.23,.12))+.33*(.5+vortex.z);
          float t=n-.27-length(xy)*1.32-y*1.59;
          float f=smoothstep(.02,.23,t)*(1.-smoothstep(.206,.316,y));
          vec3 heat=vec3(2.6,.30,.015)+vec3(2.1,1.42,.19)*smoothstep(.18,.37,t);
          light+=heat*f*f;
        }
        gl_FragColor=vec4(light*stepSize*13.,1.);
      }`,
  }));
  glow.name = 'Above the coals';
  glow.renderOrder = 10;
  // A few motes carried up by the draught. The streak length follows
  // velocity and each one cools to black on its own cycle.
  const r = random(140), sparks = new T.InstancedBufferGeometry();
  sparks.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  sparks.setIndex([0, 1, 2, 0, 2, 3]);
  sparks.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: 4 * 13 }, r), 4));
  sparks.instanceCount = 13;
  sparks.boundingSphere = new T.Sphere(new T.Vector3(0, .35, 0), 1.65);
  const cinders = new T.Mesh(sparks, new T.ShaderMaterial({
    ...additive,
    vertexShader: `
      uniform float time;
      uniform vec2 wind;
      attribute vec4 seed;
      varying float fuel;
      void main(){
        float t=fract(seed.x+time*(.17+.28*seed.y))*3.;
        float age=min(1.,t);
        vec2 lateral=(seed.zw-.5)*.27+wind*.21*age*age
          +.04*age*vec2(sin(seed.z*51.+age*15.),cos(seed.x*37.+age*16.));
        vec3 p=vec3(lateral.x,-.16+age*(.37+seed.x*.72),lateral.y);
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=position.xy*vec2(.0018+.0016*seed.z,.006+.016*(1.-age));
        fuel=(1.-age)*smoothstep(0.,.04,age)*(.78+.22*sin(t*53.));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying float fuel;
      void main(){gl_FragColor=vec4(vec3(4.,.23+.82*fuel,.09)*fuel,1.);}`,
  }));
  cinders.renderOrder = 11;
  glow.add(cinders);
  return glow;
}
