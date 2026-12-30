// Surfaces put together once by the graphics card when the scene opens, from photo-scans (Poly Haven, CC0) and from
// patterns drawn in code. Each body receives uv (0-1) and writes colour (linear), h: height in metres, rough, metal and
// ao. A scan k is read with Ck (colour), Nk (slope), Ak (occlusion, roughness, metal) and Hk (height, 0-1); nxy is the
// slope taken from the scans, and "hb" is a height that still has to be turned into a slope.
export interface Surface {
  size: number;
  px?: number;
  scans?: string[];
  // Metal is kept instead of occlusion
  metal?: boolean;
  // Depth of the relief in metres that is drawn with parallax
  deep?: number;
  body: string;
}
export const surfaces: Record<string, Surface> = {
  // Alternating courses: rubble stone and three rows of brick, as the walls of Feshane are built
  rubble: {
    size: 4,
    px: 4096,
    scans: ['old_stone_wall', 'medieval_red_brick'],
    deep: 0.035,
    body: `
    float warp=fbm(uv*12.,vec2(12),3)-.5,soot=fbm(uv*3.,vec2(3),5),grit=fbm(uv*22.,vec2(22),4);
    float band=uv.y*5.,b=fract(band),bi=floor(band);
    vec2 a=uv*2.+vec2(h11(bi*3.1)*.83,h11(bi*7.7)*.61),q=uv*2.+vec2(h11(bi*5.3)*.7,.02);
    vec3 cs=C0(a);float l=dot(cs,vec3(.3,.6,.1));cs=mix(vec3(l),cs,.72)*vec3(1.02,1.,.96)*1.12;
    float hs=H0(a),hb1=H1(q);
    float e=(b-.70)*4./5.+warp*.035;e=min(e,(1.-b)*4./5.+warp*.03);
    float k=smoothstep(-.012,.012,e+(hb1-hs)*.03);
    vec3 cb=C1(q)*vec3(1.02,.92,.88);
    col=mix(cs,cb,k);nxy=mix(N0(a),N1(q),k);
    vec3 m=mix(A0(a),A1(q),k);ao=m.r;rough=m.g;
    h=mix(hs,hb1*.8+.1,k)*.035;
    // mortar smeared over the join, old repairs, soot
    float smear=smoothstep(.030,.0,abs(e+warp*.03))*smoothstep(.45,.62,grit);
    col=mix(col,vec3(.34,.31,.26)*(.7+.6*grit),smear*.7);nxy*=1.-.5*smear;
    float patch1=smoothstep(.66,.70,fbm(uv*5.+3.,vec2(5),5));
    col=mix(col,vec3(.36,.335,.28)*(.6+.7*grit),patch1*.75);nxy*=1.-.55*patch1;h=mix(h,.030,patch1*.6);
    col*=mix(.55,1.12,soot);
    `,
  },
  brick: {
    size: 4,
    px: 2048,
    scans: ['medieval_red_brick'],
    deep: 0.02,
    body: `
    vec2 a=uv*2.;float s=fbm(uv*3.,vec2(3),5),g=fbm(uv*26.,vec2(26),4);
    col=C0(a)*vec3(1.,.9,.86);nxy=N0(a);vec3 m=A0(a);ao=m.r;rough=m.g;h=H0(a)*.02;
    col*=mix(.42,1.12,s);
    float lime=smoothstep(.60,.78,fbm(vec2(uv.x*20.,uv.y*5.),vec2(20,5),5));col=mix(col,vec3(.42,.38,.32)*(.6+.6*g),lime*.4);
    `,
  },
  // Old limewash: stains, cracks, and places where it fell from the brick
  limewash: {
    size: 5.55,
    px: 2048,
    scans: ['damaged_plaster', 'worn_mossy_plasterwall'],
    deep: 0.02,
    body: `
    vec2 a=uv*3.,q=uv*3.+.4;float big=fbm(uv*4.,vec2(4),5),g=fbm(uv*40.,vec2(40),4);
    float k=smoothstep(.44,.56,big+(H0(a)-.5)*.12);
    vec3 c0=C0(a),c1=C1(q)*vec3(1.5,1.42,1.22);
    col=mix(c1,c0,k);nxy=mix(N1(q),N0(a),k);vec3 m=mix(A1(q),A0(a),k);ao=m.r;rough=m.g;h=mix(.75+.2*H1(q),H0(a),k)*.02;
    float run=fbm(vec2(uv.x*44.,uv.y*4.),vec2(44,4),5);
    col*=mix(.55,1.1,smoothstep(.25,.7,run))*(.8+.4*g);
    `,
  },
  // Weathered marble of the gate: veins, soot under the ledges, lichen
  marble: {
    size: 3,
    px: 2048,
    scans: ['worn_mossy_plasterwall'],
    body: `
    float w=fbm(uv*5.,vec2(5),6);
    float vein=abs(fract(uv.y*3.+uv.x*2.+w*4.6+.6*fbm(uv*vec2(4,20),vec2(4,20),4))-.5)*2.;
    float v=smoothstep(.0,.5,vein);vec2 a=uv*2.;vec3 d=C0(a);float dl=dot(d,vec3(.33));
    col=mix(vec3(.53,.535,.52),vec3(.62,.605,.555),v)*(.9+.2*fbm(uv*17.,vec2(17),4));
    float dirt=smoothstep(.30,.10,dl)*.75+.25*smoothstep(.45,.75,fbm(uv*9.,vec2(9),5));
    col=mix(col,col*vec3(.57,.53,.46),clamp(dirt,0.,1.));
    col*=mix(.79,1.13,smoothstep(.2,.62,fbm(vec2(uv.x*14.,uv.y*4.),vec2(14,4),6)));
    col*=1.-.14*smoothstep(.095,.005,vein);
    nxy=N0(a)*.31;h=0.;hb=.00046*w;rough=mix(.34,.75,clamp(dirt+.1,0.,1.));ao=1.;
    `,
  },
  // Blocks of the quay wall
  ashlar: {
    size: 3,
    px: 2048,
    scans: ['large_sandstone_blocks_01'],
    deep: 0.03,
    body: `
    vec3 m=A0(uv);col=C0(uv);float l=dot(col,vec3(.3,.6,.1));col=mix(vec3(l),col,.6)*.95;
    nxy=N0(uv);ao=m.r;rough=m.g;h=H0(uv)*.03;col*=mix(.6,1.1,fbm(uv*3.,vec2(3),4));
    `,
  },
  // One block of stone without joints: copings, sills, steps
  stone: {
    size: 2.4,
    px: 1024,
    scans: ['worn_mossy_plasterwall', 'large_sandstone_blocks_01'],
    body: `
    vec2 a=uv*2.;col=C0(a)*vec3(1.35,1.26,1.06);nxy=N0(a)*1.3;vec3 m=A0(a);ao=m.r;rough=m.g*1.05;
    float p=fbm(uv*60.,vec2(60),4),g=fbm(uv*7.,vec2(7),5);hb=.004*p-.004*smoothstep(.62,.75,fbm(uv*30.,vec2(30),4));
    col*=(.75+.5*p)*mix(.6,1.1,g);
    `,
  },
  // Trodden earth and mud
  earth: { size: 2.6, px: 2048, scans: ['brown_mud_02', 'brown_mud_leaves_01'], deep: 0.03, body: `
    vec2 a=uv*2.;float k=smoothstep(.45,.6,fbm(uv*3.,vec2(3),5));
    col=mix(C0(a),C1(a)*vec3(.9,.95,.85),k);nxy=mix(N0(a),N1(a),k);vec3 m=mix(A0(a),A1(a),k);ao=m.r;rough=m.g;h=mix(H0(a),H1(a),k)*.03;` },
  // Old boards, grain upright
  boards: {
    size: 1.8,
    px: 2048,
    scans: ['weathered_planks'],
    deep: 0.008,
    body: `
    vec3 m=A0(uv);col=C0(uv);float l=dot(col,vec3(.3,.6,.1));
    float g=fbm(vec2(uv.x*30.,uv.y*3.),vec2(30,3),5);
    col=mix(col,vec3(l)*vec3(1.12,1.08,1.),.45)*2.1*mix(.65,1.15,g);nxy=N0(uv);ao=m.r;rough=m.g;h=H0(uv)*.008;
    `,
  },
  // Wood without joints: chests, posts, furniture. The grain runs along u
  timber: {
    size: 2,
    px: 2048,
    scans: ['rough_wood', 'wood_planks_dirt'],
    body: `
    vec2 a=vec2(uv.y,-uv.x)*vec2(2.,1.);
    vec3 m=A0(a);vec3 c=C0(a);float l=dot(c,vec3(.3,.6,.1));vec2 n=N0(a);
    float g=fbm(vec2(uv.x*3.,uv.y*60.),vec2(3,60),5),d=fbm(uv*5.,vec2(5),5);
    col=mix(vec3(l)*vec3(1.3,1.1,.84),c,.35)*2.6*mix(.7,1.15,g);col*=mix(.55,1.1,smoothstep(.25,.65,d));
    nxy=vec2(-n.y,n.x);ao=m.r;rough=m.g;h=0.;
    `,
  },
  // Overlapping weatherboards of the wooden houses
  siding: {
    size: 2.4,
    px: 1024,
    scans: ['weathered_plank_siding'],
    deep: 0.02,
    body: `
    vec3 m=A0(uv);col=C0(uv);float l=dot(col,vec3(.3,.6,.1));
    col=mix(col,vec3(l)*vec3(1.1,1.05,.98),.5)*1.9*mix(.6,1.15,fbm(vec2(uv.x*26.,uv.y*3.),vec2(26,3),4));
    nxy=N0(uv);ao=m.r;rough=m.g;h=H0(uv)*.02;
    `,
  },
  // Individual barrel tiles already have a curved profile, lips and joints.
  clay: {
    size: .9,
    px: 1024,
    scans: ['worn_mossy_plasterwall'],
    body: `
    float grain=fbm(uv*83.,vec2(83),4), wear=fbm(uv*7.,vec2(7),6);
    vec3 m=A0(uv);
    float moss=smoothstep(.57,.72,wear+.18*(grain-.5));
    col=mix(vec3(.86),vec3(.39,.5,.31),moss)*(.73+.53*grain)*(.65+.9*dot(C0(uv),vec3(.33)));
    rough=.59+.22*m.g;ao=.24+.76*m.r;
    hb=.0004*grain+.0015*moss;nxy=.39*N0(uv);
    `,
  },
  tiles: {
    size: 2,
    px: 1024,
    scans: ['clay_roof_tiles_02'],
    deep: 0.04,
    body: `
    vec3 m=A0(uv);col=C0(uv)*vec3(.82,.74,.68);col=mix(col,vec3(.17,.16,.10),smoothstep(.42,.72,fbm(uv*9.,vec2(9),5))*.72);
    nxy=N0(uv);ao=m.r;rough=m.g;h=H0(uv)*.04;
    `,
  },
  // Corrugated and flat tin, rust in the laps
  sheet: {
    size: 2,
    px: 2048,
    scans: ['worn_corrugated_iron', 'rusty_metal_05'],
    metal: true,
    deep: 0.012,
    body: `
    vec2 a=uv;float r=fbm(uv*3.,vec2(3),6)*.45+fbm(vec2(uv.x*30.,uv.y*9.),vec2(30,9),6)*.55;vec3 z=C0(a),o=C1(uv);float rust=smoothstep(.44,.64,r+.14*(o.r-.2));
    float l=dot(z,vec3(.33));o=mix(vec3(dot(o,vec3(.33))),o,.62)*vec3(.72,.60,.52);
    col=mix(vec3(l)*vec3(.92,.96,1.)*.72,o*1.15,rust);nxy=N0(a);vec3 m=A0(a);ao=m.r;col*=mix(.6,1.,m.r);
    rough=mix(max(m.g,.42),.92,rust);metal=mix(.8,.05,rust);h=H0(a)*.012;
    `,
  },
  iron: {
    size: 1.2,
    px: 1024,
    scans: ['rusty_metal_05', 'rusty_metal_04'],
    metal: true,
    body: `
    float r=fbm(uv*5.,vec2(5),6),g=fbm(uv*60.,vec2(60),4),k=smoothstep(.44,.60,r+.12*(g-.5));
    col=mix(vec3(.050,.050,.048)*(.7+.7*g)+C1(uv)*.08,mix(vec3(dot(C0(uv),vec3(.33))),C0(uv),.6)*vec3(.72,.64,.58),k);nxy=mix(N1(uv),N0(uv),k);hb=.0006*g;
    rough=mix(.46+.22*g,.93,k);metal=mix(.7,.04,k);
    `,
  },
  // Rolled iron of the roof: seventy years of soot and thin even rust over old red lead
  truss: {
    size: 2.6,
    px: 1024,
    scans: ['rusty_metal_05'],
    body: `
    float a=fbm(uv*7.,vec2(7),6),g=fbm(uv*110.,vec2(110),4),m=fbm(uv*34.,vec2(34),5);float l=dot(C0(uv*2.),vec3(.33));
    col=mix(vec3(.070,.063,.056),vec3(.128,.088,.063),smoothstep(.36,.66,m*.65+a*.35))*(.7+.45*g+.6*l);
    nxy=N0(uv*2.)*.7;hb=.0004*g;rough=.84+.1*g;metal=0.;ao=1.;
    `,
  },
  // Blued steel of the arms: worn bright at the edges, brown where hands and damp have been
  steel: {
    size: .8,
    px: 1024,
    metal: true,
    body: `
    float s=fbm(vec2(uv.x*140.,uv.y*6.),vec2(140,6),4),b=fbm(uv*6.,vec2(6),6),sp=fbm(uv*90.,vec2(90),4);
    float rust=smoothstep(.52,.66,b+.25*(sp-.5));
    col=mix(vec3(.085,.09,.10),vec3(.21,.215,.225),smoothstep(.45,.75,s)*.55+b*.25);
    col=mix(col,mix(vec3(.13,.055,.025),vec3(.25,.12,.055),sp),rust*.85);
    hb=.00005*s+.00025*rust*sp;rough=mix(.32+.22*b,.88,rust);metal=mix(.92,.12,rust);
    `,
  },
  // Paint on metal: chipped, streaked with rust. White here; the parts bring the colour.
  paint: {
    size: 1.6,
    px: 2048,
    scans: ['rusty_metal_02', 'rusty_metal_05'],
    body: `
    vec3 c=C0(uv),o=C1(uv);float l=dot(c,vec3(.3,.6,.1));o=mix(vec3(dot(o,vec3(.33))),o,.55)*vec3(.80,.70,.62);
    float g=fbm(uv*70.,vec2(70),4),a=fbm(uv*4.,vec2(4),5),st=fbm(vec2(uv.x*36.,uv.y*3.),vec2(36,3),5),st2=fbm(vec2(uv.x*90.,uv.y*6.),vec2(90,6),3);
    float w=.42*a+.58*fbm(uv*44.,vec2(44),6);float chip=smoothstep(.605,.622,w),halo=smoothstep(.53,.61,w);
    vec3 pt=vec3(.74)*(.74+.34*a)*(.88+.24*g)*(.86+.5*l);pt=mix(pt,pt*vec3(.74,.60,.48),halo*.7);
    // rust that ran down from the chips, soot, greasy hands
    pt=mix(pt,pt*vec3(.70,.55,.42),smoothstep(.56,.72,st)*smoothstep(.4,.6,a)*.6);pt*=mix(1.,.70,smoothstep(.45,.8,st2*.5+st*.5));
    col=mix(pt,mix(vec3(.052,.046,.042),o*.62,smoothstep(.40,.6,g)),chip);
    nxy=N0(uv)*.5;hb=.0004*g-chip*.0010;rough=mix(.46+.3*a+.18*halo,.92,chip);metal=0.;ao=1.;
    `,
  },
  canvas: {
    size: 1.5,
    px: 2048,
    scans: ['rough_linen', 'worn_mossy_plasterwall'],
    body: `
    vec2 a=uv*3.;float l=dot(C0(a),vec3(.33)),b=fbm(uv*4.,vec2(4),6),st=fbm(uv*9.,vec2(9),5),d=dot(C1(uv),vec3(.33));
    col=mix(vec3(.60,.57,.48),vec3(.80,.77,.67),b)*(.55+1.1*l);
    col*=mix(1.,.45,smoothstep(.5,.72,st))*mix(.7,1.1,smoothstep(.12,.4,d));
    float ring=smoothstep(.03,.0,abs(st-.52));col*=1.-.25*ring;
    nxy=N0(a);hb=.010*fbm(uv*5.,vec2(5),4);rough=.95;ao=A0(a).r;
    `,
  },
  leather: { size: 0.8, px: 1024, scans: ['brown_leather'], body: `
    vec3 q=C0(uv*3.);col=mix(vec3(dot(q,vec3(.33))),q,.6)*mix(.35,.95,fbm(uv*6.,vec2(6),5));nxy=N0(uv*3.)*.35;vec3 m=A0(uv*3.);ao=mix(1.,m.r,.4);rough=mix(m.g,.9,smoothstep(.4,.7,fbm(uv*9.,vec2(9),4))*.7);` },
  // Sacking
  sack: { size: 0.8, px: 1024, scans: ['hessian_230'], body: `
    vec2 a=uv*3.;float d=fbm(uv*4.,vec2(4),5);col=C0(a)*mix(.45,1.05,d);nxy=N0(a);vec3 m=A0(a);ao=m.r;rough=.97;hb=.006*fbm(uv*5.,vec2(5),3);` },
  bark: { size: 1.4, px: 1024, scans: ['bark_platanus'], deep: 0.015, body: `col=C0(uv);nxy=N0(uv);vec3 m=A0(uv);ao=m.r;rough=m.g;h=H0(uv)*.015;` },
  // Stocks of the rifles: oiled walnut, dark with handling, dented
  walnut: {
    size: 0.9,
    px: 1024,
    body: `
    float w=fbm(uv*vec2(3.,8.),vec2(3,8),5),f=fbm(vec2(uv.x*6.+w,uv.y*150.),vec2(6,150),4),p=fbm(vec2(uv.x*40.,uv.y*400.),vec2(40,400),2);
    float ring1=.5+.5*sin((uv.y*14.+w*5.)*6.2832);
    col=mix(vec3(.060,.034,.020),vec3(.178,.106,.060),f*.5+ring1*.3+.2*w);
    col*=.75+.45*fbm(uv*9.,vec2(9),4);col*=1.-.45*smoothstep(.62,.75,p);
    float dent=smoothstep(.70,.74,fbm(uv*26.,vec2(26),4));col=mix(col,vec3(.30,.19,.11),dent*.55);
    hb=.00018*f-.0005*dent-.0002*smoothstep(.6,.75,p);rough=.46+.28*fbm(uv*7.,vec2(7),4)+.15*dent;
    `,
  },
  brass: {
    size: .8,
    metal: true,
    px: 512,
    body: `float b=fbm(uv*7.,vec2(7),5),s=fbm(uv*60.,vec2(60),3);col=mix(vec3(.60,.42,.17),vec3(.33,.22,.09),smoothstep(.4,.7,b));hb=.0002*s;rough=.30+.3*b;metal=.95;`,
  },
  rubber: { size: 0.6, px: 512, body: `float a=fbm(uv*8.,vec2(8),5),g=fbm(uv*90.,vec2(90),3);col=mix(vec3(.028),vec3(.10,.09,.075),smoothstep(.4,.75,a))*(.8+.4*g);hb=.0015*g;rough=.88;` },
  rope: { size: 0.12, px: 256, body: `float d=sin((uv.x*3.+uv.y*3.)*6.2832);float f=fbm(uv*vec2(40),vec2(40),3);col=mix(vec3(.16,.125,.08),vec3(.36,.30,.205),.5+.5*d)*(.7+.5*f);hb=.003*d;rough=.97;ao=.7+.3*d;` },
  lead: { size: 2, px: 512, body: `float a=fbm(uv*6.,vec2(6),5),x=uv.x*4.,s=smoothstep(.05,.02,min(fract(x),1.-fract(x)));col=mix(vec3(.17,.185,.195),vec3(.30,.315,.325),a);hb=.02*s+.003*a;rough=.62;metal=.35;` },
  plain: { size: 2, px: 512, body: `float a=fbm(uv*5.,vec2(5),5),g=fbm(uv*70.,vec2(70),3);col=vec3(.75)*(.75+.35*a)*(.9+.2*g);hb=.002*g;rough=.9;` },
};

