# The arms in the depot, built from their published measures. Run:
#   blender -b --factory-startup -P tools/arms.py -- public/models/arms.glb
import sys, os, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
out=sys.argv[sys.argv.index('--')+1]
only=sys.argv[sys.argv.index('--')+2:] 
fresh()
pi=math.pi
def lerp(t,xs):
    for (a,*p),(b,*q) in zip(xs,xs[1:]):
        if t<=b: 
            k=(t-a)/(b-a) if b>a else 0; k=max(0,min(1,k)); k=k*k*(3-2*k)*.5+k*.5
            return [u+(v-u)*k for u,v in zip(p,q)]
    return list(xs[-1][1:])

# Mauser of 1903, 7.65 mm, 1.247 m long. It stands on its butt: y runs to the muzzle, z to the sights, x to the bolt handle
def rifle():
    t=Thing('rifle'); W='walnut'; S='steel'
    # y, half width, top, bottom, squareness
    prof=[(0.004,.0215,-.046,-.166,2.6),(.03,.0225,-.044,-.163,2.6),(.12,.0222,-.036,-.140,2.5),(.21,.0205,-.027,-.112,2.4),(.262,.0195,-.0255,-.098,2.3),(.292,.0195,-.030,-.096,2.2),(.312,.0200,-.0265,-.090,2.2),(.335,.0205,-.020,-.066,2.3),(.365,.0215,-.014,-.060,2.5),(.395,.0235,-.008,-.059,2.9),(.43,.0245,-.005,-.060,3.2),(.52,.0245,-.004,-.059,3.2),(.56,.0238,-.003,-.048,3.0),(.62,.0225,.000,-.040,2.6),(.75,.0212,.001,-.0365,2.4),(.93,.0190,.001,-.0315,2.3),(1.06,.0170,.000,-.0275,2.2),(1.10,.0165,.000,-.0265,2.2)]
    n=30; rows=[]
    for i in range(111):
        y=.004+i/110*1.096; w,zt,zb,e=lerp(y,prof); r=[]; c=(zt+zb)/2; h=(zt-zb)/2
        for j in range(n):
            a=j/n*math.tau; ca,sa=math.cos(a),math.sin(a)
            r.append((w*math.copysign(abs(ca)**(2/e),ca),y,c+h*math.copysign(abs(sa)**(2/e),sa)))
        rows.append(list(reversed(r)))
    t.grid(rows,W,uv='long',smooth=60)
    # butt plate with its two screws
    bp=[]
    for i,(y,k) in enumerate(((-.0015,.90),(.0,.985),(.0055,1.0),(.007,.99))):
        w,zt,zb,e=lerp(.004,prof); c=(zt+zb)/2; h=(zt-zb)/2+.0006; r=[]
        for j in range(n):
            a=j/n*math.tau; ca,sa=math.cos(a),math.sin(a); r.append(((w+.0006)*k*math.copysign(abs(ca)**(2/e),ca),y,c+h*(k*.02+.98)*math.copysign(abs(sa)**(2/e),sa)))
        bp.append(list(reversed(r)))
    t.grid(bp,S)
    for z in (-.066,-.146): t.dome((0,-.0014,z),(0,-1,0),.0052,S,.2,14,slot=True)
    # upper handguard, from the sight to the lower band
    rows=[]
    for i in range(24):
        y=.668+i/23*.262; k=1-.18*i/23; q=.96 if i in(0,23) else 1; r=[]
        for j in range(13):
            a=j/12*pi; r.append((.0172*k*q*math.cos(a),y,.0008+.0158*k*q*math.sin(a)))
        for j in range(12,-1,-1):
            a=j/12*pi; r.append((.0125*k*math.cos(a),y,.0008+.0115*k*math.sin(a)))
        rows.append(r)
    t.grid(rows,W,uv='long')
    # barrel in steps, bored
    with t.at((0,0,0),axis=(0,1,0)):
        t.lathe([(.0168,.598),(.0162,.606),(.0158,.655),(.0142,.665),(.0126,.72),(.0112,.80),(.0098,.92),(.0089,1.08),(.0083,1.20),(.0081,1.243),(.0074,1.247),(.0050,1.2475),(.0039,1.2460),(.0038,1.19),(0,1.189)],S,28)
        # receiver ring and bridge
        t.lathe([(0,.532),(.0165,.532),(.0178,.534),(.0178,.597),(.0172,.600),(0,.600)],S,32)
        t.lathe([(.0095,.412),(.0168,.412),(.0174,.415),(.0174,.456),(.0166,.459),(.0095,.459)],S,32)
        # bolt body, cocking piece, safety
        t.lathe([(0,.352),(.0062,.352),(.0078,.355),(.0078,.366),(.0068,.368),(.0068,.378),(.0095,.380),(.0112,.384),(.0112,.402),(.0088,.406),(.0088,.535),(0,.535)],S,26)
        t.lathe([(.0135,.404),(.0135,.424),(.0092,.425)],S,26)
    # rails left and right of the open action, tang
    t.plate([(-.0245,-.012),(-.0245,.006),(-.0205,.0095),(-.0168,.0075),(-.0168,-.012)],.076,S,bevel=.0008) if 0 else None
    with t.at((0,.457,0)):
        t.mesh([(-.0178,0,-.012),(-.0140,0,-.012),(-.0128,0,.0085),(-.0158,0,.0090)]+[(-.0178,.077,-.012),(-.0140,.077,-.012),(-.0128,.077,.0085),(-.0158,.077,.0090)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],S,bevel=.0009)
        t.mesh([(.0178,0,-.012),(.0140,0,-.012),(.0140,0,-.0015),(.0172,0,-.0010)]+[(.0178,.077,-.012),(.0140,.077,-.012),(.0140,.077,-.0015),(.0172,.077,-.0010)],[(3,2,1,0),(4,5,6,7),(1,5,4,0),(2,6,5,1),(3,7,6,2),(0,4,7,3)],S,bevel=.0008)
    t.box(.0275,.082,.006,'steelDark',(0,.496,-.0125),bevel=.0005)
    t.box(.0165,.062,.007,S,(0,.386,-.0095),bevel=.0018)
    t.dome((0,.362,-.0062),(0,0,1),.0045,S,.2,14,slot=True)
    # extractor along the bolt, charger guide, safety leaf
    t.box(.0035,.088,.007,S,(.0088,.485,.0025),rot=(0,.5,0),bevel=.0009)
    for x in (-.0065,.0065): t.box(.0032,.010,.0045,S,(x,.4545,.0178),bevel=.0006)
    t.box(.0145,.0055,.0032,S,(-.0072,.372,.0125),rot=(0,-.6,0),bevel=.0012)
    # straight handle with its ball
    t.tube([(.010,.415,.0005),(.026,.415,-.0005),(.046,.4148,-.0022),(.058,.4147,-.0035)],lambda k:.0062-.0016*k,S,16)
    with t.at((.0672,.4146,-.0044)): t.lathe([(.0121*math.sin(a),-.0121*math.cos(a)) for a in [i/14*pi for i in range(15)]],S,24)
    # rear sight: bed, leaf, slide, notch
    with t.at((0,.0,0),axis=(0,1,0)): t.lathe([(.0170,.603),(.0176,.606),(.0174,.664),(.0168,.667)],S,28)
    t.box(.0125,.060,.0050,S,(0,.634,.0188),bevel=.0009)
    t.box(.0105,.050,.0022,S,(0,.6335,.0224),bevel=.0005)
    t.box(.0165,.0075,.0048,S,(0,.6470,.0230),bevel=.0011)
    for x in (-.0092,.0092): t.dome((x,.6470,.0230),(x,0,0),.0026,S,.5,12)
    for x in (-.0036,.0036): t.box(.0034,.0022,.0045,S,(x,.6085,.0246),bevel=.0004)
    # front sight on its base
    t.box(.0088,.0185,.0060,S,(0,1.2300,.0100),bevel=.0014)
    t.mesh([(-.0011,1.224,.0125),(.0011,1.224,.0125),(.0011,1.237,.0125),(-.0011,1.237,.0125),(0,1.2285,.0186),(0,1.2345,.0186)],[(0,3,2,1),(0,1,4),(2,3,5),(1,2,5,4),(3,0,4,5)],S)
    # bands: a strap around wood and barrel
    def band(y,h,g=.0011,top=.0150):
        w,zt,zb,e=lerp(y,prof); r=[]
        for q,(dy,k) in enumerate(((-h/2,.985),(-h/2+.001,1.0),(h/2-.001,1.0),(h/2,.985))):
            row=[]
            for j in range(40):
                a=j/40*math.tau; ca,sa=math.cos(a),math.sin(a)
                x=(w+g)*k*math.copysign(abs(ca)**(2/2.4),ca); z=(sa*(top+g) if sa>0 else (abs(sa)**(2/2.4))*(zb-g))*k
                row.append((x,y+dy,z))
            r.append(list(reversed(row)))
        t.grid(r,S,caps=False)
    band(.938,.0145); band(1.071,.030); band(1.099,.010,g=.0006)
    for y,z in ((.938,0),(1.071,-.008)):
        for s in (-1,1): t.dome((s*.0194 if y<1 else s*.0184,y,z),(s,0,0),.0032,S,.35,12,slot=s>0)
    # lug for the bayonet, cleaning rod
    t.box(.0085,.052,.0105,S,(0,1.122,-.0205),bevel=.0018)
    with t.at((0,0,-.0205),axis=(0,1,0)): t.lathe([(.0030,1.09),(.0030,1.186),(.0040,1.188),(.0042,1.200),(.0034,1.2045),(0,1.205)],S,14)
    # guard, trigger, floor plate
    t.tube([(0,.322,-.0640),(0,.334,-.0700),(0,.343,-.0850),(0,.362,-.0925),(0,.384,-.0900),(0,.398,-.0760),(0,.408,-.0640)],.001,S,smooth_path=3,flat=(.0125,.0030),up=(0,0,1))
    t.tube([(0,.3685,-.0560),(0,.3650,-.0640),(0,.3590,-.0720),(0,.3570,-.0800),(0,.3605,-.0860)],lambda k:.0033-.0012*k,S,10,smooth_path=2)
    t.box(.0225,.118,.0050,S,(0,.4650,-.0602),bevel=.0014)
    t.box(.0150,.034,.0040,S,(0,.3120,-.0650),rot=(-.55,0,0),bevel=.0012) if 0 else None
    for y in (.4130,.5205): t.dome((0,y,-.0624),(0,0,-1),.0048,S,.18,14,slot=True)
    # recoil bolt through the stock
    for s in (-1,1): t.dome((s*.0243,.556,-.0300),(s,0,0),.0060,S,.16,16,slot=True)
    # swivels
    t.box(.0110,.020,.0030,S,(0,.150,-.1345),rot=(.20,0,0),bevel=.0008)
    def swivel(y,z,w=.0165):
        t.tube([(-.004,y,z),(-w,y-.003,z-.006),(-w,y-.014,z-.017),(0,y-.018,z-.020),(w,y-.014,z-.017),(w,y-.003,z-.006),(.004,y,z)],.0017,S,8,smooth_path=2)
    swivel(.158,-.1350); swivel(.938,-.0335)
    # sling: a strap that hangs loose, its buckle and its button
    pts=[]
    for i in range(41):
        k=i/40; y=.142+k*(.919-.142); z=(-.156)*(1-k)+(-.053)*k-.050*math.sin(k*pi)-.004*math.sin(k*9)
        pts.append((.003*math.sin(k*5),y,z))
    t.tube(pts,.001,'leather',flat=(.0265,.0026),up=(0,0,1),uv='long',smooth=70)
    t.tube([(p[0]+.001,p[1],p[2]-.0032) for p in pts[4:15]],.001,'leather',flat=(.0265,.0026),up=(0,0,1),uv='long',smooth=70)
    p=Vector(pts[14]); t.tube([(-.0165,p.y-.009,p.z),(.0165,p.y-.009,p.z),(.0165,p.y+.009,p.z),(-.0165,p.y+.009,p.z)],.0016,'brass',8,closed=True,smooth_path=1)
    t.done(ao=.035,rays=36,wear=.7,lods=(.22,.045))

