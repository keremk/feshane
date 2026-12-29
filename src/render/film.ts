// From light to film: occlusion, air, glare of lamps in the lens, and the response of the print.
import * as T from 'three';
import air from '../shaders/air.glsl?raw';
import { shared } from './materials.ts';
import type { Lamps } from './lamps.ts';

const vertexShader = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const half = (w: number, h: number, o: T.RenderTargetOptions = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
const levels = 6;
export interface Look {
  exposure: number;
  // Focal length in millimetres on Super 35
  lens: number;
  grain: number;
  bars: number;
  warmth: number;
  contrast: number;
  saturation: number;
}
export class Film {
  readonly look: Look = { exposure: 1, lens: 27, grain: 0.6, bars: 0, warmth: 0, contrast: 1, saturation: 1 };
  scene!: T.WebGLRenderTarget;
  private ao!: T.WebGLRenderTarget;
  private ao2!: T.WebGLRenderTarget;
  private fog!: T.WebGLRenderTarget;
  private fog2!: T.WebGLRenderTarget;
  private full!: T.WebGLRenderTarget;
  private down: T.WebGLRenderTarget[] = [];
  private up: T.WebGLRenderTarget[] = [];
  private quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  private flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private frame = 0;
  private gl: T.WebGLRenderer;
  private mats: Record<string, T.ShaderMaterial>;
  readonly airUniforms: Record<string, T.IUniform>;
  size = new T.Vector2();

  constructor(gl: T.WebGLRenderer, lamps: Lamps, noise: T.Texture) {
    this.gl = gl;
    this.quad.frustumCulled = false;
    this.airUniforms = {
      tDepth: { value: null },
      uNoise: { value: noise },
      tMoon: { value: null },
      uInvProj: { value: new T.Matrix4() },
      uInvView: { value: new T.Matrix4() },
      uMoonMat: { value: new T.Matrix4() },
      uEye: { value: new T.Vector3() },
      uKeyDir: { value: new T.Vector3(0, 1, 0) },
      uKeyCol: { value: new T.Color() },
      uAmb: { value: new T.Color() },
      uFog: { value: 0.003 },
      uMist: { value: 0.03 },
      uDust: { value: 0.0036 },
      uFrame: { value: 0 },
      uTime: shared.time,
      uWind2: shared.wind,
      uHallMin: shared.hallMin,
      uHallMax: shared.hallMax,
      uSpotPos: { value: [new T.Vector4(), new T.Vector4()] },
      uSpotDir: { value: [new T.Vector4(), new T.Vector4()] },
      uSpotCol: { value: [new T.Vector4(), new T.Vector4()] },
      ...lamps.air,
    };
    const pass = (fragmentShader: string, uniforms: Record<string, T.IUniform> = {}) => new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    this.mats = {
      ao: pass(
        `varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 uInvProj;uniform vec2 px;uniform float uFrame,uTan;
        vec3 at(vec2 u){float z=texture2D(tDepth,u).r;vec4 v=uInvProj*vec4(u*2.-1.,z*2.-1.,1.);return v.xyz/v.w;}
        void main(){float z=texture2D(tDepth,vUv).r;if(z>=.9999){gl_FragColor=vec4(1.);return;}
          vec3 p=at(vUv);vec3 l=at(vUv-vec2(px.x,0)),r=at(vUv+vec2(px.x,0)),d=at(vUv-vec2(0,px.y)),u=at(vUv+vec2(0,px.y));
          vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p;vec3 n=normalize(cross(dx,dy));
          float R=.75,scr=R/(-p.z*uTan)*.5;scr=min(scr,.16);
          // A 4 by 4 pattern: the box blur after it, 8 wide, cancels it exactly
          vec2 c4=mod(floor(gl_FragCoord.xy),4.);float ig=(mod(c4.x*5.+c4.y*2.+mod(c4.x+c4.y,2.)*8.,16.)+.5)/16.,ir=(mod(c4.x*3.+c4.y*4.+1.,16.)+.5)/16.;
          float o=0.;const int S=3,K=5;
          for(int s=0;s<S;s++){float a=(float(s)+ig)*3.14159/float(S);vec2 dir=vec2(cos(a),sin(a));
            for(int g=-1;g<=1;g+=2){float hz=0.;
              for(int k=1;k<=K;k++){float f=(float(k)-fract(ir+float(k)*.38))/float(K);vec2 q=vUv+dir*float(g)*scr*f*f*vec2(px.x/px.y,1.);
                vec3 e=at(q)-p;float len=length(e);float h=dot(e/len,n)-.11;hz=max(hz,h*smoothstep(R*1.6,R*.2,len));}
              o+=hz;}}
          gl_FragColor=vec4(clamp(1.-o/float(S*2)*1.35,0.,1.));}`,
        { tDepth: { value: null }, uInvProj: this.airUniforms.uInvProj, px: { value: new T.Vector2() }, uFrame: this.airUniforms.uFrame, uTan: { value: 1 } },
      ),
      air: pass(air, this.airUniforms),
      // Blur that stops at edges
      soft: pass(
        `varying vec2 vUv;uniform sampler2D t,tDepth;uniform vec2 dir;uniform vec2 nf;uniform float box;
        float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
        void main(){float c=lin(texture2D(tDepth,vUv).r);
          if(box>.5){vec4 q=texture2D(t,vUv)*.001;float W=.001;for(int i=-4;i<4;i++){vec2 u=vUv+dir*float(i);float d=lin(texture2D(tDepth,u).r),k=exp(-abs(d-c)/(c*.03+.04));q+=texture2D(t,u)*k;W+=k;}gl_FragColor=q/W;return;}
          vec4 s=texture2D(t,vUv)*.24;float w=.24;
          for(int i=1;i<=3;i++)for(int g=-1;g<=1;g+=2){vec2 u=vUv+dir*float(i*g);float d=lin(texture2D(tDepth,u).r);float k=exp(-float(i*i)*.16)*.2*exp(-abs(d-c)/(c*.04+.05));s+=texture2D(t,u)*k;w+=k;}
          gl_FragColor=s/w;}`,
        { t: { value: null }, tDepth: { value: null }, dir: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, box: { value: 0 } },
      ),
      mix: pass(
        `varying vec2 vUv;uniform sampler2D tScene,tAo,tFog,tDepth;uniform vec2 nf,hs;
        float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
        void main(){vec3 c=texture2D(tScene,vUv).rgb;c=all(lessThan(abs(c),vec3(1e4)))?clamp(c,0.,400.):vec3(0.);
          // the air was drawn at half size: take it from the neighbours at the same distance, so thin ropes stay whole
          float d=lin(texture2D(tDepth,vUv).r),W=0.,a=0.;vec4 f=vec4(0.);vec2 g=vUv*hs-.5,b=floor(g),m=g-b;
          for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y),u=(b+o+.5)/hs;float e=lin(texture2D(tDepth,u).r);
            float w=(x==0?1.-m.x:m.x)*(y==0?1.-m.y:m.y)+.02;w/=.004+abs(e-d)/min(e,d);f+=texture2D(tFog,u)*w;a+=texture2D(tAo,u).r*w;W+=w;}
          f/=W;a/=W;
          float l=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,smoothstep(1.,4.,l));
          gl_FragColor=vec4(c*f.a+f.rgb,1.);}`,
        { tScene: { value: null }, tAo: { value: null }, tFog: { value: null }, tDepth: { value: null }, nf: { value: new T.Vector2() }, hs: { value: new T.Vector2() } },
      ),
      down: pass(
        `varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
        vec3 g(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}
        void main(){vec3 a=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1));
          vec3 b=g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)),c=g(vec2(0,-2))+g(vec2(0,2))+g(vec2(-2,0))+g(vec2(2,0));
          gl_FragColor=vec4(a*.125+b*.03125+c*.0625+g(vec2(0))*.125,1.);}`,
        { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } },
      ),
      up: pass(
        `varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px;uniform float k;
        void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture2D(t,vUv+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);
          gl_FragColor=vec4(texture2D(b,vUv).rgb+s/16.*k,1.);}`,
        { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } },
      ),
      print: pass(
        `varying vec2 vUv;uniform sampler2D t,tGlare;uniform vec2 res;uniform float uExposure,uGrain,uTime,uBars,uWarm,uContrast,uSat,uGlare;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        // AgX, after Troy Sobotka; fit by Benjamin Wrensch
        vec3 curve(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;}
        vec3 agx(vec3 c){
          c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;
          c=clamp(log2(max(c,1e-10)),-12.47393,4.026069);c=(c+12.47393)/(4.026069+12.47393);c=curve(c);
          float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.12*uContrast));c=l+(c-l)*1.14*uSat;
          c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;
          return pow(max(c,0.),vec3(2.2));}
        void main(){vec2 u=vUv;vec2 q=u-.5;float r2=dot(q*vec2(res.x/res.y,1.),q*vec2(res.x/res.y,1.));
          // a trace of lateral colour, as in an old lens
          vec2 ca=q*r2*.0035;
          vec3 c=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b);
          vec3 g=texture2D(tGlare,u).rgb;
          c=mix(c,g,uGlare);c+=g*vec3(1.,.36,.12)*.014;
          c*=uExposure*vec3(1.+uWarm*.10,1.,1.-uWarm*.12);
          c*=mix(1.,.62,smoothstep(.18,.95,r2));
          c=agx(c);
          // shadows lean to blue-green, highlights to amber
          float l=dot(c,vec3(.3,.6,.1));c=mix(c,c*vec3(.90,1.01,1.12),(1.-smoothstep(0.,.30,l))*.55);c=mix(c,c*vec3(1.04,1.,.93),smoothstep(.25,.9,l)*.5);
          vec3 s=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
          float n=h(floor(vUv*res)+fract(uTime*7.13)*91.7)+h(floor(vUv*res*.5)+fract(uTime*5.7)*37.)-1.;
          s+=n*.026*uGrain*(1.-.6*smoothstep(.2,.9,l));
          if(uBars>0.){float a=res.x/res.y/2.39,b=(1.-min(a,1.))*.5;s*=step(b,vUv.y)*step(vUv.y,1.-b);}
          gl_FragColor=vec4(s,1.);}`,
        {
          t: { value: null }, tGlare: { value: null }, res: { value: new T.Vector2() }, uExposure: { value: 1 }, uGrain: { value: 1 }, uTime: shared.time, uBars: { value: 0 },
          uWarm: { value: 0 }, uContrast: { value: 1 }, uSat: { value: 1 }, uGlare: { value: 0.07 },
        },
      ),
    };
    this.resize(4, 4);
  }
  resize(w: number, h: number) {
    if (this.size.x === w && this.size.y === h) return;
    this.size.set(w, h);
    for (const t of [this.scene, this.ao, this.ao2, this.fog, this.fog2, this.full, ...this.down, ...this.up]) t?.dispose();
    this.scene?.depthTexture?.dispose();
    const depth = new T.DepthTexture(w, h, T.UnsignedIntType);
    this.scene = half(w, h, { depthBuffer: true, samples: 4, depthTexture: depth });
    this.ao = half(w / 2, h / 2, { type: T.UnsignedByteType });
    this.ao2 = this.ao.clone();
    this.fog = half(w / 2, h / 2);
    this.fog2 = this.fog.clone();
    this.full = half(w, h);
    this.down = [];
    this.up = [];
    for (let i = 1; i <= levels; ++i) this.down.push(half(w >> i, h >> i));
    for (let i = 1; i < levels; ++i) this.up.push(half(w >> i, h >> i));
  }
  private run(name: string, to: T.WebGLRenderTarget | null) {
    this.quad.material = this.mats[name];
    this.gl.setRenderTarget(to);
    this.gl.render(this.quad, this.flat);
  }
  // Draws the finished picture to "to" (the screen when null)
  develop(camera: T.PerspectiveCamera, key: T.DirectionalLight, to: T.WebGLRenderTarget | null = null, screen?: T.Vector2) {
    const { mats: m, airUniforms: a, size } = this,
      d = this.scene.depthTexture!,
      set = (name: string, v: Record<string, unknown>) => {
        for (const k in v) m[name].uniforms[k].value = v[k];
      };
    this.frame = (this.frame + 1) % 64;
    a.uFrame.value = this.frame;
    a.tDepth.value = d;
    a.uInvProj.value.copy(camera.projectionMatrixInverse);
    a.uInvView.value.copy(camera.matrixWorld);
    a.uEye.value.setFromMatrixPosition(camera.matrixWorld);
    a.tMoon.value = key.shadow.map?.texture ?? null;
    a.uMoonMat.value.copy(key.shadow.matrix);
    const hw = size.x >> 1,
      hh = size.y >> 1,
      nf = new T.Vector2(camera.near, camera.far);
    set('ao', { tDepth: d, uTan: Math.tan((camera.fov * Math.PI) / 360) });
    m.ao.uniforms.px.value.set(1 / size.x, 1 / size.y);
    this.run('ao', this.ao);
    set('soft', { t: this.ao.texture, tDepth: d, nf, box: 1 });
    m.soft.uniforms.dir.value.set(1 / hw, 0);
    this.run('soft', this.ao2);
    set('soft', { t: this.ao2.texture });
    m.soft.uniforms.dir.value.set(0, 1 / hh);
    this.run('soft', this.ao);
    this.run('air', this.fog);
    set('soft', { t: this.fog.texture, box: 0 });
    m.soft.uniforms.dir.value.set(1 / hw, 0);
    this.run('soft', this.fog2);
    set('soft', { t: this.fog2.texture });
    m.soft.uniforms.dir.value.set(0, 1 / hh);
    this.run('soft', this.fog);
    set('mix', { tScene: this.scene.texture, tAo: this.ao.texture, tFog: this.fog.texture, tDepth: d, nf });
    m.mix.uniforms.hs.value.set(hw, hh);
    this.run('mix', this.full);
    let from = this.full;
    this.down.forEach((t, i) => {
      set('down', { t: from.texture, first: i ? 0 : 1 });
      m.down.uniforms.px.value.set(1 / from.width, 1 / from.height);
      this.run('down', t);
      from = t;
    });
    for (let i = levels - 2; i >= 0; --i) {
      set('up', { t: from.texture, b: this.down[i].texture, k: 0.92 });
      m.up.uniforms.px.value.set(1 / from.width, 1 / from.height);
      this.run('up', this.up[i]);
      from = this.up[i];
    }
    const l = this.look;
    // the glare of all levels added is brighter than the picture by their number
    set('print', { t: this.full.texture, tGlare: from.texture, uExposure: l.exposure, uGrain: l.grain, uBars: l.bars, uWarm: l.warmth, uContrast: l.contrast, uSat: l.saturation, uGlare: 0.028 });
    m.print.uniforms.res.value.copy(screen ?? size);
    this.run('print', to);
  }
}
