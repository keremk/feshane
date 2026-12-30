// The high pass downstream. A few birds bank and glide above the rooftops
// at first light, giving the long lens a nearer plane of motion.
import * as T from 'three';
import { ball, Build, skin, type V3 } from '../render/kit.ts';
import { finish, shared } from '../render/materials.ts';
import type { Context } from '../world.ts';

export function gulls(c: Context) {
  const b = new Build('Gulls'), white = finish.plain;
  b.add(ball(1, 10, 6), white, { scale: [.078, .077, .212] });
  b.add(ball(1, 8, 5), white, { at: [0, .044, .183], scale: [.053, .056, .089] });
  b.bar([0, .044, .244], [0, .033, .327], .017, white, {}, 5, .006);
  b.add(skin([[[-.064, 0, -.096], [.064, 0, -.096]], [[-.117, .005, -.321], [.117, .005, -.321]]]), white);
  for (const s of [-1, 1]) {
    const wing: V3[][] = [];
    // Span, camber, leading edge and trailing edge.
    for (const [x, y, a, z] of [[.038, .017, .11, -.141], [.212, .061, .082, -.18], [.367, .086, .133, -.118],
      [.465, .073, .09, -.113], [.566, .044, .006, -.119], [.655, .039, -.14, -.155]]) {
      wing.push([[s * x, y, a], [s * x, y + .013, a * .72 + z * .28], [s * x, y - .011, z]]);
    }
    b.add(skin(wing), white);
  }
  const geo = b.geometries()[0][1];
  const mat = new T.ShaderMaterial({
    uniforms: { time: shared.time, key: c.air.uKeyCol, amb: c.air.uAmb, sun: c.air.uKeyDir },
    side: T.DoubleSide,
    vertexShader: `
      uniform float time;
      varying vec3 n;
      varying float span;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        float i=float(gl_InstanceID);
        float a=time*(.148+i*.0034)+.94*i+sin(i*7.38)*.17;
        float flap=time*(15.7+sin(i*53.)*2.15)+i*4.32;
        float beating=smoothstep(-.26,.59,sin(time*.8+i*14.1));
        vec3 p=position;
        n=normal;span=abs(p.x);
        float s=sign(p.x);
        float arm=.57*beating*sin(flap)*s;
        float wrist=.53*beating*sin(flap-.95)*s;
        if(span>.37){
          p.xy=turn(wrist)*(p.xy-vec2(s*.37,.086))+vec2(s*.37,.086);
          n.xy=turn(wrist)*n.xy;
        }
        if(span>.08){
          p.xy=turn(arm)*(p.xy-vec2(s*.08,.027))+vec2(s*.08,.027);
          n.xy=turn(arm)*n.xy;
        }
        float bank=.175+sin(a*4.31+i)*.235;
        p.xy=turn(bank)*p.xy;n.xy=turn(bank)*n.xy;
        p.y-=beating*sin(flap)*.026;
        p.xz=turn(a)*p.xz;n.xz=turn(a)*n.xz;
        p+=vec3(cos(a)*(57.+i),sin(a*2.33+i)*2.8+1.17*i,sin(a)*(57.+i));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform vec3 key,amb,sun;
      varying float span;
      varying vec3 n;
      void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 l=amb*(.29+N.y*.14)+key*(.06+.54*max(dot(N,sun),0.));
        gl_FragColor=vec4(l*mix(.83,.085,smoothstep(.43,.58,span)),1.);
      }`,
  });
  const flock = new T.InstancedMesh(geo, mat, 7);
  flock.position.set(-646, 38.1, 265);
  flock.boundingSphere = new T.Sphere(new T.Vector3(), 68);
  flock.name = b.name;
  c.views.push(eye => { flock.visible = !!eye && c.air.uAmb.value.g > .054; });
  return flock;
}
