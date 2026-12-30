// A small oil flame inside the scanned glass. Trace the thickness of the
// luminous gas. The cool base and the darker centre move with the wick.
varying vec3 local, direction;
varying float phase;
uniform float time;

void main() {
  vec3 ray = normalize(direction);
  vec3 back = (sign(ray) * vec3(.018, .027, .017) - local) / (ray + 1.e-7);
  float stepSize = min(back.x, min(back.y, back.z)) / 16.;
  float t = time * 8. + phase;
  float height = .044 + .0021 * sin(1.63*t) + .0024 * cos(.74*t);
  vec3 light = vec3(0.);
  for (int i = 0; i < 16; ++i) {
    vec3 p = local + ray * (float(i)+.5) * stepSize;
    float u = (p.y + .023) / height;
    if (u <= 0. || u >= 1.) continue;
    vec2 lean = vec2(.0038 * sin(t-u*1.52) + .0013 * cos(2.2*t-u*5.2),
                     .0023 * cos(.83*t-u*2.) + .0017 * sin(2.8*t-u*4.4));
    vec2 xy = (p.xz - lean*u*u) * vec2(.92, 1.16);
    float rad = .014 * pow(u,.24) * pow(1.-u,.83);
    float r = length(xy) / rad;
    float gas = (1.-smoothstep(.72,1.14,r))*smoothstep(0.,.085,u);
    float core = smoothstep(.055,.37,u) * (1.-smoothstep(.47,.99,u));
    float inner = 1.-smoothstep(.1,.94,r);
    float oxygen = (1.-smoothstep(.095,.185,u)) * smoothstep(.28,.92,r);
    float vapour = inner * (1.-smoothstep(.14,.41,u));
    vec3 heat = mix(vec3(3.35,.86,.077), vec3(10.2,6.,2.15), core * (.38+.62*inner));
    heat = mix(heat, vec3(.18,.48,1.13), oxygen);
    light += heat * gas * (1.-.98*vapour) * smoothstep(0.,.16,1.-u);
  }
  light *= stepSize * 78.;
  if (dot(light,vec3(1.)) < .018) discard;
  gl_FragColor = vec4(light,1.);
}