G=(1,1,1)
# 7.5 cm Krupp field gun, model 1903: barrel 2.25 m, wheels 1.3 m, track 1.53 m. The breech block is gone.
def fieldgun(wreck=False):
    t=Thing('gunb' if wreck else 'gun'); P='paint'; I='iron'; S='steel'; R=.65
    for s in (-1,1):
        if wreck and s>0: continue
        with t.at((s*.765,R,0),rot=(0,0 if s>0 else pi,0)): wheel(t)
    # axle with its shoulders
    t.rod((-.70,R,0),(.70,R,0),.034,I,20)
    t.box(1.06,.085,.095,P,(0,R,0),bevel=.012)
    for s in (-1,1): t.rod((s*.50,R,0),(s*.56,R,0),.058,I,24,bevel=.006)
    with t.at((0,1.02,0),rot=(-.045,0,0)):
        # barrel, bored through; rings, muzzle
        bz=.085
        with t.at((0,bz,0)):
            t.lathe([(.0385,-.40),(.075,-.40),(.082,-.395),(.082,-.12),(.0865,-.115),(.0865,.17),(.080,.18),(.074,.20),(.0715,.62),(.066,.64),(.064,.66),(.0585,1.20),(.0535,1.66),(.0535,1.67),(.061,1.70),(.0635,1.74),(.0625,1.80),(.057,1.825),(.0385,1.828),(.0375,1.82),(.0375,.0),(.046,-.10),(.050,-.39),(.0385,-.40)],S,48)
            for z in (-.05,.10): t.lathe([(.086,z-.012),(.0895,z-.010),(.0895,z+.010),(.086,z+.012)],S,48)
        # breech ring: a jaw left open on the right, where the wedge slid
        with t.at((0,bz,-.30)):
            for y in (-.094,.094): t.box(.215,.046,.235,S,(0,y,0),bevel=.008,seg=3)
            t.box(.040,.17,.235,S,(-.0875,0,0),bevel=.006)
            t.box(.215,.215,.040,S,(0,0,.115),bevel=.006)
            for y in (-.066,.066): t.box(.19,.010,.05,'steelDark',(.01,y,-.02),bevel=.001)
            t.rod((.05,.118,-.06),(.05,.128,-.06),.016,S,14,bevel=.002); t.bolt((-.05,.117,.05),(0,1,0),.009,S)
            # cloth tied over the open breech, from the days when somebody still cared
        # cradle: trough with rolled edges, straps, cap, oil plug
        rows=[]
        prof=[(-.098,.030),(-.092,-.02),(-.085,-.085),(-.060,-.112),(0,-.120),(.060,-.112),(.085,-.085),(.092,-.02),(.098,.030),(.088,.030),(.078,-.075),(0,-.104),(-.078,-.075),(-.088,.030)]
        for z in (-.34,-.335,1.255,1.26): rows.append([(x*(1 if abs(z-.46)<.797 else .97),y,z) for x,y in prof])
        t.grid(rows,P,tint=G,smooth=45)
        t.box(.182,.012,.05,P,(0,.024,1.235),bevel=.003)
        with t.at((0,-.045,1.258)):
            t.lathe([(0,.022),(.028,.022),(.030,.018),(.058,.014),(.062,.008),(.062,0)],I,32)
            for i in range(6): t.bolt((.047*math.cos(i*pi/3),.047*math.sin(i*pi/3),.014),(0,0,1),.0055,I)
        for z in (-.22,.10,.42,.74,1.06):
            t.tube([(-.101,.034,z),(-.095,-.02,z),(-.088,-.088,z),(-.062,-.116,z),(0,-.124,z),(.062,-.116,z),(.088,-.088,z),(.095,-.02,z),(.101,.034,z)],.001,I,flat=(.030,.006),up=(-1,0,0),smooth=60)
            for s in (-1,1):
                for y in (.012,-.055): t.dome((s*(.098 if y>0 else .0925),y,z),(s,0,0),.0062,I,.6,10)
        # guide claws, sight bar and its socket, firing guard
        t.box(.060,.018,1.40,S,(0,.012,.45),bevel=.003)
        t.box(.022,.17,.030,I,(-.135,.115,-.10),bevel=.004); t.rod((-.135,.19,-.10),(-.135,.275,-.10),.011,S,14)
        t.box(.045,.030,.060,S,(-.135,.285,-.10),bevel=.004); t.rod((-.135,.285,-.16),(-.135,.285,-.04),.0085,'brass',14,bevel=.001)
        t.tube([(.105,-.02,-.30),(.20,-.02,-.36),(.21,-.01,-.62),(.19,.06,-.66),(.18,.14,-.62)],.008,I,10,smooth_path=2)
    # upper carriage and trunnion brackets
    for s in (-1,1):
        with t.at((s*.128,0,0),rot=(0,pi/2,0)): t.plate([(-.16,.60),(.14,.60),(.11,.80),(.075,1.00),(.035,1.045),(-.035,1.045),(-.075,1.00),(-.12,.78)],.012*(1 if s>0 else 1),P,bevel=.0025,tint=G)
        t.lathe([(0,0)],P) if 0 else None
        t.rod((s*.118,1.00,0),(s*.165,1.00,0),.030,I,24,bevel=.004)
        for y,z in ((.68,-.09),(.68,.09),(.80,-.07),(.80,.07),(.90,0)): t.dome((s*.140,y,z),(s,0,0),.0075,I,.6,10)
    # box trail: two sides that narrow towards the spade, plates across, rivets along the edges
    def side(s):
        L=[(.10,.70,.115),(-.25,.655,.112),(-.8,.505,.100),(-1.35,.335,.085),(-1.78,.165,.070)]
        o=[(z,y+.075-(.10-z)*.012) for z,y,x in L]+[(z,y-.080+(.10-z)*.016) for z,y,x in reversed(L)]
        V=[]; F=[]; xs=[x for *_,x in L]+[x for *_,x in reversed(L)]
        n=len(o)
        for d in (0,.007): V+=[(s*(xs[i]+d),o[i][1],o[i][0]) for i in range(n)]
        F=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
        t.mesh(V,F,P,bevel=.0018,tint=G,weld=True)
        m=len(L)
        for i in range(m-1):
            for k in range(8):
                q=k/8
                for a in (0,1):
                    p0=o[i] if a==0 else o[n-1-i]; p1=o[i+1] if a==0 else o[n-2-i]; x=xs[i]+(xs[i+1]-xs[i])*q
                    t.dome((s*(x+.0068),p0[1]+(p1[1]-p0[1])*q+(-.016 if a==0 else .016),p0[0]+(p1[0]-p0[0])*q),(s,0,0),.0058,I if 0 else P,.6,8,tint=G)
    side(1); side(-1)
    top=[(.02,.770,.122),(-.25,.724,.119),(-.8,.570,.107),(-1.35,.394,.092),(-1.74,.226,.078)]
    for (z0,y0,x0),(z1,y1,x1) in zip(top,top[1:]): t.mesh([(-x0,y0,z0),(x0,y0,z0),(x1,y1,z1),(-x1,y1,z1),(-x0,y0-.006,z0),(x0,y0-.006,z0),(x1,y1-.006,z1),(-x1,y1-.006,z1)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(1,5,6,2),(3,7,4,0)],P,bevel=.0015,tint=G)
    bot=[(.02,.632,.110),(-.25,.584,.108),(-.8,.442,.098),(-1.35,.284,.083)]
    for (z0,y0,x0),(z1,y1,x1) in zip(bot,bot[1:]): t.mesh([(-x0,y0,z0),(x0,y0,z0),(x1,y1,z1),(-x1,y1,z1)],[(3,2,1,0),(0,1,2,3)][:1],P,tint=G)
    # lid of the tool box in the trail, its hinge and hasp
    with t.at((0,.655,-.535),rot=(.275,0,0)):
        t.box(.19,.010,.34,P,(0,.012,0),bevel=.003,tint=G)
        for x in (-.06,.06): t.rod((x-.02,.020,.172),(x+.02,.020,.172),.006,I,10)
        t.box(.026,.006,.06,I,(0,.020,-.16),bevel=.001)
    # spade, trail eye, handles, lifting bar
    t.mesh([(-.20,.235,-1.70),(.20,.235,-1.70),(.23,-.075,-1.86),(-.23,-.075,-1.86),(-.20,.235,-1.712),(.20,.235,-1.712),(.23,-.075,-1.866),(-.23,-.075,-1.866)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(1,5,6,2),(3,7,4,0)],I,bevel=.002)
    for x in (-.12,.12): t.mesh([(x-.004,.20,-1.70),(x-.004,.10,-1.50),(x-.004,.02,-1.80),(x+.004,.20,-1.70),(x+.004,.10,-1.50),(x+.004,.02,-1.80)],[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)],I)
    t.tube([(-.05,.215,-1.74),(-.05,.215,-1.80),(-.045,.21,-1.93),(0,.205,-1.975),(.045,.21,-1.93),(.05,.215,-1.80),(.05,.215,-1.74)],.017,I,14,smooth_path=2)
    for s in (-1,1): t.tube([(s*.085,.33,-1.42),(s*.135,.345,-1.44),(s*.140,.31,-1.56),(s*.078,.285,-1.58)],.009,I,10,smooth_path=2)
    t.rod((0,.30,-1.60),(0,.62,-1.83),.019,'timber',14,bevel=.003,tint=(.8,.7,.55)); t.rod((0,.295,-1.597),(0,.36,-1.643),.026,I,16)
    # elevating wheel, traversing wheel
    for (p,ax,r) in (((-.235,.86,-.26),(1,0,.15),.095),((.21,.80,-.34),(.3,.25,1),.075)):
        with t.at(p,axis=ax):
            t.ring(r,.0085,I,36,10)
            for i in range(4): t.rod((0,0,0),(r*math.cos(i*pi/2),r*math.sin(i*pi/2),0),.006,I,8)
            t.lathe([(0,-.05),(.014,-.05),(.017,-.012),(.017,.012),(.010,.016),(0,.016)],I,16)
            t.rod((r*.98,0,0),(r*.98,0,.055),.008,'timber',12,bevel=.002,tint=(.7,.55,.4))
    t.rod((-.235,.86,-.26),(-.10,.855,-.24),.012,I,12); t.rod((0,.60,-.16),(0,.95,-.10),.022,S,18)
    # shield: three plates 4 mm thick, the lower one hinged; angle irons, rivets, sight flap, slot for the barrel
    def sheet(o,y0,z0,rot,th=.0045,holes=()):
        with t.at((0,y0,z0),rot=(rot,0,0)): t.plate(o,th,P,bevel=.0012,tint=G)
    sheet([(-.67,0),(-.115,0),(-.115,.34),(.115,.34),(.115,0),(.67,0),(.67,.36),(.64,.40),(-.64,.40),(-.67,.36)],.84,.285,-.02)
    sheet([(-.64,0),(-.20,0),(-.20,.10),(-.11,.10),(-.11,0),(.64,0),(.64,.20),(.52,.27),(-.52,.27),(-.64,.20)],1.24,.293,-.26)
    sheet([(-.655,0),(.655,0),(.655,.33),(-.655,.33)],.505,.278,0)
    sheet([(-.60,-.30),(.60,-.30),(.60,0),(-.60,0)],.500,.274,.35)
    for y in (.845,1.236,.502):
        t.box(1.27 if y<1.2 else 1.22,.030,.005,I,(0,y,.300 if y<1.2 else .301),bevel=.001)
        for i in range(22):
            x=-.60+i*1.20/21
            if abs(x)<.13 and y>.6 and y<1.2: continue
            t.dome((x,y,.3025 if y<1.2 else .3035),(0,0,1),.0062,P,.6,9,tint=G)
    for x in (-.50,-.24,.24,.50):
        t.box(.030,.60,.030,P,(x,.86,.262),bevel=.003,tint=G)
        for y in (.60,.72,.95,1.08): t.dome((x,y,.291),(0,0,1),.0062,P,.6,9,tint=G)
        t.rod((x*.98,1.12,.262),(x*.62,.70,.02),.011,I,10)
    t.box(.115,.095,.006,P,(-.155,1.40,.250),rot=(-.30,0,0),bevel=.0015,tint=G)
    for x in (-.35,.0,.35): 
        with t.at((x,.503,.268)): t.rod((-.03,0,0),(.03,0,0),.008,I,10)
    # seats on the axle with their rails and foot rests
    for s in (-1,1):
        rows=[]
        for i in range(9):
            a=i/8; r=[]
            for j in range(11):
                b=j/10; x=(b-.5)*.32; z=.42+a*.27; r.append((s*.41+x,.905-.030*math.sin(a*pi)*math.sin(b*pi)+.012*abs(b-.5)*2,z-.24+.0))
            rows.append(r)
        t.grid([[(x,y,z-.02) for x,y,z in r] for r in rows],P,closed=False,caps=False,tint=G); t.grid([[(x,y-.004,z-.02) for x,y,z in reversed(r)] for r in rows],P,closed=False,caps=False,tint=G)
        t.rod((s*.41,.90,.28),(s*.41,.68,.02),.013,I,12); t.rod((s*.30,.89,.36),(s*.26,.68,.02),.010,I,10)
        t.tube([(s*.56,.90,.17),(s*.57,1.04,.16),(s*.42,1.10,.16),(s*.26,1.04,.16),(s*.25,.90,.17)],.008,I,10,smooth_path=2)
        t.box(.18,.010,.09,P,(s*.42,.40,.42),rot=(-.3,0,0),bevel=.002,tint=G); t.rod((s*.42,.40,.42),(s*.42,.63,.04),.010,I,10)
    # rope drag, coiled at the axle; brake shoes and their rods
    for s in (-1,1):
        t.box(.060,.20,.045,'timber',(s*.765,.98,-.585),rot=(-.55,0,0),bevel=.006,tint=(.6,.5,.4)); t.rod((s*.70,.98,-.58),(s*.14,.74,-.42),.012,I,10); t.box(.075,.10,.012,I,(s*.765,.995,-.612),rot=(-.55,0,0),bevel=.002)
        with t.at((s*.60,.60,.05),axis=(0,.15,1)):
            for k in range(3): t.ring(.085+.006*k,.009,'rope',26,8,pos=(0,0,k*.016))
    t.done(ao=.22,rays=36,wear=.6,lods=(.28,.055))

