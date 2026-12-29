// The Golden Horn at night: a mirror broken by small waves. The scene is drawn once upside down for the mirror.
import * as T from 'three';
import sky from '../shaders/sky.glsl?raw';
import { waterLevel } from '../site.ts';
import { shared } from './materials.ts';
import { Mirror } from './mirror.ts';
import type { Lamps } from './lamps.ts';
import type { Sky } from './sky.ts';

export class Water {
  readonly mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private mirror = new Mirror(waterLevel, 0.5);
  readonly uniforms: Record<string, T.IUniform>;
  constructor(sk: Sky, lamps: Lamps) {
    this.uniforms = {
      ...sk.uniforms,
      ...lamps.air,
      tMirror: { value: this.mirror.target.texture },
      uMirror: { value: new T.Matrix4() },
      uTime: shared.time,
      uRain: shared.rain,
      uWind: shared.wind,
      uKeyDir: { value: new T.Vector3(0, 1, 0) },
      uKeyCol: { value: new T.Color() },
      uAmb: { value: new T.Color() },
      // Moving boats: x, z, heading, speed
      uBoat: { value: [new T.Vector4(0, 9999), new T.Vector4(0, 9999)] },
    };
    this.mesh = new T.Mesh(
      new T.PlaneGeometry(13000, 13000).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: 'varying vec3 vP;varying vec4 vM;uniform mat4 uMirror;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vM=uMirror*w;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `varying vec3 vP;varying vec4 vM;uniform sampler2D tMirror;uniform float uTime,uRain;uniform vec2 uWind;uniform vec3 uKeyDir,uKeyCol,uAmb;
        uniform vec4 uLampPos[12],uLampCol[12],uBoat[2];
        ${sky}
        float hsh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        // Slope of one set of waves; the step is wider than a texel, so the grid of the texture stays hidden
        vec2 set1(vec2 p,float f,vec2 o,float amp,bool g){float e=1.6/(512.*f);vec2 u=p*f+o;vec2 d=vec2(1.6/512.,0.);
          vec4 a=texture2D(uNoise,u-d.xy),b=texture2D(uNoise,u+d.xy),c=texture2D(uNoise,u-d.yx),h=texture2D(uNoise,u+d.yx);
          return (g?vec2(a.g-b.g,c.g-h.g):vec2(a.r-b.r,c.r-h.r))*amp/(2.*e);}
        vec2 slope(vec2 p,float dist){vec2 w=uWind*uTime;
          return set1(p,.0113,w*.0032,.26,false)+set1(p,.0317,vec2(.3)-w.yx*vec2(-.006,.007),.12,true)
            +set1(p,.0931,w*.014,.052,false)*smoothstep(260.,60.,dist)+set1(p,.287,-w.yx*.02,.019,true)*smoothstep(90.,15.,dist);}
        vec3 wake(vec2 p){ // slope xy, foam z
          vec3 o=vec3(0.);
          for(int i=0;i<2;i++){vec4 b=uBoat[i];if(b.y>9000.)continue;
            vec2 f=vec2(sin(b.z),cos(b.z)),r=vec2(f.y,-f.x),q=p-b.xy;float back=-dot(q,f),side=dot(q,r);
            if(back<-7.||back>150.)continue;
            float s=abs(side),bk=max(back+6.,0.);
            float arm=s-bk*.33;float w=.7+bk*.035;
            float e=exp(-arm*arm/(w*w))*exp(-bk*.016)*b.w;
            float ph=sin((arm*1.1-bk*.25)*3.1+uTime*2.2);
            o.xy+=r*sign(side)*ph*e*.30-f*ph*e*.12;
            float tv=exp(-bk*.05)*b.w;float cross1=sin(bk*2.1-uTime*3.)*exp(-s*s/(1.+bk*.12))*tv;o.xy-=f*cross1*.14;
            float churn=smoothstep(1.3+bk*.022,.2,s)*exp(-bk*.055)*step(5.5,bk)*b.w;
            o.z+=churn*smoothstep(.30,.75,texture2D(uNoise,p*.35+uTime*.03).g)*1.4+e*.35*smoothstep(.45,.8,texture2D(uNoise,p*.6).r)*exp(-bk*.06);
          }
          return o;
        }
        void main(){
          vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;vec2 p=vP.xz;
          vec2 g=slope(p,dist);
          // near the walls the water is calmer and slaps back
          float lee=smoothstep(33.,52.,p.y);
          g*=mix(.45,1.,lee)*(.55+length(uWind)*.65);
          if(uRain>.01&&dist<45.){for(int k=0;k<3;k++){vec2 rp=p*(1.6+float(k)*.7)+float(k)*3.7,ri=floor(rp);float r0=hsh(ri+float(k)),t=fract(uTime*(.9+.4*r0)+r0*7.);vec2 d=fract(rp)-.5-(vec2(hsh(ri+3.),hsh(ri+9.))-.5)*.55;float l=length(d);g+=d/max(l,.001)*sin((l-t*.5)*42.)*smoothstep(.10,.0,abs(l-t*.5))*(1.-t)*uRain*.55*smoothstep(45.,15.,dist);}}
          vec3 wk=wake(p);g+=wk.xy;
          vec3 N=normalize(vec3(g.x,1.,g.y));
          float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);
          F=min(F,.86);
          vec2 uv=vM.xy/vM.w;
          vec2 bend=g*vec2(.36,.62)*min(1.,7./dist+.10);
          float smear=mix(.004,.030,smoothstep(3.,120.,dist))*(.4+length(uWind)*.6);
          vec3 R=vec3(0.);float W=0.;float j=hsh(gl_FragCoord.xy+fract(uTime)*17.)-.5;
          for(int i=-3;i<=3;i++){float f=(float(i)+j)/3.;float w=exp(-f*f*1.8);vec2 q=clamp(uv+bend+vec2(0.,f*smear),.002,.998);R+=min(texture2D(tMirror,q).rgb,vec3(30.))*w;W+=w;}
          R/=W;
          // Lamps and moon on the slopes of the waves. The slopes that would show them are compared with those that are there.
          float sg=.05+.045*length(uWind);vec3 S=vec3(0.);
          for(int i=0;i<12;i++){if(uLampCol[i].w<=0.||uLampPos[i].w>.5)continue;vec3 l=uLampPos[i].xyz-vP;float d2=dot(l,l);l/=sqrt(d2);vec3 h=normalize(l+V);vec2 s=h.xz/h.y-g*.75;float D=exp(-dot(s,s)/(2.*sg*sg))/(6.283*sg*sg);S+=uLampCol[i].rgb*uLampCol[i].w/d2*D*.25/max(nv,.12)*F*2.;}
          {vec3 h=normalize(uKeyDir+V);vec2 s=h.xz/h.y-g*.7;float s2=sg*1.05;float D=exp(-dot(s,s)/(2.*s2*s2))/(6.283*s2*s2);S+=uKeyCol*D*.25/max(nv,.10)*F*max(uKeyDir.y*3.,.0)*.42;}
          vec3 body=vec3(.012,.018,.014)*uAmb*9.+vec3(.010,.014,.010)*uKeyCol*max(uKeyDir.y,0.);
          for(int i=0;i<12;i++){if(uLampPos[i].w>.5)continue;vec3 l=uLampPos[i].xyz-vP;body+=vec3(.009,.011,.007)*uLampCol[i].rgb*uLampCol[i].w/dot(l,l);}
          float scum=smoothstep(.60,.78,texture2D(uNoise,p*.05+uWind*uTime*.001).r)*smoothstep(46.,34.,p.y)*.35;
          body+=scum*vec3(.03,.028,.02)*uAmb*8.;
          vec3 c=mix(body,R,F)+min(S,vec3(40.));
          vec3 foam=(uAmb*1.6+uKeyCol*max(uKeyDir.y,0.)*.4)*vec3(.62,.66,.64);
          for(int i=0;i<12;i++){if(uLampPos[i].w>.5)continue;vec3 l=uLampPos[i].xyz-vP;foam+=uLampCol[i].rgb*uLampCol[i].w/dot(l,l)*.25;}
          c=mix(c,foam,clamp(wk.z,0.,.85));
          gl_FragColor=vec4(c,1.);
        }`,
      }),
    );
    this.mesh.position.y = waterLevel;
    this.mesh.frustumCulled = false;
  }
  resize(w: number, h: number) {
    this.mirror.resize(w, h);
  }
  draw(gl: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera) {
    this.mesh.visible = false;
    this.mirror.draw(gl, scene, eye);
    this.uniforms.uMirror.value.copy(this.mirror.matrix);
    this.mesh.visible = true;
  }
}
