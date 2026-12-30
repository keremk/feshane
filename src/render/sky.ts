import * as T from 'three';
import noise from '../shaders/noise.glsl?raw';
import sky from '../shaders/sky.glsl?raw';
import { moment, starDirection, stars, type Moment } from './astronomy.ts';
import { random } from './kit.ts';

export interface Weather {
  cloud: number;
  rain: number;
  wind: number;
  from: number;
  haze: number;
  wet: number;
}
export class Sky {
  readonly uniforms = {
    uNoise: { value: null as T.Texture | null },
    uSunDir: { value: new T.Vector3(0, -1, 0) },
    uMoonDir: { value: new T.Vector3(0, 1, 0) },
    uMoonCol: { value: new T.Color(0.80, 0.88, 1) },
    uSunAlt: { value: -40 },
    uMoonAlt: { value: 30 },
    uMoonLit: { value: 0.5 },
    uCloud: { value: 0.6 },
    uHaze: { value: 0.6 },
    uDrift: { value: new T.Vector2() },
  };
  readonly group = new T.Group();
  now!: Moment;
  private points: T.Points;
  private catalog: [number, number, number, number][];
  private moon: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private dome: T.Mesh;
  private pmrem: T.PMREMGenerator;
  private panorama = new T.WebGLRenderTarget(1024, 512, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping });
  private skyQuad: T.Mesh;
  private flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private env?: T.WebGLRenderTarget;
  private gl: T.WebGLRenderer;

  constructor(gl: T.WebGLRenderer) {
    this.gl = gl;
    this.pmrem = new T.PMREMGenerator(gl);
    this.uniforms.uNoise.value = noiseTexture(gl);
    this.dome = new T.Mesh(
      new T.SphereGeometry(6000, 48, 24),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
        fragmentShader: `varying vec3 vD;${sky} void main(){gl_FragColor=vec4(skyLight(normalize(vD),true),1.);}`,
        side: T.BackSide,
        depthWrite: false,
      }),
    );
    this.dome.frustumCulled = false;
    // last of all that is solid: only what nothing hides is worked out
    this.dome.renderOrder = 9;
    this.dome.layers.enable(1);
    const r = random(1920);
    this.catalog = [...stars];
    for (let i = 0; i < 2600; ++i) this.catalog.push([r() * 24, (Math.asin(r() * 2 - 1) * 180) / Math.PI, 3.6 + 2.6 * Math.pow(r(), 0.55), r()]);
    const g = new T.BufferGeometry(),
      n = this.catalog.length;
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('info', new T.BufferAttribute(new Float32Array(this.catalog.flatMap((q) => [q[2], q[3]])), 2));
    this.points = new T.Points(
      g,
      new T.ShaderMaterial({
        uniforms: { ...this.uniforms, uTime: { value: 0 }, uPx: { value: 1 } },
        vertexShader: `attribute vec2 info;varying vec3 vC;uniform float uTime,uPx;${sky}
        void main(){vec3 d=position;float m=info.x;
          float k=clouds(d).x,ext=smoothstep(.0,.35,d.y);
          float tw=.8+.2*sin(uTime*(3.+info.y*5.)+m*40.);
          float br=pow(2.512,-m)*2.2*tw*ext*(1.-k)*(1.-smoothstep(-14.,-5.,uSunAlt));
          float moon=max(sin(uMoonAlt*.01745),0.)*uMoonLit;br*=mix(1.,.45,moon);
          vC=mix(vec3(.72,.84,1.),vec3(1.,.72,.45),info.y)*min(br*1.6+.0,3.);
          vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d*100.,1.);gl_Position=d.y<0.?vec4(2.,2.,2.,1.):p.xyww;
          gl_PointSize=uPx*clamp(3.1-m*.42,1.15,3.6);}`,
        fragmentShader: 'varying vec3 vC;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(p));gl_FragColor=vec4(vC*a,1.);}',
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = -9;
    this.moon = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        uniforms: { ...this.uniforms, uTilt: { value: 0 } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*(modelMatrix*vec4(position,1.)).xyz,1.);gl_Position=c.xyww;}',
        fragmentShader: `varying vec2 vUv;uniform float uTilt;${sky}
        void main(){vec2 p=(vUv-.5)*2.;float r=length(p);if(r>1.)discard;
          vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));float ph=acos(clamp(1.-2.*uMoonLit,-1.,1.));
          vec3 l=vec3(cos(uTilt)*sin(ph),sin(uTilt)*sin(ph),-cos(ph));
          float mu=max(0.,dot(n,l));
          float lit=smoothstep(-.03,.12,dot(n,l))*(.55+.9*mu/(mu+n.z+.04));
          float sea=texture2D(uNoise,p*.17+.21).r*.7+texture2D(uNoise,p*.5+.6).g*.3;
          vec3 c=mix(vec3(.61,.63,.66),vec3(1.,.96,.89),smoothstep(.40,.62,sea))*lit;
          vec2 k=clouds(uMoonDir);
          float a=1.-smoothstep(.934,1.,r);
          float light=exp(-5.4*k.x*k.y)*smoothstep(-2.,1.,uMoonAlt);
          gl_FragColor=vec4(c*light*5.6*mix(vec3(1.,.62,.34),vec3(1.),smoothstep(1.,16.,uMoonAlt)),a);}`,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.moon.frustumCulled = false;
    this.moon.renderOrder = -8;
    this.moon.layers.enable(1);
    this.group.add(this.dome, this.points, this.moon);
    // Keep both the sky and its filtered reflection map alive across weather
    // and clock changes. The reflection map includes the ground hemisphere.
    this.skyQuad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `varying vec2 vUv;${sky} void main(){
          vec2 a=(vUv-.5)*vec2(6.2831853,3.14159265);
          vec3 d=vec3(cos(a.x)*cos(a.y),sin(a.y),sin(a.x)*cos(a.y));
          vec3 up=skyLight(normalize(vec3(d.x,max(d.y,.03),d.z)),true);
          vec3 gr=skyLight(vec3(0.,1.,0.),true)*vec3(.20,.17,.13);
          gl_FragColor=vec4(mix(gr,min(up,vec3(9.)),smoothstep(-.08,.04,d.y)),1.);}`,
        depthTest: false, depthWrite: false,
      }),
    );
    this.skyQuad.frustumCulled = false;
  }
  set(day: number, hour: number) {
    const m = (this.now = moment(day, hour)),
      u = this.uniforms;
    u.uSunDir.value.set(...m.sun);
    u.uMoonDir.value.set(...m.moon);
    u.uSunAlt.value = m.sunAlt;
    u.uMoonAlt.value = m.moonAlt;
    u.uMoonLit.value = m.moonLit;
    const pos = this.points.geometry.attributes.position as T.BufferAttribute;
    this.catalog.forEach((q, i) => pos.setXYZ(i, ...starDirection(q[0], q[1], m.sidereal)));
    pos.needsUpdate = true;
    this.moon.position.set(...m.moon).multiplyScalar(1000);
    this.moon.scale.setScalar(1000 * 2 * Math.tan(0.0051));
    this.moon.lookAt(0, 0, 0);
    // The lit limb looks at the sun
    const away = u.uSunDir.value.clone().applyQuaternion(this.moon.quaternion.clone().invert());
    this.moon.material.uniforms.uTilt.value = Math.atan2(away.y, away.x);
  }
  environment() {
    const before = this.gl.getRenderTarget();
    this.gl.setRenderTarget(this.panorama);
    this.gl.render(this.skyQuad, this.flat);
    this.gl.setRenderTarget(before);
    this.env = this.pmrem.fromEquirectangular(this.panorama.texture, this.env);
    return this.env.texture;
  }
  tick(time: number, dt: number, wind: number, px: number) {
    const m = this.points.material as T.ShaderMaterial;
    m.uniforms.uTime.value = time;
    m.uniforms.uPx.value = px;
    this.uniforms.uDrift.value.x += dt * 0.00016 * (1 + wind);
    this.uniforms.uDrift.value.y += dt * 0.00007 * (1 + wind);
  }
}
export function noiseTexture(gl: T.WebGLRenderer) {
  const to = new T.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }),
    mesh = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `varying vec2 vUv;${noise}
        void main(){vec2 u=vUv;float w=fbm(u*4.,vec2(4),4);
        float a=fbm(u*6.+w*1.6,vec2(6),7),b=fbm(u*9.+5.+w,vec2(9),6);
        gl_FragColor=vec4(smoothstep(.18,.82,a),smoothstep(.18,.82,b),fbm(u*32.,vec2(32),4),h21(gl_FragCoord.xy));}`,
      }),
    );
  mesh.frustumCulled = false;
  gl.setRenderTarget(to);
  gl.render(mesh, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  gl.setRenderTarget(null);
  return to.texture;
}