# Ammunition wagon: a steel chest on the same wheels, doors at the back, pole to the front
def wagon():
    t=Thing('wagon'); P='paint'; I='iron'; R=.65
    for s in (-1,1):
        with t.at((s*.765,R,0),rot=(0,0 if s>0 else pi,0)): wheel(t)
    t.rod((-.70,R,0),(.70,R,0),.034,I,18); t.box(1.06,.08,.09,P,(0,R,0),bevel=.01)
    t.box(1.16,.60,.60,P,(0,1.04,.0),bevel=.006); t.box(1.20,.022,.66,P,(0,1.352,.0),bevel=.006)
    for s in (-1,1):
        t.box(.555,.565,.012,P,(s*.285,1.04,-.306),bevel=.004)
        for y in (.86,1.22):
            t.box(.20,.030,.008,I,(s*.46,y,-.314),bevel=.0015); t.rod((s*.566,y-.025,-.314),(s*.566,y+.025,-.314),.009,I,10)
            for x in (.40,.46,.52): t.dome((s*x,y,-.318),(0,0,-1),.006,I,.6,9)
        t.box(.055,.10,.010,I,(s*.05,1.04,-.315),bevel=.002); t.tube([(s*.05-.02,1.05,-.32),(s*.05-.02,1.02,-.345),(s*.05+.02,1.02,-.345),(s*.05+.02,1.05,-.32)],.005,I,8,smooth_path=2)
        for x in (-.56,.56):
            for i in range(7): t.dome((x*1.036,.78+i*.09,s*.27),(x,0,0),.006,P,.6,8)
        t.tube([(s*.52,1.36,-.28),(s*.52,1.47,-.29),(s*.52,1.50,0),(s*.52,1.47,.29),(s*.52,1.36,.28)],.010,I,10,smooth_path=2)
        t.rod((s*.42,.62,.10),(0,.40,1.55),.026,P,12)
        t.box(.20,.012,.34,P,(s*.40,.50,.52),rot=(.25,0,0),bevel=.003); t.rod((s*.40,.50,.50),(s*.40,.74,.28),.010,I,10)
    for i in range(12): t.dome((-.53+i*.096,1.366,-.30),(0,1,0),.006,P,.6,8); t.dome((-.53+i*.096,1.366,.30),(0,1,0),.006,P,.6,8)
    t.tube([(0,.66,.10),(0,.50,.90),(0,.36,1.70),(0,.16,2.60),(0,.07,2.98)],lambda k:.046-.014*k,'timber',16,smooth_path=2,uv='z',tint=(.62,.58,.42))
    t.lathe([(0,0)],I) if 0 else None
    t.rod((0,.075,2.90),(0,.055,3.02),.036,I,16,bevel=.004); t.ring(.036,.010,I,20,8,pos=(0,.05,3.06),axis=(1,0,0))
    t.rod((-.56,.40,1.30),(.56,.40,1.30),.024,'timber',12,bevel=.004,tint=(.62,.58,.42))
    for s in (-1,1): t.ring(.028,.006,I,18,8,pos=(s*.50,.365,1.30),axis=(1,0,0)); t.rod((s*.50,.40,1.27),(s*.50,.40,1.33),.029,I,14)
    t.rod((0,.60,-.30),(0,.30,-1.02),.022,I,12); t.tube([(0,.66,-.26),(0,.64,-.46),(0,.70,-.56),(0,.78,-.54)],.018,I,12,smooth_path=2)
    # spare wheel spokes, shovel and pick under straps on the lid
    t.rod((-.45,1.385,-.12),(.35,1.385,-.09),.017,'timber',12,bevel=.003,tint=(.7,.58,.42)); t.box(.24,.006,.19,I,(.44,1.385,-.085),bevel=.002)
    t.rod((-.40,1.388,.10),(.42,1.388,.13),.018,'timber',12,bevel=.003,tint=(.7,.58,.42)); t.tube([(-.42,1.39,-.10),(-.43,1.40,.02),(-.42,1.40,.12),(-.40,1.385,.27)],lambda k:.018-.010*abs(k-.5),I,10,smooth_path=2)
    for x in (-.2,.2): t.tube([(x,1.36,-.20),(x,1.405,-.10),(x,1.38,.0),(x,1.41,.115),(x,1.36,.22)],.001,'leather',flat=(.028,.004),smooth_path=1)
    t.done(ao=.2,rays=32,wear=.6,lods=(.25,.05))

