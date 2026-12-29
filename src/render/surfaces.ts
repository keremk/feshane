// Surfaces painted once by the graphics card when the scene opens. Each body receives uv (0-1) and writes
// colour (linear), height in metres, roughness, metalness and occlusion. "M" is the size of the tile in metres.
export interface Surface {
  size: number;
  px?: number;
  body: string;
}
const mortar = 'vec3(.40,.37,.32)';
export const surfaces: Record<string, Surface> = {
  // Alternating courses: rubble stone and three rows of brick, as the walls of Feshane are built
  rubble: {
    size: 3,
    px: 2048,
    body: `
    float band=uv.y*4.,b=fract(band),bi=floor(band);
    float warp=(fbm(uv*9.,vec2(9),3)-.5);
    b+=warp*.05;
    float grit=fbm(uv*150.,vec2(150),3),soft=fbm(uv*22.,vec2(22),4);
    vec3 mo=${mortar}*(.62+.6*grit)*(.8+.4*soft);
    if(b<.70){
      // stones of uneven size, laid in rough rows, with pale mortar nearly level with their faces
      vec2 q=vec2(uv.x*12.+warp*.9+.35*(fbm(uv*30.,vec2(30),2)-.5),bi*3.+b*4.286+warp*.7);
      float row=floor(q.y),ro=h11(row*3.7+1.3);
      vec4 c=cells(vec2(q.x+ro*3.,q.y),vec2(12.),.52);
      float edge=c.x+(soft-.5)*.13+(grit-.5)*.05;
      float e=smoothstep(.035,.12,edge);
      float id=c.y;
      vec3 st=mix(vec3(.33,.315,.28),vec3(.50,.47,.40),id);
      st=mix(st,vec3(.41,.34,.25),step(.70,fract(id*7.3))*.8);
      st=mix(st,vec3(.25,.265,.265),step(.78,fract(id*13.7)));
      float face1=fbm(uv*46.+id*9.,vec2(46),5);
      st*=.45+1.05*face1;
      st*=1.-.5*smoothstep(.62,.75,fbm(uv*70.+id*5.,vec2(70),3));
      vec3 pale=vec3(.44,.42,.365)*(.55+.55*grit)*(.75+.5*soft);
      pale*=1.-.45*smoothstep(.09,.03,edge)*smoothstep(-.05,.035,edge);
      col=mix(pale,st,e);
      h=mix(.010+.006*grit,.014+.012*id+.016*face1,e)-.008*smoothstep(.10,.045,edge)*smoothstep(0.,.045,edge);
      rough=.95;
      ao=mix(.72,1.,smoothstep(.02,.14,abs(edge-.045)));
    } else {
      float y=(b-.70)/.30*3.;
      vec4 k=bond(vec2(uv.x*12.,bi*3.+y+warp*.2),vec2(12.,12.),.45);
      float e=smoothstep(.10,.24,k.x+(grit-.5)*.16);
      vec3 br=mix(vec3(.33,.12,.075),vec3(.46,.20,.12),k.y);
      br=mix(br,vec3(.20,.09,.07),step(.8,fract(k.y*5.7)));
      br*=.65+.7*fbm(uv*60.,vec2(60),3);
      float gone=step(.93,fract(k.y*17.));
      col=mix(mo,br,e*(1.-gone*.8));
      h=e*(.016+.008*k.y)*(1.-gone*.9)+.004*grit;
      rough=.92;ao=mix(.5,1.,smoothstep(0.,.3,k.x));
    }
    float soot=fbm(uv*3.,vec2(3),4);
    col*=mix(.62,1.12,soot);
    `,
  },
  brick: {
    size: 2,
    px: 1024,
    body: `
    float grit=fbm(uv*120.,vec2(120),3),w=fbm(uv*8.,vec2(8),3)-.5;
    vec4 k=bond(vec2(uv.x*8.,uv.y*28.+w*.35),vec2(8.,28.),.1);
    float e=smoothstep(.10,.26,k.x+(grit-.5)*.16);
    vec3 br=mix(vec3(.30,.105,.065),vec3(.45,.19,.11),k.y);
    br=mix(br,vec3(.17,.08,.065),step(.82,fract(k.y*5.7)));
    br*=.6+.8*fbm(uv*50.,vec2(50),3);
    col=mix(${mortar}*(.6+.6*grit),br,e);
    h=e*(.010+.007*k.y)+.003*grit;rough=.93;ao=mix(.5,1.,smoothstep(0.,.28,k.x));
    col*=mix(.6,1.1,fbm(uv*3.,vec2(3),4));
    `,
  },
  // Old limewash: stains, hair cracks, and places where it fell from the brick
  limewash: {
    size: 4,
    px: 2048,
    body: `
    float big=fbm(uv*4.,vec2(4),5),mid=fbm(uv*17.,vec2(17),4),grit=fbm(uv*190.,vec2(190),3);
    vec4 cr=cells(uv*7.+mid*.8,vec2(7),.95);
    float crack=smoothstep(.022,.0,cr.x)*smoothstep(.45,.62,big);
    float fall=smoothstep(.60,.625,big*.72+mid*.34);
    vec3 wash=mix(vec3(.50,.47,.40),vec3(.63,.60,.52),mid);
    wash*=mix(.68,1.08,fbm(vec2(uv.x*30.,uv.y*3.),vec2(30,3),4));
    wash=mix(wash,vec3(.38,.30,.20),smoothstep(.55,.8,fbm(uv*6.+4.,vec2(6),4))*.5);
    vec4 k=bond(vec2(uv.x*16.,uv.y*56.),vec2(16.,56.),.1);
    float e=smoothstep(.08,.26,k.x);
    vec3 br=mix(${mortar}*.8,mix(vec3(.31,.12,.075),vec3(.42,.19,.12),k.y),e)*(.6+.7*grit);
    col=mix(wash*(1.-crack*.55),br,fall);
    h=mix(.018+.006*mid+.0015*grit-crack*.006,e*.007,fall);
    rough=.95;ao=1.-.45*fall*(1.-e)-.3*crack;
    `,
  },
  marble: {
    size: 3,
    px: 1024,
    body: `
    float w=fbm(uv*5.,vec2(5),5);
    float vein=abs(fract(uv.y*7.+w*2.6+.35*fbm(uv*vec2(4,20),vec2(4,20),3))-.5)*2.;
    float v=smoothstep(.0,.55,vein);
    col=mix(vec3(.40,.42,.43),vec3(.66,.65,.61),v);
    col*=mix(.55,1.05,smoothstep(.2,.7,fbm(vec2(uv.x*24.,uv.y*3.),vec2(24,3),5)));
    col=mix(col,vec3(.22,.20,.16),smoothstep(.58,.8,fbm(uv*9.,vec2(9),4))*.6);
    h=.0015*w+.0006*fbm(uv*160.,vec2(160),2);rough=mix(.42,.68,w);
    `,
  },
  // Blocks of the quay wall
  ashlar: {
    size: 4,
    px: 2048,
    body: `
    float w=fbm(uv*7.,vec2(7),4)-.5,grit=fbm(uv*140.,vec2(140),4),pit=fbm(uv*44.,vec2(44),4);
    vec4 k=bond(vec2(uv.x*3.+w*.06,uv.y*7.+w*.13),vec2(3.,7.),.25);
    float e=smoothstep(.015,.075,k.x+(pit-.5)*.05);
    vec3 st=mix(vec3(.41,.39,.33),vec3(.54,.51,.44),k.y)*(.6+.75*pit);
    st*=1.-.45*smoothstep(.56,.72,pit);
    col=mix(vec3(.15,.14,.12),st,e);
    h=e*(.03+.018*k.y)+.018*pit*e-.02*smoothstep(.58,.75,pit)+.002*grit;
    rough=.9;ao=mix(.35,1.,smoothstep(0.,.10,k.x));
    col*=mix(.7,1.1,fbm(uv*3.,vec2(3),4));
    `,
  },
  // Paving of the quay: large worn slabs, grass and grit in the joints
  slabs: {
    size: 6,
    px: 2048,
    body: `
    float w=fbm(uv*8.,vec2(8),4)-.5,grit=fbm(uv*210.,vec2(210),4),pit=fbm(uv*48.,vec2(48),5);
    vec4 k=bond(vec2(uv.x*5.+w*.16,uv.y*9.+w*.2),vec2(5.,9.),.5);
    float e=smoothstep(.02,.085,k.x+(pit-.5)*.08);
    vec3 st=mix(vec3(.34,.325,.285),vec3(.47,.45,.39),k.y)*(.62+.7*pit);
    vec4 cr=cells(uv*5.+w,vec2(5),1.);
    float crack=smoothstep(.014,.002,cr.x)*step(.55,fract(k.y*9.));
    vec3 joint=mix(vec3(.10,.085,.06),vec3(.085,.11,.045),smoothstep(.45,.6,fbm(uv*21.,vec2(21),3)));
    col=mix(joint*(.7+.6*grit),st*(1.-.6*crack),e);
    h=e*(.022+.016*k.y)+.007*pit*e+.002*grit-.01*crack+(1.-e)*.012*fbm(uv*60.,vec2(60),3);
    rough=mix(.97,.78+.12*pit,e);ao=mix(.45,1.,smoothstep(0.,.09,k.x));
    `,
  },
  cobble: {
    size: 2.4,
    px: 1024,
    body: `
    float w=fbm(uv*6.,vec2(6),3)-.5,grit=fbm(uv*130.,vec2(130),4);
    vec4 c=cells(uv*13.+w*.5,vec2(13),.72);
    float dome=smoothstep(0.,.42,c.x),e=smoothstep(.03,.11,c.x+(grit-.5)*.05);
    vec3 st=mix(vec3(.20,.195,.185),vec3(.37,.35,.31),c.y)*(.65+.7*grit);
    st=mix(st,vec3(.24,.19,.15),step(.8,fract(c.y*7.)));
    col=mix(vec3(.105,.088,.065)*(.6+.8*grit),st,e);
    h=.045*dome+.004*grit;rough=mix(.98,.70,e);ao=mix(.38,1.,smoothstep(0.,.16,c.x));
    `,
  },
  // Trodden earth: ruts, small stones, dead grass
  earth: {
    size: 7,
    px: 2048,
    body: `
    float a=fbm(uv*6.,vec2(6),6),b=fbm(uv*31.,vec2(31),5),grit=fbm(uv*230.,vec2(230),4);
    vec4 c=cells(uv*64.,vec2(64),.95);
    float peb=step(.80,c.y)*smoothstep(.03,.22,c.x);
    vec3 mud=mix(vec3(.115,.088,.058),vec3(.215,.172,.118),a*.7+b*.4);
    vec3 gr=mix(vec3(.065,.075,.030),vec3(.135,.125,.055),grit);
    float g=smoothstep(.50,.62,fbm(uv*9.+3.,vec2(9),5)+.18*(b-.5));
    col=mix(mud,gr,g*.8)*(.7+.6*grit);
    col=mix(col,vec3(.30,.28,.245)*(.6+.6*grit),peb);
    h=.075*a+.028*b+.006*grit+.014*peb+g*.018*grit;rough=.97;ao=.75+.25*b;
    `,
  },
  // Eight boards, grain upright
  boards: {
    size: 1.6,
    px: 1024,
    body: `
    float x=uv.x*8.,id=h11(floor(x)*3.7+1.),f=fract(x);
    float along=uv.y+id*7.;
    float grain=fbm(vec2(uv.x*150.+id*40.,uv.y*5.),vec2(150,5),4),ring1=fbm(vec2(uv.x*36.,uv.y*2.),vec2(36,2),4);
    float crack=smoothstep(.72,.80,fbm(vec2(uv.x*90.+id*9.,uv.y*2.),vec2(90,2),3));
    float gap=smoothstep(.0,.05,min(f,1.-f));
    vec3 w=mix(vec3(.17,.135,.098),vec3(.33,.28,.215),grain*.65+id*.35);
    w=mix(w,vec3(.30,.295,.275),smoothstep(.4,.7,ring1)*.55);
    col=w*(1.-.6*crack)*mix(.25,1.,gap);
    float yb=fract(uv.y+id);vec2 nl=vec2((abs(f-.5)-.3)*.2,(abs(yb-.5)-.44)*1.6);
    float nail=smoothstep(.011,.006,length(nl));
    col=mix(col,vec3(.09,.06,.045),nail);
    h=gap*.008+.0022*grain-.004*crack+.003*id;rough=.88;ao=mix(.4,1.,gap);
    `,
  },
  // Sawn wood without joints: hulls, crates, furniture
  timber: {
    size: 1.2,
    px: 1024,
    body: `
    float grain=fbm(vec2(uv.x*6.,uv.y*130.),vec2(6,130),5),big=fbm(vec2(uv.x*3.,uv.y*18.),vec2(3,18),4);
    vec4 kn=cells(vec2(uv.x*3.,uv.y*5.),vec2(3,5),.9);
    float kd=length(kn.zw*vec2(1.,3.)),knot=smoothstep(.16,.06,kd)*step(.72,kn.y);
    col=mix(vec3(.30,.225,.145),vec3(.50,.40,.28),grain*.6+big*.5);
    col=mix(col,vec3(.13,.085,.05),knot*.8);
    col*=.72+.45*fbm(uv*7.,vec2(7),4);
    h=.0014*grain+.001*big;rough=.80;
    `,
  },
  // Overlapping weatherboards of the wooden houses, almost bare after decades without paint
  siding: {
    size: 2.4,
    px: 1024,
    body: `
    float y=uv.y*13.,f=fract(y),id=h11(floor(y)*5.1+2.);
    float grain=fbm(vec2(uv.x*7.+id*5.,uv.y*170.),vec2(7,170),4),stain=fbm(vec2(uv.x*26.,uv.y*3.),vec2(26,3),4);
    float joint=smoothstep(.0,.006,abs(fract(uv.x*1.+id)-.5));
    vec3 w=mix(vec3(.30,.265,.22),vec3(.50,.465,.40),grain*.7+id*.3);
    col=w*mix(.55,1.1,stain)*mix(.35,1.,smoothstep(0.,.14,1.-f))*mix(.5,1.,joint);
    h=.018*(1.-f)+.0016*grain;rough=.9;ao=mix(.45,1.,smoothstep(0.,.2,1.-f));
    `,
  },
  // Round Ottoman tiles, laid in rows
  tiles: {
    size: 2,
    px: 1024,
    body: `
    float x=uv.x*10.,y=uv.y*6.,ix=floor(x),fx=fract(x);
    float up=1.-abs(fx*2.-1.);float cover=step(.5,mod(ix,2.)+.0);
    float iy=floor(y+h11(ix*2.3)*.18),fy=fract(y+h11(ix*2.3)*.18),id=h21(vec2(ix,mod(iy,6.))+2.);
    float r=sqrt(max(0.,1.-pow(fx*2.-1.,2.)));
    vec3 t=mix(vec3(.27,.115,.07),vec3(.44,.215,.13),id);
    t=mix(t,vec3(.17,.15,.10),smoothstep(.45,.75,fbm(uv*11.,vec2(11),5))*.8);
    t*=.6+.7*fbm(uv*70.,vec2(70),3);
    float edge=smoothstep(0.,.10,fy);
    col=t*mix(.3,1.,mix(1.-r*.75,r,cover))*mix(.45,1.,edge);
    h=mix(.05-.05*r,.05+.055*r,cover)+.014*(1.-fy);rough=.92;ao=mix(.4,1.,mix(1.-r*.7,r*.6+.4,cover)*edge);
    `,
  },
  // Tinned sheets with standing seams, rust in the laps
  sheet: {
    size: 3,
    px: 1024,
    body: `
    float x=uv.x*5.,f=fract(x),id=h21(vec2(floor(x),floor(uv.y*2.+h11(floor(x)))));
    float seam=smoothstep(.035,.012,min(f,1.-f)),lap=smoothstep(.012,.004,abs(fract(uv.y*2.+h11(floor(x)))-.5));
    float r=fbm(uv*8.,vec2(8),6),st=fbm(vec2(uv.x*50.,uv.y*3.),vec2(50,3),4);
    float rust=smoothstep(.52,.70,r*.75+st*.28+lap*.12+seam*.05);
    vec3 z=mix(vec3(.20,.21,.215),vec3(.33,.335,.33),id*.5+st*.5);
    col=mix(z,mix(vec3(.17,.075,.035),vec3(.30,.145,.07),st),rust);
    h=seam*.022+lap*.004+.004*fbm(uv*5.,vec2(5),3)+rust*.0015*r;
    rough=mix(.52+.2*st,.95,rust);metal=mix(.75,.05,rust);ao=1.-.2*seam;
    `,
  },
  iron: {
    size: 1,
    px: 1024,
    body: `
    float r=fbm(uv*7.,vec2(7),6),g=fbm(uv*90.,vec2(90),4),rust=smoothstep(.55,.68,r+.15*(g-.5));
    col=mix(vec3(.075,.078,.075)*(.8+.4*g),mix(vec3(.12,.05,.025),vec3(.26,.12,.055),g),rust);
    h=.0012*g+rust*.0016*g+.0008*r;rough=mix(.50+.15*g,.94,rust);metal=mix(.55,.05,rust);
    `,
  },
  steel: {
    size: .8,
    px: 512,
    body: `
    float s=fbm(vec2(uv.x*90.,uv.y*4.),vec2(90,4),3),b=fbm(uv*6.,vec2(6),5);
    col=mix(vec3(.16,.165,.175),vec3(.30,.305,.31),s*.5+b*.5);
    float rust=smoothstep(.60,.72,b);col=mix(col,vec3(.20,.095,.045),rust*.75);
    h=.0002*s+.0004*b;rough=mix(.34+.2*b,.85,rust);metal=mix(.95,.2,rust);
    `,
  },
  brass: {
    size: .8,
    px: 512,
    body: `float b=fbm(uv*7.,vec2(7),5),s=fbm(uv*60.,vec2(60),3);col=mix(vec3(.60,.42,.17),vec3(.33,.22,.09),smoothstep(.4,.7,b));h=.0002*s;rough=.30+.3*b;metal=.95;`,
  },
  // Paint on metal, chipped and dusty. White here; the parts bring the colour.
  paint: {
    size: 1.4,
    px: 1024,
    body: `
    float a=fbm(uv*6.,vec2(6),5),g=fbm(uv*110.,vec2(110),4),st=fbm(vec2(uv.x*40.,uv.y*4.),vec2(40,4),4);
    float chip=smoothstep(.70,.72,fbm(uv*38.,vec2(38),5));
    vec3 pt=vec3(.80)*(.75+.35*a)*(.9+.2*g);
    pt=mix(pt,vec3(.62,.54,.42),smoothstep(.45,.8,st)*.35);
    col=mix(pt,vec3(.20,.12,.08),chip);
    h=.0006*g-chip*.0008;rough=mix(.46+.28*a,.9,chip);metal=0.;
    `,
  },
  canvas: {
    size: 1,
    px: 1024,
    body: `
    vec2 t=uv*220.;float wv=.5+.25*sin(t.x*6.2832)*sin(t.y*6.2832)+.25*sin((t.x+t.y)*3.1416);
    float a=fbm(uv*5.,vec2(5),5),st=fbm(uv*13.,vec2(13),4);
    col=mix(vec3(.62,.60,.52),vec3(.86,.83,.74),a)*(.82+.25*wv);
    col*=mix(1.,.6,smoothstep(.55,.75,st));
    h=.0007*wv+.006*fbm(uv*4.,vec2(4),4);rough=.96;
    `,
  },
  rubber: { size: 0.6, px: 512, body: `float a=fbm(uv*8.,vec2(8),5),g=fbm(uv*90.,vec2(90),3);col=mix(vec3(.028),vec3(.10,.09,.075),smoothstep(.4,.75,a))*(.8+.4*g);h=.0015*g;rough=.88;` },
  leather: {
    size: 0.5,
    px: 512,
    body: `vec4 c=cells(uv*46.,vec2(46),.9);float a=fbm(uv*5.,vec2(5),4);col=mix(vec3(.10,.050,.026),vec3(.21,.11,.06),a);h=.0009*smoothstep(0.,.3,c.x);rough=.55+.2*a;`,
  },
  // Cloth of folded uniforms and sacks
  sack: {
    size: 0.7,
    px: 512,
    body: `vec2 t=uv*90.;float wv=max(sin(t.x*6.2832),sin(t.y*6.2832+3.14*mod(floor(t.x*2.),2.)));float a=fbm(uv*6.,vec2(6),4);col=mix(vec3(.28,.22,.145),vec3(.44,.365,.25),a)*(.75+.25*wv);h=.0012*wv+.004*a;rough=.98;`,
  },
  rope: { size: 0.12, px: 256, body: `float d=sin((uv.x*3.+uv.y*3.)*6.2832);float f=fbm(uv*vec2(40),vec2(40),3);col=mix(vec3(.16,.125,.08),vec3(.36,.30,.205),.5+.5*d)*(.7+.5*f);h=.003*d;rough=.97;ao=.7+.3*d;` },
  bark: {
    size: 1.5,
    px: 512,
    body: `vec4 c=cells(vec2(uv.x*14.,uv.y*4.)+fbm(uv*8.,vec2(8),3),vec2(14,4),.9);float g=fbm(uv*60.,vec2(60),3);float e=smoothstep(0.,.25,c.x);col=mix(vec3(.05,.04,.03),vec3(.20,.17,.13),e)*(.6+.7*g);h=.03*e+.004*g;rough=.96;ao=mix(.4,1.,e);`,
  },
  lead: { size: 2, px: 512, body: `float a=fbm(uv*6.,vec2(6),5),x=uv.x*4.,s=smoothstep(.05,.02,min(fract(x),1.-fract(x)));col=mix(vec3(.17,.185,.195),vec3(.30,.315,.325),a);h=.02*s+.003*a;rough=.62;metal=.35;` },
  plain: { size: 2, px: 512, body: `float a=fbm(uv*5.,vec2(5),5),g=fbm(uv*70.,vec2(70),3);col=vec3(.75)*(.75+.35*a)*(.9+.2*g);h=.002*g;rough=.9;` },
};
