// The fourth channel holds the signed radius of the circle of confusion in
// render pixels. A foreground sliver can cover a blurred background. Never
// let its background smear back across the plane that is in focus.
uniform sampler2D t;
uniform vec2 pixel;
uniform float frame;
varying vec2 vUv;
const mat2 golden = mat2(-.737368879,.675490294,-.675490294,-.737368879);
void main(){
  vec4 centre=texture2D(t,vUv);
  float radius=abs(centre.a);
  if(radius<.52){gl_FragColor=centre;return;}
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+frame*.618034));
  float angle=noise*6.2831853;
  vec2 stepDir=vec2(cos(angle),sin(angle));
  vec3 colour=centre.rgb;
  float weight=1.;
  const int count=16;
  for(int i=0;i<count;++i){
    float d=radius*sqrt((float(i)+noise)/float(count));
    vec4 tap=texture2D(t,vUv+pixel*stepDir*d);
    float cover=smoothstep(d-.8,d+.8,abs(tap.a));
    // A sharp surface in front blocks the gathering disk behind it.
    float keep=smoothstep(-1.5,.0,tap.a-centre.a);
    // Both sides of a distant silhouette are out of focus. Let the blur
    // of a barrel cover the sky behind it even when their depths differ.
    float w=centre.a>0.?step(.0,tap.a)*cover*clamp(radius/max(.01,tap.a),.3,1.):max(keep,cover);
    colour+=tap.rgb*w;
    weight+=w;
    stepDir=golden*stepDir;
  }
  gl_FragColor=vec4(mix(centre.rgb,colour/weight,smoothstep(.52,1.48,radius)),1.);
}