# Maxim gun 08 on its sledge
def maxim():
    t=Thing('maxim'); P='paint'; S='steel'; B='brass'; g=(.92,.95,.98)
    with t.at((0,.53,.10),rot=(-.03,0,0)):
        t.lathe([(0,.105),(.040,.105),(.0545,.112),(.0545,.82),(.050,.828),(0,.828)],P,40,tint=g)
        for z in (.125,.805): t.lathe([(.054,z-.022),(.0585,z-.020),(.0585,z+.020),(.054,z+.022)],B,40)
        t.lathe([(.027,.82),(.027,.850),(.020,.856),(.020,.872),(.030,.885),(.036,.935),(.034,.940),(.010,.936),(.009,.86),(0,.859)],S,28)
        t.rod((0,.052,.17),(0,.070,.17),.014,B,16,bevel=.002); t.ring(.010,.0025,B,18,8,pos=(0,.078,.17),axis=(1,0,0))
        t.rod((-.02,-.050,.79),(-.028,-.072,.79),.010,B,14,bevel=.002); t.tube([(0,-.055,.78),(0,-.10,.76),(.02,-.13,.70)],.008,'rubber',10,smooth_path=2)
        t.box(.0075,.012,.018,S,(0,.066,.79),bevel=.001)
        # receiver: side plates, lid with its hinge, feed block, crank and spring box
        t.box(.098,.150,.345,S,(0,-.018,-.068),bevel=.003); t.box(.104,.012,.335,S,(0,.062,-.070),bevel=.003)
        t.box(.128,.060,.082,B,(0,.022,.060),bevel=.005); t.box(.150,.030,.034,'steelDark',(0,.022,.060),bevel=.001)
        for z in (-.21,-.15,-.03,.03,.085):
            for s in (-1,1):
                for y in (-.075,.035): t.dome((s*.049,y,z),(s,0,0),.0042,S,.5,9)
        t.box(.018,.056,.300,S,(-.060,-.030,-.075),bevel=.006)
        t.tube([(.055,-.012,-.150),(.074,-.012,-.150),(.082,.010,-.130),(.082,.052,-.080)],.0075,S,12,smooth_path=2); t.rod((.075,.055,-.078),(.105,.055,-.078),.010,S,14,bevel=.002)
        t.rod((.050,-.012,-.150),(.070,-.012,-.150),.018,S,18,bevel=.002)
        # tangent sight standing up, grips, trigger
        t.box(.016,.088,.006,S,(0,.112,-.185),bevel=.001); t.box(.030,.012,.012,S,(0,.118,-.185),bevel=.002)
        t.box(.100,.012,.020,S,(0,-.050,-.250),bevel=.002); t.box(.100,.012,.020,S,(0,.040,-.250),bevel=.002)
        for s in (-1,1): t.lathe([(0,0)],S) if 0 else None; t.rod((s*.045,-.056,-.262),(s*.045,.050,-.262),.0135,'walnut',16,bevel=.004); t.rod((s*.045,-.062,-.262),(s*.045,.056,-.262),.006,S,10,bevel=.001)
        t.box(.030,.040,.007,S,(0,.000,-.252),bevel=.002)
    # sledge: runners, front legs, cross stays, elevating arc, seat pads
    for s in (-1,1):
        t.tube([(s*.255,.035,-.86),(s*.255,.024,-.70),(s*.255,.022,.18),(s*.245,.035,.50),(s*.225,.085,.70),(s*.205,.185,.84),(s*.200,.235,.86)],.019,P,14,smooth_path=2,tint=g)
        t.rod((s*.252,.035,-.62),(s*.085,.44,-.06),.0145,P,14,tint=g); t.rod((s*.250,.04,.34),(s*.085,.44,.10),.0145,P,14,tint=g)
        t.tube([(s*.245,.05,.40),(s*.21,.30,.40),(s*.12,.44,.20)],.011,P,10,smooth_path=2,tint=g)
        for z in (-.62,.34): t.rod((s*.252-.022,.035,z),(s*.252+.022,.035,z),.022,S,16,bevel=.003)
        with t.at((s*.100,.42,.02),rot=(0,pi/2,0)): t.plate([(-.14,-.06),(.13,-.06),(.10,.07),(.03,.125),(-.03,.125),(-.10,.06)],.006,P,tint=g)
        t.rod((s*.05,.525,.02),(s*.125,.525,.02),.016,S,18,bevel=.002)
        t.box(.10,.030,.17,'leather',(s*.19,.075,-.74),bevel=.012)
    for z in (-.84,-.60,-.05,.32,.60): t.rod((-.25,.032 if z<.5 else .06,z),(.25,.032 if z<.5 else .06,z),.011,P,10,tint=g)
    t.box(.22,.012,.30,P,(0,.36,.02),bevel=.003,tint=g); t.rod((0,.25,-.18),(0,.42,-.08),.020,S,16)
    with t.at((.0,.27,-.20),axis=(0,.3,-1)):
        t.ring(.062,.007,S,30,8)
        for i in range(3): t.rod((0,0,0),(.062*math.cos(i*2.094),.062*math.sin(i*2.094),0),.005,S,8)
    # box of belts beside it
    t.box(.10,.21,.40,P,(.235,.150,.02),bevel=.006,tint=(.75,.8,.8)); t.box(.108,.012,.41,P,(.235,.262,.02),bevel=.003,tint=(.75,.8,.8)); t.tube([(.235,.268,-.07),(.235,.30,-.05),(.235,.30,.09),(.235,.268,.11)],.006,'leather',10,smooth_path=2)
    t.tube([(.075,.56,.16),(.16,.55,.16),(.22,.46,.15),(.235,.27,.13)],.001,'canvas',flat=(.048,.006),up=(0,0,1),smooth_path=2,tint=(.8,.76,.62))
    for i in range(15):
        k=i/14; p=(.09+.14*k,.565-.30*k**2.2,.16); t.rod((p[0],p[1]+.004,p[2]-.024),(p[0],p[1]+.004,p[2]+.030),.0052,B,8)
    t.done(ao=.12,rays=32,wear=.6,lods=(.25,.05))

