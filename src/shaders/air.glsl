// The air between the camera and what it sees: mist above the water, light of the moon through it, and a halo
// around each lamp, solved in closed form for a point source in even haze.
varying vec2 vUv;
uniform sampler2D tDepth,uNoise,tMoon;
uniform mat4 uInvProj,uInvView,uMoonMat;
uniform vec3 uEye,uKeyDir,uKeyCol,uAmb,uHallMin,uHallMax;
uniform vec4 uLampPos[12],uLampCol[12];
uniform vec4 uSpotPos[2],uSpotDir[2],uSpotCol[2];
uniform float uFog,uMist,uFrame,uTime,uDust;
uniform vec2 uWind2;
float unpack(vec4 v){return dot(v,vec4(1.,1./256.,1./65536.,1./16777216.)*(255./256.));}
bool hall(vec3 p){return all(greaterThan(p,uHallMin))&&all(lessThan(p,uHallMax));}
float moonSeen(vec3 p){
  vec4 q=uMoonMat*vec4(p,1.);q.xyz/=q.w;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  return step(q.z-.00016,unpack(texture2D(tMoon,q.xy)));
}
float density(vec3 p,bool in1){
  if(in1)return uDust;
  float h=max(p.y+1.2,0.);
  float base=uFog*exp(-h/38.);
  float over=smoothstep(8.,60.,p.z);
  float n=texture2D(uNoise,p.xz*.0065+uWind2*uTime*.0016).r*.65+texture2D(uNoise,p.xz*.021-uWind2*uTime*.0025+p.y*.03).g*.35;
  return base*(.7+.6*n)+uMist*mix(.16,1.,over)*exp(-h/(1.4+2.8*n))*smoothstep(.30,.78,n);
}
float phase(float c,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
void main(){
  float z=texture2D(tDepth,vUv).r;
  vec4 v=uInvProj*vec4(vUv*2.-1.,z*2.-1.,1.);v.xyz/=v.w;
  vec3 wp=(uInvView*vec4(v.xyz,1.)).xyz,rd=wp-uEye;float far=length(rd);rd/=far;
  if(z>=.99999)far=4000.;
  float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*5.588,vec2(.06711056,.00583715))));
  vec3 L=vec3(0.);float T=1.;
  float mie=mix(phase(dot(rd,uKeyDir),.65),.0796,.56)*12.566*.067;
  float reach=min(far,95.);
  int N=far<18.?9:(far<46.?13:18);
  bool camIn=hall(uEye);
  for(int i=0;i<N;i++){
    // Sample within each section, but integrate its full length. Jittering
    // the length too caused a veil of noise over silhouettes in the mist.
    float a=float(i)/float(N),dt=reach*(2.*a+1./float(N))/float(N),t=reach*a*a+ign*dt;
    vec3 p=uEye+rd*t;bool in1=hall(p);
    float s=density(p,in1),k=exp(-s*dt);
    float m=moonSeen(p);
    vec3 S=uKeyCol*m*mie*(in1?4.7:1.)+uAmb*(in1?.12:.91);
    if(in1 && t<55.){
      float dust=texture2D(uNoise,p.xz*.051+p.y*.034+uTime*vec2(.001,-.00045)).r;
      float cone=fromRoof(p,(ign+a)*6.283,.072);
      S+=uNorthCol*cone*(.4+1.5*dust*dust)*(.48+.92*max(0.,dot(rd,uNorthDir)));
    }
    L+=T*(1.-k)*S;T*=k;
  }
  if(far>reach){
    // beyond the near air the haze is even
    vec3 p=uEye+rd*reach;float seg=min(far,2600.)-reach;
    float hh=38.,k0=uFog*exp(-max(p.y,0.)/hh)*.95,b=rd.y/hh;
    float od=k0*(abs(b)>1e-5?(1.-exp(-b*seg))/b:seg);
    float mistOd=uMist*.13*smoothstep(8.,60.,p.z)*min(seg,500.)*exp(-abs(rd.y)*70.)*exp(-max(uEye.y,0.)/9.);
    float k=exp(-max(od+mistOd,0.));
    L+=T*(1.-k)*(uAmb+uKeyCol*mie);T*=k;
  }
  // lamps
  for(int i=0;i<12;i++){
    if(uLampCol[i].w<=0.)continue;
    vec3 q=uLampPos[i].xyz-uEye;float b=dot(q,rd);
    bool in1=uLampPos[i].w>.5;
    float radius=in1?6.5:9.;
    if(b< -radius||b>far+radius)continue;
    float tc=clamp(b,0.,far);vec3 near=uEye+rd*tc;
    vec3 delta=q-rd*tc;
    float d2=dot(delta,delta);
    if(d2>=radius*radius||hall(near)!=in1)continue;
    float h=sqrt(max(dot(q,q)-b*b,0.)+.0016);
    float I=(atan((far-b)/h)+atan(b/h))/h;
    float d=sqrt(d2);
    float sg=in1?uDust:density(uLampPos[i].xyz,false);
    float edge=1.-smoothstep(.2*radius,radius,d);
    L+=uLampCol[i].rgb*uLampCol[i].w*I*sg*.0796*edge*exp(-d*.21-tc*uFog)*(in1?1.12:1.55);
  }
  // beams of the lorries
  for(int i=0;i<2;i++){
    if(uSpotCol[i].w<=0.||camIn&&wp.z<0.)continue;
    // Bound the integration to the visible portion of the shaft.
    vec3 centre=uSpotPos[i].xyz+uSpotDir[i].xyz*13.-uEye;
    float t0=dot(centre,rd),h2=16.*16.-dot(centre,centre)+t0*t0;
    if(h2<0.)continue;
    float a=max(t0-sqrt(h2),0.),b=min(far,t0+sqrt(h2)),rr=b-a;
    if(rr<=0.)continue;
    for(int k=0;k<10;k++){
      float t=a+rr*(float(k)+ign)/10.;vec3 p=uEye+rd*t,l=p-uSpotPos[i].xyz;float d=length(l);l/=d;
      float c=dot(l,uSpotDir[i].xyz),e=smoothstep(uSpotDir[i].w,uSpotDir[i].w+.05,c);
      if(e<=0.||hall(p))continue;
      L+=uSpotCol[i].rgb*uSpotCol[i].w*e/(d*d+.6)*density(p,false)*(rr/10.)*.16*exp(-d*.03)*(1.-smoothstep(16.,28.,d));
    }
  }
  gl_FragColor=vec4(L,T);
}
