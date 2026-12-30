// From light to film: occlusion, air, glare of lamps in the lens, and the response of the print.
import * as T from 'three';
import air from '../shaders/air.glsl?raw';
import focus from '../shaders/focus.glsl?raw';
import { shared } from './materials.ts';
import { north, northLight } from './northlight.ts';
import type { Lamps } from './lamps.ts';

const vertexShader = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const half = (w: number, h: number, o: T.RenderTargetOptions = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
const levels = 6;
export interface Look {
  exposure: number;
  // Focal length in millimetres on Super 35
  lens: number;
  // Focal plane in metres and lens f-number. Zero aperture keeps a deep field.
  focus: number;
  aperture: number;
  grain: number;
  bars: number;
  warmth: number;
  contrast: number;
  saturation: number;
}
export class Film {
  readonly look: Look = { exposure: 1, lens: 27, focus: 8, aperture: 0, grain: 0.4, bars: 0, warmth: 0, contrast: 1, saturation: 1 };
  scene!: T.WebGLRenderTarget;
  private ao!: T.WebGLRenderTarget;
  private ao2!: T.WebGLRenderTarget;
  private fog!: T.WebGLRenderTarget;
  private fog2!: T.WebGLRenderTarget;
  private full!: T.WebGLRenderTarget;
  private lensReady = false;
  private spot = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  // The picture so far and the one before it, at the size of the screen
  private past!: [T.WebGLRenderTarget, T.WebGLRenderTarget];
  private flip = 0;
  private fresh = true;
  private before = new T.Matrix4();
  // Avniye moves independently of the bank. Retain its rigid transform
  // as well as the camera's to keep the rigging stable in a tracking shot.
  readonly launch = new T.Matrix4();
  private launchLocal = new T.Matrix4();
  private launchBefore = new T.Matrix4();
  private jitter = new T.Vector2();
  // Samples accumulated within one exposure. Zero in the live view.
  gathered = 0;
  samples = 32;
  out = new T.Vector2();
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
      uDust: { value: 0.0026 },
      uFrame: { value: 0 },
      uTime: shared.time,
      uWind2: shared.wind,
      uHallMin: shared.hallMin,
      uHallMax: shared.hallMax,
      uSpotPos: { value: [new T.Vector4(), new T.Vector4()] },
      uSpotDir: { value: [new T.Vector4(), new T.Vector4()] },
      uSpotCol: { value: [new T.Vector4(), new T.Vector4()] },
      ...lamps.air,
      ...north,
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
          ig=fract(ig+uFrame*.61803);ir=fract(ir+uFrame*.7549);
          float o=0.;const int S=3,K=5;
          for(int s=0;s<S;s++){float a=(float(s)+ig)*3.14159/float(S);vec2 dir=vec2(cos(a),sin(a));
            for(int g=-1;g<=1;g+=2){float hz=0.;
              for(int k=1;k<=K;k++){float f=(float(k)-fract(ir+float(k)*.38))/float(K);vec2 q=vUv+dir*float(g)*scr*f*f*vec2(px.x/px.y,1.);
                vec3 e=at(q)-p;float len=length(e);float h=dot(e/len,n)-.11;hz=max(hz,h*smoothstep(R*1.6,R*.2,len));}
              o+=hz;}}
          gl_FragColor=vec4(clamp(1.-o/float(S*2)*1.35,0.,1.));}`,
        { tDepth: { value: null }, uInvProj: this.airUniforms.uInvProj, px: { value: new T.Vector2() }, uFrame: this.airUniforms.uFrame, uTan: { value: 1 } },
      ),
      air: pass(northLight + air, this.airUniforms),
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
        `varying vec2 vUv;uniform sampler2D tScene,tAo,tFog,tDepth;uniform vec2 nf,hs;uniform float focusAt,radius;
        float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
        void main(){vec4 scene=texture2D(tScene,vUv);vec3 c=scene.rgb;c=all(lessThan(abs(c),vec3(1e4)))?clamp(c,0.,400.):vec3(0.);
          // the air was drawn at half size: take it from the neighbours at the same distance, so thin ropes stay whole
          float d=lin(texture2D(tDepth,vUv).r),W=0.,a=0.;vec4 f=vec4(0.);vec2 g=vUv*hs-.5,b=floor(g),m=g-b;
          for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y),u=(b+o+.5)/hs;float e=lin(texture2D(tDepth,u).r);
            float w=(x==0?1.-m.x:m.x)*(y==0?1.-m.y:m.y)+.02;w/=.004+abs(e-d)/min(e,d);f+=texture2D(tFog,u)*w;a+=texture2D(tAo,u).r*w;W+=w;}
          f/=W;a/=W;
          float l=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,smoothstep(1.,4.,l));
          float coc=clamp(radius*(1.-focusAt/d),-19.,19.);
          // Smoke has no opaque depth. Extinguish the far air behind
          // the plume while retaining a little scattered light in front.
          float air=mix(.26,1.,clamp(scene.a,0.,1.));
          gl_FragColor=vec4(c*f.a+f.rgb*air,coc);}`,
        { tScene: { value: null }, tAo: { value: null }, tFog: { value: null }, tDepth: { value: null }, nf: { value: new T.Vector2() }, hs: { value: new T.Vector2() }, focusAt: { value: 8 }, radius: { value: 0 } },
      ),
      focus: pass(focus, { t: { value: null }, pixel: { value: new T.Vector2() }, frame: this.airUniforms.uFrame }),
      pick: pass(
        `uniform sampler2D tDepth;uniform vec2 nf,point;
        void main(){
          float z=texture2D(tDepth,point).r;
          float mm=floor(clamp(1000.*nf.x*nf.y/(nf.y-z*(nf.y-nf.x)),250.,512000.));
          gl_FragColor=vec4(mod(mm,256.),mod(floor(mm/256.),256.),floor(mm/65536.),255.)/255.;
        }`,
        { tDepth: { value: null }, point: { value: new T.Vector2() }, nf: { value: new T.Vector2() } },
      ),
      // Many frames make one: each is drawn a fraction of a pixel aside, and what the last frames saw is carried along
      // with the movement of the camera, unless the new frame shows that it has changed
      steady: pass(
        `varying vec2 vUv;uniform sampler2D tNow,tPast,tDepth;uniform vec2 inRes,outRes,jit;uniform mat4 uInvProj,uInvView,uBefore,uLocal,uLaunchBefore;uniform float uEv,uFresh,uGather;
        vec3 squeeze(vec3 c){c*=uEv;return c/(1.+max(c.r,max(c.g,c.b)));}
        vec3 open1(vec3 c){return c/(max(1.-max(c.r,max(c.g,c.b)),.004)*uEv);}
        vec3 ycc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
        vec3 rgb(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
        vec3 past(vec2 uv){ // Catmull-Rom with five looks
          vec2 q=uv*outRes,c=floor(q-.5)+.5,f=q-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
          vec2 a=(c-1.)/outRes,b=(c+w2/w12)/outRes,d=(c+2.)/outRes;
          vec4 s=vec4(texture2D(tPast,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(tPast,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture2D(tPast,b).rgb,1.)*w12.x*w12.y
            +vec4(texture2D(tPast,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(tPast,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y;
          return max(s.rgb/s.a,0.);}
        void main(){
          if(uGather>0.){
            // Integrate light in linear space. Each sample has its own pixel
            // offset and entrance pupil, so there is no history to reproject.
            vec3 c=texture2D(tNow,vUv).rgb;
            if(uGather>1.)c=mix(texture2D(tPast,vUv).rgb,c,1./uGather);
            gl_FragColor=vec4(c,1.);return;
          }
          vec2 q=vUv*inRes-jit,b=floor(q)+.5;float up=outRes.x/inRes.x;
          vec3 m1=vec3(0.),m2=vec3(0.),now=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float W=0.,best=0.,zn=2.;vec2 un=vUv;
          for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),u=(b+o)/inRes;vec3 c=ycc(squeeze(texture2D(tNow,u).rgb));
            float z=texture2D(tDepth,u).r;if(z<zn){zn=z;un=u;}
            vec2 d=b+o-q;float w=exp(-2.29*dot(d,d)*mix(1.,up,.5));now+=c*w;W+=w;best=max(best,exp(-2.*dot(d,d)*up*up));m1+=c;m2+=c*c;lo=min(lo,c);hi=max(hi,c);}
          now/=W;
          vec4 v=uInvProj*vec4(un*2.-1.,zn*2.-1.,1.),world=uInvView*vec4(v.xyz/v.w,1.);
          vec4 boat=uLocal*world;
          bool aboard=abs(boat.z-.3)<8.6&&abs(boat.x)<2.45&&boat.y>.055&&boat.y<7.45;
          vec4 k=aboard?uLaunchBefore*boat:uBefore*world;
          vec2 go=k.xy/k.w*.5+.5-(un+jit/inRes),old=vUv+go;
          if(uFresh>.5||k.w<=0.||any(lessThan(old,vec2(0.)))||any(greaterThan(old,vec2(1.)))){gl_FragColor=vec4(open1(clamp(rgb(now),0.,.996)),1.);return;}
          m1/=9.;m2/=9.;float speed=length(go*outRes);
          vec3 sd=sqrt(max(m2-m1*m1,0.)),half1=sd*mix(1.9,1.15,min(speed*.12,1.))+.0025;
          vec3 h=ycc(squeeze(past(old))),e=(h-m1)/half1;float f=max(abs(e.x),max(abs(e.y),abs(e.z)));vec3 h1=f>1.?m1+(h-m1)/f:h;
          float a=mix(.030,.095,best);a=max(a,min(.16,speed*.0035));
          // a point that flickers keeps its mean
          float d1=abs(now.x-h1.x)/max(max(now.x,h1.x),.06);a*=mix(1.,.45,d1);
          gl_FragColor=vec4(open1(clamp(rgb(mix(h1,now,a)),0.,.996)),1.);}`,
        { tNow: { value: null }, tPast: { value: null }, tDepth: { value: null }, inRes: { value: new T.Vector2() }, outRes: { value: new T.Vector2() }, jit: { value: this.jitter }, uInvProj: this.airUniforms.uInvProj, uInvView: this.airUniforms.uInvView, uBefore: { value: this.before }, uLocal: { value: this.launchLocal }, uLaunchBefore: { value: this.launchBefore }, uEv: { value: 1 }, uFresh: { value: 1 }, uGather: { value: 0 } },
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
        `varying vec2 vUv;uniform sampler2D t,tGlare;uniform vec2 res;uniform float uExposure,uGrain,uTime,uBars,uWarm,uContrast,uSat,uGlare,uSharp;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        // AgX, after Troy Sobotka; fit by Benjamin Wrensch
        vec3 curve(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;}
        vec3 agx(vec3 c){
          c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;
          c=clamp(log2(max(c,1e-10)),-12.47393,4.026069);c=(c+12.47393)/(4.026069+12.47393);c=curve(c);
          c=pow(max(c,0.),vec3(1.14*uContrast));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.14*uSat;
          c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;
          return pow(max(c,0.),vec3(2.2));}
        void main(){vec2 u=vUv;vec2 q=u-.5;float r2=dot(q*vec2(res.x/res.y,1.),q*vec2(res.x/res.y,1.));
          // a trace of lateral colour, as in an old lens
          vec2 ca=q*min(r2,1.3)*.65/res;
          vec3 c=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b);
          // a little edge back, held inside what the neighbours show
          vec2 e1=1./vec2(textureSize(t,0));vec3 n0=texture2D(t,u+vec2(e1.x,0.)).rgb,n1=texture2D(t,u-vec2(e1.x,0.)).rgb,n2=texture2D(t,u+vec2(0.,e1.y)).rgb,n3=texture2D(t,u-vec2(0.,e1.y)).rgb;
          vec3 mn=min(c,min(min(n0,n1),min(n2,n3))),mx=max(c,max(max(n0,n1),max(n2,n3)));
          // Keep the edge contrast of ironwork without ringing on hot filaments.
          vec3 luma=vec3(.26,.65,.09);
          float detail=dot(c-(n0+n1+n2+n3)*.25,luma)/max(.0003,dot(c,luma));
          c=clamp(c*(1.+clamp(detail*uSharp,-.28,.32)),mn,mx);
          vec3 g=texture2D(tGlare,u).rgb;
          c=mix(c,g,uGlare);c+=g*vec3(1.,.28,.1)*.009;
          c*=uExposure*vec3(1.+uWarm*.10,1.,1.-uWarm*.12);
          c*=mix(1.,.7,smoothstep(.18,1.05,r2));
          c=agx(c);
          // shadows lean to blue-green, highlights to amber
          float l=dot(c,vec3(.3,.6,.1));
          c*=mix(vec3(.84,1.055,1.11),vec3(1.03,1.,.94),smoothstep(.005,.36,l));
          c+=vec3(.00045,.00071,.00104);
          vec3 s=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
          float n=h(floor(vUv*res)+fract(uTime*7.13)*91.7)+h(floor(vUv*res*.5)+fract(uTime*5.7)*37.)-1.;
          s+=n*.026*uGrain*(1.-.6*smoothstep(.2,.9,l));
          if(uBars>0.){float a=res.x/res.y/2.39,b=(1.-min(a,1.))*.5;s*=step(b,vUv.y)*step(vUv.y,1.-b);}
          gl_FragColor=vec4(s,1.);}`,
        {
          t: { value: null }, tGlare: { value: null }, res: { value: new T.Vector2() }, uExposure: { value: 1 }, uGrain: { value: 1 }, uTime: shared.time, uBars: { value: 0 },
          uWarm: { value: 0 }, uContrast: { value: 1 }, uSat: { value: 1 }, uGlare: { value: 0.07 }, uSharp: { value: 0.93 },
        },
      ),
    };
    this.resize(4, 4);
  }
  // w, h: what is drawn; W, H: what is shown
  resize(w: number, h: number, W = w, H = h) {
    if (this.size.x !== w || this.size.y !== h) {
      this.size.set(w, h);
      for (const t of [this.scene, this.ao, this.ao2, this.fog, this.fog2, this.full]) t?.dispose();
      this.scene?.depthTexture?.dispose();
      const depth = new T.DepthTexture(w, h, T.UnsignedInt248Type);
      depth.format = T.DepthStencilFormat;
      // The reconstruction pass resolves the jittered samples over time. Keeping
      // a single depth sample also avoids mismatched colour/depth at silhouettes.
      this.scene = half(w, h, { depthBuffer: true, depthTexture: depth, stencilBuffer: true });
      this.ao = half(w / 2, h / 2, { type: T.UnsignedByteType });
      this.ao2 = this.ao.clone();
      this.fog = half(w / 2, h / 2);
      this.fog2 = this.fog.clone();
      this.full = half(w, h);
    }
    if (this.out.x !== W || this.out.y !== H) {
      this.out.set(W, H);
      for (const t of [...(this.past ?? []), ...this.down, ...this.up]) t.dispose();
      this.past = [half(W, H), half(W, H)];
      this.down = [];
      this.up = [];
      for (let i = 1; i <= levels; ++i) this.down.push(half(W >> i, H >> i));
      for (let i = 1; i < levels; ++i) this.up.push(half(W >> i, H >> i));
      this.fresh = true;
    }
  }
  // The next picture has nothing in common with the last
  cut() {
    this.fresh = true;
  }
  // Thin-lens circle radius at infinity, in pixels of the chosen gate.
  blur(camera: T.PerspectiveCamera, width = this.size.x) {
    const { lens, aperture, focus } = this.look;
    return aperture ? .25 * width * camera.projectionMatrix.elements[0] * lens / (aperture * (1000 * focus - lens)) : 0;
  }
  // Each ray in a long exposure represents a small area of the entrance
  // pupil. Cover the gaps between rays so a blurred wire or glint does not
  // turn into a row of sharp copies. Keep the second moment of the disc.
  private pupilFootprint() {
    return this.gathered ? Math.min(.5, 1.29 / Math.sqrt(this.samples)) : 1;
  }
  // Read only the single pixel under the operator's pointer. The depth
  // attachment is never copied back to the CPU during ordinary playback.
  pullFocus(camera: T.PerspectiveCamera, x: number, y: number) {
    const u = this.mats.pick.uniforms;
    u.point.value.set(x, y);
    u.nf.value.set(camera.near, camera.far);
    u.tDepth.value = this.scene.depthTexture;
    const before = this.gl.getRenderTarget(), px = new Uint8Array(4);
    this.run('pick', this.spot);
    this.gl.readRenderTargetPixels(this.spot, 0, 0, 1, 1, px);
    this.gl.setRenderTarget(before);
    this.look.focus = Math.max(.25, (px[0] + px[1] * 256 + px[2] * 65536) / 1000);
    if (!this.look.aperture) this.look.aperture = 2.8;
    this.cut();
  }
  // Moves the camera's picture by part of a pixel, another part for each frame
  aim(camera: T.PerspectiveCamera) {
    this.frame = (this.frame + 1) % 64;
    const part = (i: number, b: number) => {
        let f = 1,
          v = 0;
        for (; i > 0; i = Math.floor(i / b)) v += (f /= b) * (i % b);
        return v;
      },
      i = this.gathered || 1 + (this.frame % 32);
    this.jitter.set(part(i, 2) - 0.5, part(i, 3) - 0.5);
    const { lens, aperture, focus } = this.look;
    if (this.gathered && aperture) {
      // Move the eye across a physical pupil and shift the frustum back by
      // exactly that amount at the focus plane. Foreground can occlude the
      // highlights behind it, including between the teeth of a rifle rack.
      // Distribute rays around the pupil during the shutter interval. A
      // monotonically growing radius would couple defocus to motion blur.
      // 83 is prime and larger than every supported sample count.
      const pupil = (i - 1) * 83 % this.samples;
      const angle = (pupil + 1) * 2.39996323;
      const disk = this.pupilFootprint();
      const radius = lens / (2000 * aperture) * Math.sqrt((pupil + .5) / this.samples * (1 - disk * disk));
      const dx = radius * Math.cos(angle), dy = radius * Math.sin(angle);
      camera.translateX(dx);
      camera.translateY(dy);
      camera.updateMatrixWorld();
      const p = camera.projectionMatrix.elements;
      p[8] -= p[0] * dx / focus;
      p[9] -= p[5] * dy / focus;
    }
    camera.projectionMatrix.elements[8] += (2 * this.jitter.x) / this.size.x;
    camera.projectionMatrix.elements[9] += (2 * this.jitter.y) / this.size.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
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
    a.uFrame.value = this.gathered || this.frame;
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
    const { focus: focusAt } = this.look;
    // Thin lens equation, projected onto the width of the Super 35 gate.
    // The full pupil in live view, one small patch per sample in a still.
    const radius = this.blur(camera) * this.pupilFootprint();
    set('mix', { tScene: this.scene.texture, tAo: this.ao.texture, tFog: this.fog.texture, tDepth: d, nf, focusAt, radius });
    m.mix.uniforms.hs.value.set(hw, hh);
    this.run('mix', this.full);
    let current = this.full;
    if (radius > 0 || !this.lensReady) {
      m.focus.uniforms.pixel.value.set(1 / size.x, 1 / size.y);
      set('focus', { t: current.texture });
      if (radius > 0) {
        // The colour has already been combined with air. Reuse its target
        // without clearing or writing depth, which the next pass still reads.
        const clear = this.gl.autoClear;
        try {
          this.gl.autoClear = false;
          this.run('focus', this.scene);
        } finally {
          this.gl.autoClear = clear;
        }
        current = this.scene;
      } else {
        // Compile at startup on the smallest glare target. Its contents
        // will be replaced below, well before the first focus pull.
        this.run('focus', this.down[levels - 1]);
      }
      this.lensReady = true;
    }
    const shown = this.past[(this.flip ^= 1)];
    this.launchLocal.copy(this.launch).invert();
    set('steady', { tNow: current.texture, tPast: this.past[this.flip ^ 1].texture, tDepth: d, inRes: size, outRes: this.out, uEv: this.look.exposure * 0.6, uFresh: this.fresh ? 1 : 0, uGather: this.gathered });
    this.run('steady', shown);
    if (this.gathered && this.gathered < this.samples) return;
    this.fresh = false;
    this.before.copy(camera.projectionMatrix);
    this.before.elements[8] -= (2 * this.jitter.x) / size.x;
    this.before.elements[9] -= (2 * this.jitter.y) / size.y;
    this.before.multiply(camera.matrixWorldInverse);
    this.launchBefore.multiplyMatrices(this.before, this.launch);
    let from = shown;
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
    set('print', { t: shown.texture, tGlare: from.texture, uExposure: l.exposure, uGrain: l.grain, uBars: l.bars, uWarm: l.warmth, uContrast: l.contrast, uSat: l.saturation, uGlare: 0.022 });
    m.print.uniforms.res.value.copy(screen ?? size);
    this.run('print', to);
  }
}
