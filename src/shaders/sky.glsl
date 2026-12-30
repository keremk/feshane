uniform sampler2D uNoise;
uniform vec3 uSunDir,uMoonDir,uMoonCol;
uniform float uSunAlt,uMoonAlt,uMoonLit,uCloud,uHaze;
uniform vec2 uDrift;
// Two wind-sheared layers. The higher, finer one breaks up the edges of
// banks of low cloud. x is cover, y is optical thickness.
vec2 clouds(vec3 d){
  float fade=smoothstep(-.01,.12,d.y);
  vec2 p=d.xz/(max(d.y,0.)+.084);
  vec2 warp=texture2D(uNoise,p*.043+uDrift).rg-.5;
  vec2 q=p*.108+uDrift+warp*.072;
  vec3 bank=texture2D(uNoise,q).rgb;
  vec3 roll=texture2D(uNoise,q*2.74+.37+bank.rg*.035).rgb;
  vec3 detail=texture2D(uNoise,q*8.15+uDrift*.94+roll.rg*.095).rgb;
  vec2 high=p*vec2(.13,.41)+uDrift*1.32+warp*.1;
  float wisp=texture2D(uNoise,high).r;
  float n=bank.r*.43+roll.g*.22+bank.b*.13+detail.r*.12+detail.b*.05+wisp*.05;
  float t=mix(.682,.235,uCloud);
  float m=smoothstep(t-.032,t+.157,n);
  float depth=smoothstep(t-.035,t+.39,n+roll.b*.052);
  return vec2(mix(uCloud*uCloud*.9,m,fade),mix(.5,depth,fade));
}
vec3 skyLight(vec3 d,bool withClouds){
  float up=clamp(d.y,0.,1.),hz=pow(1.-up,5.);
  float day=smoothstep(-7.,10.,uSunAlt),dusk=smoothstep(-15.,-3.,uSunAlt)*(1.-smoothstep(4.,16.,uSunAlt));
  float moon=max(sin(uMoonAlt*.01745),0.)*uMoonLit*step(-1.,uMoonAlt);
  vec3 night=mix(vec3(.0042,.0068,.0125),vec3(.0125,.0165,.0230),hz)+moon*mix(vec3(.010,.017,.032),vec3(.026,.034,.046),hz);
  // glow of the city down the Golden Horn, faint: in 1920 there was little coal for the gasworks
  night+=vec3(.020,.013,.006)*pow(max(dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(-.93,0.,.35))),0.),5.)*pow(1.-up,9.);
  vec3 blue=mix(vec3(.10,.24,.55),vec3(.52,.66,.82),pow(1.-up,3.));
  float sd=max(dot(d,uSunDir),0.);
  vec3 c=night+blue*day*1.5;
  vec3 warm=mix(vec3(.75,.23,.06),vec3(.95,.50,.20),smoothstep(-8.,2.,uSunAlt));
  float side=pow(max(.5+.5*dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.),2.2);
  c+=dusk*warm*(hz*side*.9)*smoothstep(-16.,-4.,uSunAlt)+dusk*vec3(.05,.10,.22)*(.35+.65*(1.-up));
  c+=day*vec3(1.,.8,.55)*(pow(sd,350.)*4.+pow(sd,9.)*.16);
  float md=max(dot(d,uMoonDir),0.);
  float seen=smoothstep(-3.,2.,uMoonAlt);
  vec3 halo=uMoonCol*seen*uMoonLit*(pow(md,2250.)*.29+pow(md,125.)*.039+pow(md,10.)*.006);
  if(withClouds){
    vec2 k=clouds(d);
    vec3 lit=night*1.18+moon*vec3(.032,.042,.054)+day*vec3(.62,.66,.72)*(1.3-.42*k.y)+dusk*(warm*side*.55*(1.-.5*k.y)+vec3(.05,.07,.13)*.7);
    lit*=mix(1.26,.31,k.y);
    // Thin edges scatter more light toward the eye than dense cloud cores.
    float silver=pow(1.-k.y,2.);
    lit+=uMoonCol*seen*uMoonLit*(pow(md,510.)*.55+pow(md,30.)*.13+pow(md,5.)*.025)*(.08+silver*1.43);
    lit+=day*vec3(1.,.89,.76)*(.5*pow(sd,8.)+4.*pow(sd,152.))*silver;
    c=mix(c+halo,lit,k.x*.96);
  } else c+=halo;
  vec3 mist=night*1.15+moon*vec3(.012,.016,.022)+day*vec3(.50,.55,.60)+dusk*(warm*side*.5+vec3(.05,.08,.15)*.6);
  c=mix(c,mist,uHaze*pow(1.-up,14.));
  return c;
}
