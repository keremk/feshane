varying vec3 vP;
varying vec4 vM;
uniform sampler2D tMirror,uNoise;
uniform float uRain;
uniform vec3 uKeyDir,uKeyCol,uAmb;
uniform vec4 uLampPos[12],uLampCol[12];
uniform vec4 uL[12];
uniform sampler2D tMoon;
uniform mat4 uMoonMat;
uniform vec2 uTrail[9];

float hsh(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}

vec2 rain(vec2 p,float dist){
  vec2 slope=vec2(0.);
  if(uRain<.01 || dist>45.)return slope;
  for(int k=0;k<3;k++){
    vec2 rp=p*(1.6+float(k)*.7)+float(k)*3.7,ri=floor(rp);
    float r0=hsh(ri+float(k)),t=fract(uTime*(.9+.4*r0)+r0*7.);
    vec2 d=fract(rp)-.5-(vec2(hsh(ri+3.),hsh(ri+9.))-.5)*.55;
    float l=length(d);
    slope+=d/max(l,.001)*sin((l-t*.5)*42.)*(1.-smoothstep(.0,.10,abs(l-t*.5)))*(1.-t);
  }
  return slope*uRain*.29*(1.-smoothstep(15.,45.,dist));
}

// Find a point along the path already travelled by the stern. This keeps
// the churn at the bend when the bow swings round. The near field includes
// the driven bow wave, and the widening turbulent band behind the propeller.
vec3 wake(vec2 p,vec2 noise){
  vec4 boat=uBoat[0];
  vec2 q=p-boat.xy;
  if(dot(q,q)>115.*115.)return vec3(0.);
  vec2 f=heading(boat.z),r=vec2(f.y,-f.x);
  float back=-dot(f,q),side=dot(r,q);
  float closest=dot(q,q);
  if(back>0.||closest>400.){
    for(int i=0;i<8;i++){
      vec2 a=uTrail[i],v=uTrail[i+1]-a;
      float w=clamp(dot(p-a,v)/max(dot(v,v),.001),0.,1.);
      vec2 delta=p-(a+v*w);
      float d2=dot(delta,delta);
      if(d2<closest) {
        closest=d2;
        back=(float(i)+w)*12.;
        f=-normalize(v);r=vec2(f.y,-f.x);
        side=dot(delta,r);
      }
    }
  }
  if(back< -8.13||closest>1600.)return vec3(0.);
  float s=abs(side),b=max(back+8.13,0.);
  float jitter=noise.x-.5,arm=bowArm(b,s)+jitter*.34;
  float width=.39+b*.054;
  float taper=smoothstep(.02,.73,b)*exp(-b*.033)*(1.-smoothstep(68.,96.,back))*boat.w;
  float e=exp(-arm*arm/(width*width))*taper;
  float band=arm*4.4-.31*b+noise.y*.94;
  float ripple=sin(band)*e;
  vec2 slope=(r*sign(side)*.31+f*.115)*ripple;
  float churn=(1.-smoothstep(.16,1.48+b*.035,s+jitter*.8))*exp(-max(0.,b-15.)*.055)*smoothstep(14.,16.,b)*boat.w;
  slope+=churn*(f*sin(b*2.7+noise.x*3.)*.28+r*jitter*.44);
  float white=0.;
  if(max(churn,e)>.003) {
    // Break the pressure ridge into small aerated crests. The fine froth
    // turns with the shear while larger trails disperse in the water.
    vec2 flow=p*1.63-f*uTime*.29+jitter*.24;
    vec2 froth=texture2D(uNoise,flow).rg;
    float bubble=texture2D(uNoise,flow*2.73+froth*.21+uTime*.084).b;
    float foam=smoothstep(.32,.68,.39*noise.y+.39*froth.x+.22*bubble);
    float crest=exp(-arm*arm/(.018+.016*b))*(1.-smoothstep(2.4,8.5,b));
    white=churn*(.23+1.24*foam+froth.y*.075);
    white+=e*exp(-b*.049)*((.41+.38*cos(band))*foam+crest*(.68+foam));
    slope+=vec2(froth-.5)*white*.66;
  }
  return vec3(slope,white);
}

