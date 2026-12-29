uniform sampler2D uNoise;
uniform vec3 uSunDir,uMoonDir,uMoonCol;
uniform float uSunAlt,uMoonAlt,uMoonLit,uCloud,uHaze;
uniform vec2 uDrift;
// Clouds as a sheet about a kilometre up. x: cover, y: thickness
vec2 clouds(vec3 d){
  float y=max(d.y,0.)+.10;
  vec2 p=d.xz/y;
  float fade=smoothstep(-.02,.14,d.y);
  vec2 e=vec2(texture2D(uNoise,p*.07-uDrift).g,texture2D(uNoise,p*.07+.5+uDrift).r)-.4;
  float a=texture2D(uNoise,p*.075+uDrift+e*.05).r,b=texture2D(uNoise,p*.21+uDrift*1.7+.3+e*.06).g,c=texture2D(uNoise,p*.62+uDrift*2.6).r,f=texture2D(uNoise,p*1.7+uDrift*3.4).g;
  float n=a*.50+b*.27+c*.15+f*.08;
  float t=mix(.74,.14,uCloud);
  float m=smoothstep(t,t+.26,n);
  return vec2(mix(uCloud*uCloud*.9,m,fade),mix(.5,smoothstep(t,t+.62,n),fade));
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
  vec3 halo=uMoonCol*seen*uMoonLit*(pow(md,900.)*.35+pow(md,60.)*.030+pow(md,8.)*.006);
  if(withClouds){
    vec2 k=clouds(d);
    vec3 lit=night*1.25+moon*vec3(.024,.031,.042)+day*vec3(.62,.66,.72)*(1.1-.55*k.y)+dusk*(warm*side*.55*(1.-.5*k.y)+vec3(.05,.07,.13)*.7);
    lit*=mix(1.12,.42,k.y);
    // silver lining: thin cloud in front of the moon
    lit+=uMoonCol*seen*uMoonLit*(pow(md,220.)*.55+pow(md,30.)*.085+pow(md,6.)*.013)*(1.15-k.y);
    c=mix(c+halo,lit,k.x*.96);
  } else c+=halo;
  vec3 mist=night*1.15+moon*vec3(.012,.016,.022)+day*vec3(.50,.55,.60)+dusk*(warm*side*.5+vec3(.05,.08,.15)*.6);
  c=mix(c,mist,uHaze*pow(1.-up,14.));
  return c;
}