# 15 cm shell: driving band, waist, brass plug, stencilled ring of paint
def shell():
    t=Thing('shell'); r=.0745
    t.lathe([(0,.0),(.058,.0),(r-.002,.004),(r,.010),(r,.058),(r,.0585)],'paint',36,tint=(.52,.47,.36))
    t.lathe([(r,.058),(r+.0024,.060),(r+.0024,.066),(r+.0008,.067),(r+.0008,.069),(r+.0024,.070),(r+.0024,.076),(r+.0008,.077),(r+.0008,.079),(r+.0024,.080),(r+.0024,.090),(r,.092)],'brass',36)
    t.lathe([(r,.092),(r,.33),(r,.375),(r*.985,.41),(r*.93,.455),(r*.84,.497),(r*.70,.536),(r*.52,.568),(r*.40,.583)],'paint',36,tint=(.52,.47,.36))
    t.lathe([(r*1.004,.345),(r*1.004,.367)],'paint',36,tint=(.62,.16,.10))
    t.lathe([(r*.40,.583),(r*.40,.590),(r*.33,.592),(r*.30,.606),(r*.20,.613),(0,.614)],'brass',24); t.box(.030,.005,.004,'brass',(0,0,.6135),bevel=.0006,tint=(.2,.2,.2))
    for o in t.parts: 
        for v in o.data.vertices: x,y,z=v.co; v.co=(x,z,-y)
        o.data.update()
    t.done(ao=.05,rays=24,wear=.6,lods=(.42,.12))