float hull(vec2 p,vec4 boat){
  vec2 f=heading(boat.z),q=p-boat.xy;
  float u=dot(q,f)/7.8,v=dot(q,vec2(f.y,-f.x));
  float width=1.76*(1.-abs(u*u)*mix(.4,1.,step(0.,u)));
  float d=max(abs(v)-max(0.,width),-7.5-dot(q,f));
  d=max(d,dot(q,f)-7.72);
  return 1.-smoothstep(-.2,1.48,d);
}

// Near the landing the skiffs rock against their painters. Fit the
// waterline of the 5.4 m hull at its current draft, including the flat
// transom. Short wavelets spread out from the planking as it dips.
vec4 alongside(vec2 p,vec4 boat,vec2 noise){
  vec2 q=p-boat.xy;
  if(dot(q,q)>36.)return vec4(0.);
  vec2 f=heading(boat.z),r=vec2(f.y,-f.x);
  float x=dot(q,r),z=dot(q,f);
  float u=clamp((z+.216)/2.49,-1.,1.);
  float width=(.649+.72*(vP.y-boat.w))*(1.-u*u*mix(.61,.96,step(0.,u)));
  float d=length(max(vec2(abs(x)-width,abs(z-.05)-2.78),vec2(0.)));
  float fall=1.-smoothstep(.0,2.38,d);
  vec2 outwards=normalize(r*(x<0.?-1.:1.)+f*(u*.47+clamp(abs(z)-2.55,0.,.42)*sign(z)*4.));
  float ripple=sin(d*21.-uTime*14.35+noise.x*1.9+z*.84)*.108
               +sin(d*37.-uTime*19.+noise.y*3.1-z*2.7)*.036;
  float edge=1.-smoothstep(.02,.39,d);
  return vec4(outwards*ripple*fall*(.43+.75*noise.y),edge,fall);
}

vec3 reflection(vec2 slope,float dist,float wind){
  vec2 uv=vM.xy/vM.w;
  // The reflection camera stays on the calm plane while the wave normals
  // displace its coordinates. Varying the blur with distance preserves
  // the silhouettes of the moored boats at the waterline.
  vec2 bend=slope*vec2(.41,.72)*min(1.,9./dist+.12);
  float smear=mix(.003,.023,smoothstep(3.,123.,dist))*(.55+wind*.53);
  float j=hsh(gl_FragCoord.xy+fract(uTime)*17.)-.5;
  vec3 colour=vec3(0.);
  float weight=0.;
  for(int i=-2;i<=2;i++){
    float a=(float(i)+j)*.5,w=exp(-a*a*1.6);
    vec2 q=clamp(uv+bend+vec2(a*smear*.18,a*smear),.002,.998);
    colour+=min(texture2D(tMirror,q).rgb,vec3(22.))*w;
    weight+=w;
  }
  return colour/weight;
}

