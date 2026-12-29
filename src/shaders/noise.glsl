// Noise that repeats after "per" cells, so every baked surface tiles without a seam
float h11(float n){return fract(sin(n)*43758.5453);}
vec2 h22(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// mod() of whole numbers can miss the wrap by a rounding error, so it is taken half a cell further on
vec2 wrap(vec2 i,vec2 per){return floor(mod(i+.5,per));}
float vn(vec2 p,vec2 per){
  vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  #define H(o) h21(wrap(i+o,per)+.37)
  return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p,vec2 per,int oct){
  float a=.5,s=0.,t=0.;
  for(int i=0;i<oct;i++){s+=a*vn(p,per);t+=a;p=p*2.+17.;per*=2.;a*=.52;}
  return s/t;
}
// x: distance to the border of the cell, y: identity of the cell, zw: centre offset
vec4 cells(vec2 p,vec2 per,float jit){
  vec2 i=floor(p),f=fract(p),mg=vec2(0),mr=vec2(0);float md=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=mix(vec2(.5),h22(wrap(i+g,per)),jit),r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
  float e=8.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),o=mix(vec2(.5),h22(wrap(i+g,per)),jit),r=g+o-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}
  return vec4(e,h21(wrap(i+mg,per)+3.1),mr);
}
// Running bond. x: distance to the joint in units of the course, y: identity, zw: place in the unit
vec4 bond(vec2 p,vec2 n,float ragged){
  float row=floor(p.y),k=h11(wrap(vec2(row),n.yy).x*7.3+.7);
  float sx=p.x+floor(mod(row+.5,2.))*.5+(k-.5)*ragged;
  float col=floor(sx);vec2 f=vec2(sx-col,p.y-row);
  vec2 d=min(f,1.-f);
  return vec4(min(d.x*n.y/n.x,d.y),h21(wrap(vec2(col,row),n)+1.7),f);
}