# A barrel taken off its carriage, lying along z
def tube():
    t=Thing('tube'); S='steel'
    with t.at((0,.0865,0)):
        t.lathe([(.0385,-.40),(.075,-.40),(.082,-.395),(.082,-.12),(.0865,-.115),(.0865,.17),(.080,.18),(.074,.20),(.0715,.62),(.066,.64),(.064,.66),(.0585,1.20),(.0535,1.66),(.0535,1.67),(.061,1.70),(.0635,1.74),(.0625,1.80),(.057,1.825),(.0385,1.828),(.0375,1.82),(.0375,.0),(.046,-.10),(.050,-.39),(.0385,-.40)],S,48)
        for z in (-.05,.10): t.lathe([(.086,z-.012),(.0895,z-.010),(.0895,z+.010),(.086,z+.012)],S,48)
        for y in (-.070,.094): t.box(.215,.046,.235,S,(0,y,-.30),bevel=.008,seg=3)
        t.box(.040,.17,.235,S,(-.0875,0,-.30),bevel=.006); t.box(.215,.190,.040,S,(0,0,-.185),bevel=.006)
    t.done(ao=.1,rays=24,wear=.6,lods=(.3,.08))
# Loose wheel
def loose():
    t=Thing('wheel'); wheel(t,tint=(.9,.85,.7)); t.done(ao=.15,rays=32,wear=.6,lods=(.3,.07))
make={'rifle':rifle,'gun':fieldgun,'gunb':lambda:fieldgun(True),'tube':tube,'wagon':wagon,'maxim':maxim,'shell':shell,'wheel':loose}
for k,f in make.items():
    if not only or k in only: f()
save(out)
print('SIZE',os.path.getsize(out)/1e6)