// Integrate the sub-pixel slopes around each resolved wave. Reflected
// light breaks into individual glints, merging in the distance.
float glint(vec3 L,vec3 V,vec2 g,float variance){
  vec2 d=(L.xz+V.xz)/max(.04,L.y+V.y)-g;
  return exp(-dot(d,d)*.5/variance)/(6.283185*variance);
}
float skyShadow(vec3 p){
  vec4 q=uMoonMat*vec4(p,1.);
  q.xyz/=q.w;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>.5)return 1.;
  float depth=dot(texture2D(tMoon,q.xy),vec4(1.,1./256.,1./65536.,1./16777216.)*(255./256.));
  return mix(smoothstep(-.00056,.00006,depth-q.z),1.,smoothstep(.465,.5,edge));
}
void main(){
  vec3 V=cameraPosition-vP;
  float dist=length(V);V/=dist;
  vec2 p=vP.xz;
  float wind=length(uWind);
  vec2 drift=uTime*uWind;
  vec3 gravity=texture2D(tWaves,p/period).xyz;
  vec3 crossing=texture2D(tWaves,rotation*p*(.61/period)+.31).xyz;
  vec2 capillary=texture2D(tWaves,rotation*p*(3.73/period)-drift*.019).xy*rotation;
  vec2 fine=texture2D(tWaves,p*(9.4/period)+drift.yx*vec2(.009,-.017)).xy;
  vec2 noise=texture2D(uNoise,p*.46-drift*.015).rg;
  float gust=texture2D(uNoise,p*.023-drift*.009).r;
  float wall=1.-smoothstep(32.9,35.6,p.y);
  float contact=max(max(hull(p,uBoat[0]),hull(p,uBoat[1])),wall);
  vec2 g=gravity.xy+crossing.xy*rotation*.35;
  g+=(capillary*.66+fine*.39)*(.41+gust);
  g*=chop(p)*(1.-contact*.39);
  vec3 wk=wake(p,noise);
  g+=wk.xy+rain(p,dist);
  vec4 berth=vec4(0.);
  if(dist<22.&&abs(p.x-uBoat[2].x)<11.&&abs(p.y-uBoat[2].y)<6.){
    berth=(alongside(p,uBoat[2],noise)+alongside(p,uBoat[3],noise))*
          (1.-smoothstep(10.,22.,dist));
    g+=berth.xy+berth.w*(.42*capillary+.35*fine);
  }
  vec3 N=normalize(vec3(g.x,1.,g.y));
  float nv=max(dot(N,V),.015);
  float F=.022+.93*pow(1.-nv,5.);
  vec3 R=reflection(g,dist,wind);
  // A wind-ruffled patch spreads the specular lobe out. Grazing angles see
  // many unresolved wavelengths per pixel even a few metres from the eye.
  float footprint=length(fwidth(p));
  float sigma=.014+.01*wind+.031*smoothstep(.018,.58,footprint);
  float variance=sigma*sigma;
  vec3 spec=vec3(0.),incoming=vec3(0.);
  for(int i=0;i<12;i++){
    if(uLampCol[i].w<=0.||uLampPos[i].w>.5)continue;
    vec3 l=uLampPos[i].xyz-vP;
    float d2=dot(l,l);
    if(d2>9000.)continue;
    // At low angles the quay wall cuts off light from the inner yard.
    float height=l.y*clamp((p.y-33.)/max(-l.z,.001),0.,1.);
    float clear=uLampPos[i].z>33.?1.:smoothstep(.98,1.4,height);
    if(clear<.01)continue;
    // Clip the reflection against the hulls, bollards, crates and beams
    // that actually stand between the lamp and this wave.
    if(uL[i].w>=0.)clear*=lampSeen(-l+vec3(0.,.04,0.),uL[i].w,0.);
    vec3 energy=uLampCol[i].rgb*uLampCol[i].w*clear/max(.2,d2);
    incoming+=energy;
    spec+=energy*glint(l*inversesqrt(max(d2,.001)),V,g,variance+.006/d2)*.34;
  }
  float lit=skyShadow(vP+vec3(0.,.02,0.))*launchShadow(vP);
  spec+=uKeyCol*glint(uKeyDir,V,g,variance+.00012)*max(0.,uKeyDir.y)*.234*lit;
  spec*=F/max(nv,.145);
  vec3 body=vec3(.047,.128,.116)*uAmb+vec3(.008,.015,.012)*uKeyCol*max(uKeyDir.y,0.)*lit;
  body+=vec3(.007,.012,.008)*incoming;
  vec3 c=mix(body,R,F)+min(spec,vec3(35.));
  c*=1.-contact*.67;
  vec3 foam=(uAmb*2.13+uKeyCol*max(uKeyDir.y,0.)*.69*lit+incoming*.25)*vec3(.7,.74,.72);
  float scum=smoothstep(.67,.89,noise.x*.65+noise.y*.35)*contact*.4;
  if(berth.w>.001){
    // At steep angles over the side of the boat a facet catches a narrow
    // strip of the open sky above the opposite shore. As it rolls away,
    // the darker water below takes over.
    vec3 bounce=reflect(-V,N);
    float rim=smoothstep(.03,.24,bounce.y)*(1.-smoothstep(.26,.65,bounce.y));
    float shine=rim*rim*(.47+noise.x)*smoothstep(.18,.58,V.y);
    c*=1.+berth.w*((noise.y-.61)*.75 + .8*dot(g,V.xz));
    c+=berth.w*shine*(uAmb*vec3(.58,.74,1.)+.046*incoming);
    c*=1.-berth.z*.59;
    // Patches of broken foam collecting in the lee of the hull.
    vec2 fleck=texture2D(uNoise,p*2.34+g*.079-drift*.068).rg;
    scum+=smoothstep(.53,.8,noise.x*.62+noise.y*.38)*
          smoothstep(.5,.77,fleck.x*.57+fleck.y*.43)*(.39*berth.z+.32*berth.w);
  }
  c=mix(c,foam,min(.9,wk.z+scum));
  gl_FragColor=vec4(c,1.);
}