// The layers of the ground, chosen for each point by the shader of the yard: size of the tile, depth of the relief
export const layers = [
  { scan: 'cobblestone_floor_04', size: 1.5, deep: 0.045 },
  { scan: 'brown_mud_02', size: 1.3, deep: 0.03 },
  { scan: 'muddy_tracks', size: 2.25, deep: 0.05 },
  { scan: 'leaves_forest_ground', size: 1.3, deep: 0.02 },
  { scan: '', size: 6, deep: 0.03 },
];
// Paving of the quay and of the hall: large slabs of uneven size, worn hollow, chipped, some sunk or gone
export const paving = {
  scans: ['worn_mossy_plasterwall', 'brown_mud_02'],
  body: `
    vec2 w=vec2(fbm(uv*7.,vec2(7),4),fbm(uv*7.+3.,vec2(7),4))-.5,w2=vec2(fbm(uv*34.,vec2(34),4),fbm(uv*34.+9.,vec2(34),4))-.5;
    float pit=fbm(uv*70.,vec2(70),5),grit=fbm(uv*260.,vec2(260),3);
    // courses of different width
    float yy=uv.y*7.+w.y*.10+w2.y*.05;float cy=floor(yy);
    float cut=.36+.28*h11(mod(cy,7.)*5.1);float half1=step(cut,fract(yy));
    float ry=mod(cy,7.)*2.+half1,fy=half1>.5?(fract(yy)-cut)/(1.-cut):fract(yy)/cut,wy=(half1>.5?1.-cut:cut)*6./7.;
    float nx=4.+floor(h11(ry*3.3)*3.);float xx=uv.x*nx+h11(ry*9.1)*.9+w.x*.12+w2.x*.05;
    float cx=floor(xx),fx=fract(xx),jt=.5+(h21(vec2(mod(cx,nx),ry))-.5)*.0;
    float id=h21(vec2(mod(cx+.5,nx),ry)+4.7),id2=fract(id*17.3),id3=fract(id*71.7);
    float dx=min(fx,1.-fx)*6./nx,dy=min(fy,1.-fy)*wy;
    // rounded corners and broken edges
    float rr=.05+.05*id2;vec2 dc=max(rr-vec2(dx,dy),0.);float d=min(min(dx,dy),rr-length(dc));
    d+=(w2.x+w2.y)*.030+(pit-.5)*.012;
    float bite=smoothstep(.60,.70,fbm(uv*16.+id*3.,vec2(16),5))*step(.45,id3);d-=bite*.05*smoothstep(.14,.0,min(dx,dy));
    float e=smoothstep(.006,.022,d),dome=smoothstep(.0,.09,d);
    float ca=id*6.2832;vec2 a=uv*3.+vec2(id,id2)*3.;
    vec3 st=C0(a);float l=dot(st,vec3(.33));st=mix(vec3(l),st,.5)*mix(vec3(1.05,1.02,.95),vec3(1.25,1.16,.98),id2)*mix(.75,1.25,id3);
    st*=.7+.6*pit;st=mix(st,st*vec3(.6,.62,.5),smoothstep(.5,.72,fbm(uv*11.,vec2(11),5))*.6);
    vec4 cr=cells(uv*4.+w*.7+w2*.16,vec2(4),1.);float crack=smoothstep(.012,.0,cr.x)*step(.52,id2);
    vec3 mud=C1(uv*4.);float mh=H1(uv*4.);
    float tilt=(fx-.5)*(id-.5)+(fy-.5)*(id2-.5);
    float sunk=step(.90,id3);
    float top=.60+.26*(id-.5)+tilt*.30-.10*(1.-dome)+.07*(pit-.5)-.16*smoothstep(.35,0.,length(vec2(fx-.5,fy-.5)))*id2-.45*sunk-.22*crack;
    float jh=.20+.18*mh;
    float k=smoothstep(-.03,.03,top-jh)*e;
    col=mix(mud*.95,st*(1.-.65*crack),k);
    h=mix(jh,top,k)*.03;hb=h*.8+.0010*grit+.0025*pit*k;
    nxy=mix(N1(uv*4.),N0(a),k)*.9;
    ao=mix(.55+.4*mh,mix(.55,1.,dome)*(1.-.4*crack),k);rough=mix(.95,.62+.3*pit,k);
  `,
};
