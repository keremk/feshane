# British War Department vehicles of the occupation: Thornycroft J three-ton lorry, Crossley 20/25 light tender, Triumph H.
# The front looks towards +z, the origin lies on the ground between the axles. Run:
#   blender -b --factory-startup -P tools/vehicles.py -- public/models/vehicles.glb
import sys, os, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
out=sys.argv[sys.argv.index('--')+1]
only=sys.argv[sys.argv.index('--')+2:]
fresh(); pi=math.pi
def hx(h):
    f=lambda v:(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)
    return tuple(f((h>>s)&255) for s in (16,8,0))
GR=hx(0x5a5a3a); BK=hx(0x26262a); WD=hx(0xa39a80); FL=hx(0x9b8d72); TI=hx(0x4a2f1d)
P='paint'; I='iron'; S='steel'; B='brass'; W='timber'; L='leather'; R='rubber'
def cos(a): return math.cos(a)
def sin(a): return math.sin(a)
def leafspring(t,x,z,y,long,n,wide=.065,rise=.075):
    for k in range(n):
        l=long/2*(1-k*.8/n); pts=[]
        for i in range(13):
            u=i/6-1; pts.append((x,y-k*.0125+rise*(u*l/(long/2))**2,z+u*l))
        t.tube(pts,.001,I,flat=(wide,.010),up=(0,1,0),smooth=70)
    for s in (-1,1):
        t.tube([(x-wide*.75,y-n*.0125-.045,z+s*.045),(x-wide*.75,y+.03,z+s*.045),(x,y+.055,z+s*.045),(x+wide*.75,y+.03,z+s*.045),(x+wide*.75,y-n*.0125-.045,z+s*.045)],.008,I,8,smooth_path=2)
        t.rod((x-wide*.7,y+rise,z+s*long/2),(x+wide*.7,y+rise,z+s*long/2),.020,I,14,bevel=.003); t.box(.018,.10,.05,I,(x-wide*.62,y+rise+.045,z+s*long/2),bevel=.004); t.box(.018,.10,.05,I,(x+wide*.62,y+rise+.045,z+s*long/2),bevel=.004)
        for sx in (-1,1): t.bolt((x+sx*wide*.75,y-n*.0125-.045,z+s*.045),(0,-1,0),.010,I)
def guard(t,line,x,w,mat=P,tint=GR,th=.004):
    # mudguard with a rolled edge
    c=[Vector((0,y,z)) for z,y in line]
    for _ in range(3): c=[c[0]]+[q for a,b in zip(c,c[1:]) for q in (a.lerp(b,.25),a.lerp(b,.75))]+[c[-1]]
    rows=[]
    for i,p in enumerate(c):
        d=(c[min(i+1,len(c)-1)]-c[max(i-1,0)]).normalized(); n=Vector((0,d.z,-d.y)); n=n if n.y>0 else -n
        r=[]
        for u in (-1,-.96,-.5,0,.5,.96,1): r.append(tuple(p+Vector((x+u*w/2,0,0))+n*(.010*(1-u*u)-(.012 if abs(u)==1 else 0))))
        for u in (1,.96,.5,0,-.5,-.96,-1): r.append(tuple(p+Vector((x+u*w/2,0,0))+n*(.010*(1-u*u)-(.012 if abs(u)==1 else 0)-th)))
        rows.append(r)
    if rows[0][0][2]<rows[-1][0][2]: rows=[list(reversed(r)) for r in rows]
    t.grid(rows,mat,tint=tint,smooth=50)
    for s in (-1,1): t.tube([tuple(p+Vector((x+s*w/2,-.006,0))) for p in c],.007,mat,8,tint=tint)
def lamp(t,at,r,tint=BK,bracket=True):
    with t.at(at):
        t.lathe([(0,-r*1.05),(r*.4,-r),(r*.82,-r*.55),(r*.97,-.02),(r*1.0,.0),(r*1.09,.012),(r*1.09,.045),(r*1.02,.055),(r*.96,.055),(r*.96,.030),(r*.90,-.01),(r*.55,-r*.42),(0,-r*.62)],P,36,tint=tint)
        t.lathe([(r*.955,.048),(r*1.04,.056),(r*1.06,.050),(r*1.08,.040)],B,36)
        t.lathe([(r*.95,.024),(r*.86,-.012),(r*.5,-r*.40),(0,-r*.58)],S,32)
        t.lathe([(.022,r*.86),(.040,r*.92),(.040,r*1.06),(.050,r*1.08),(.046,r*1.20),(.020,r*1.27),(0,r*1.27)],P,20,tint=tint) if 0 else None
        with t.at((0,0,-r*.35),axis=(0,1,0)): t.lathe([(r*.30,r*.8),(r*.34,r*.98),(r*.26,r*1.0),(r*.26,r*1.1),(r*.40,r*1.13),(r*.36,r*1.24),(r*.12,r*1.33),(0,r*1.33)],P,20,tint=tint)
        t.rod((0,-r*.35,.0),(0,-r*.05,-r*.1),.008,B,10); 
        if bracket: t.rod((0,-r*.95,-r*.2),(0,-r*1.7,-r*.2),.014,I,12); t.box(r*1.2,.014,.04,I,(0,-r*1.02,-r*.2),bevel=.003)
def tire(t,r,x,wide,solid=True):
    h=wide/2
    # solid band tyre with worn, chipped shoulders
    rows=[]; seg=84; rnd=random.Random(int(x*100)+int(r*1000))
    chips=[rnd.random() for _ in range(seg)]
    for (q,z) in ((r-.075,-h),(r-.022,-h),(r-.006,-h+.010),(r,-h+.024),(r,h-.024),(r-.006,h-.010),(r-.022,h),(r-.075,h)):
        rows.append([((q-(.010*max(0,chips[j]-.72)/.28 if q>r-.03 else 0))*cos(j/seg*math.tau),(q-(.010*max(0,chips[j]-.72)/.28 if q>r-.03 else 0))*sin(j/seg*math.tau),x+z) for j in range(seg)])
    t.grid(rows,R,caps=False,smooth=50)
    t.lathe([(r-.088,x-h-.006),(r-.070,x-h-.006),(r-.070,x+h+.006),(r-.088,x+h+.006),(r-.088,x-h-.006)],I,72)
def castwheel(t,r,wide,twin=False):
    # cast steel wheel with hollow spokes, as Thornycroft fitted them; the axle is x
    with t.at(axis=(1,0,0)):
        o=(-wide*.56,wide*.56) if twin else (0,)
        for k in o: tire(t,r,k,wide)
        H=wide*1.05 if twin else wide*.48
        t.lathe([(r-.128,-H),(r-.088,-H),(r-.088,H),(r-.128,H),(r-.134,H-.02),(r-.140,0),(r-.134,-H+.02),(r-.128,-H)],P,72,tint=GR)
        N=10 if twin else 8
        for i in range(N):
            a=i/N*math.tau; c,s=cos(a),sin(a); rows=[]
            for q,w,d in ((.075,.046,.075),(.13,.038,.062),(.20,.030,.046),(r-.17,.032,.044),(r-.135,.050,.058)):
                row=[]
                for j in range(16):
                    b=j/16*math.tau; u=w*math.copysign(abs(cos(b))**.6,cos(b)); v=d*(1.3 if twin else 1)*math.copysign(abs(sin(b))**.6,sin(b)); row.append((q*c-u*s,q*s+u*c,v))
                rows.append(row)
            t.grid(rows,P,tint=GR,caps=False,smooth=60)
        t.lathe([(0,-H-.02),(.09,-H-.02),(.105,-H*.6),(.115,-.05),(.115,.05),(.105,H*.7),(.098,H+.02),(.085,H+.03),(.085,H+.055),(.078,H+.062),(.062,H+.066),(.058,H+.10),(.048,H+.112),(0,H+.115)],P,40,tint=GR)
        for i in range(8): t.bolt((.074*cos(i*pi/4),.074*sin(i*pi/4),H+.060),(0,0,1),.010,I)
        t.lathe([(0,H+.114),(.018,H+.114),(.018,H+.128),(0,H+.128)],B,6,smooth=20)
        if twin: 
            # drum of the brake behind
            t.lathe([(.05,-H-.05),(.205,-H-.05),(.215,-H-.04),(.215,-H+.05),(.19,-H+.06)],I,56)
            for i in range(10): t.dome((.185*cos(i*.628),.185*sin(i*.628),-H-.05),(0,0,-1),.010,I,.6,8)
def planksbox(t,w,h,d,pos,mat='boards',tint=FL,n=8,along='z',gap=.006,seed=1):
    r=random.Random(seed); x,y,z=pos
    for i in range(n):
        k=(i+.5)/n-.5; q=.80+.35*r.random(); c=tuple(a*q for a in tint); dy=(r.random()-.5)*.006; e=(r.random()-.5)*.02
        if along=='z': t.box(w/n-gap,h,d+e,mat,(x+k*w,y+dy,z+e/2),rot=((r.random()-.5)*.002,0,(r.random()-.5)*.012),bevel=.004,tint=c,uv='z')
        else: t.box(w+e,h,d/n-gap,mat,(x+e/2,y+dy,z+k*d),bevel=.004,tint=c)

def lorry():
    t=Thing('lorry'); f,re=2.1,-2.0; rn=random.Random(7)
    for s in (-1,1):
        with t.at((s*.86,.45,f),rot=(rn.random()*.5,0 if s>0 else pi,0)): castwheel(t,.45,.13)
        with t.at((s*.88,.52,re),rot=(rn.random()*.5,0 if s>0 else pi,0)): castwheel(t,.52,.14,True)
        leafspring(t,s*.60,f,.635,1.10,8); leafspring(t,s*.62,re,.72,1.42,10,wide=.08)
        # frame: channel with its flanges, rivets at the brackets
        for dy in (-.08,.08): t.box(.075,.010,6.1,P,(s*.43,.86+dy,-.25),bevel=.002,tint=GR)
        t.box(.010,.16,6.1,P,(s*.465,.86,-.25),bevel=.002,tint=GR)
        for z in (-3.1,-2.7,-1.3,-.4,.5,1.55,2.62):
            t.box(.012,.13,.16,P,(s*.474,.86,z),bevel=.003,tint=GR)
            for a in (-.05,.05):
                for b in (-.04,.04): t.dome((s*.480,.86+b,z+a),(s,0,0),.0085,P,.65,9,tint=GR)
        # dumb irons and hook
        t.tube([(s*.43,.86,2.75),(s*.45,.85,2.90),(s*.50,.78,2.98),(s*.55,.72,2.98)],lambda k:.040-.012*k,P,14,smooth_path=2,tint=GR) if 0 else None
        t.tube([(s*.44,.86,2.80),(s*.44,.86,2.90),(s*.44,.80,2.96),(s*.44,.74,2.93),(s*.44,.74,2.88)],.016,I,12,smooth_path=2)
        guard(t,[(1.56,.60),(1.66,.86),(1.90,1.03),(2.30,1.03),(2.56,.90),(2.68,.62)],s*.89,.30)
        for z in (1.76,2.42): t.tube([(s*.47,.88,z),(s*.62,.90,z),(s*.80,.985,z)],.013,I,10,smooth_path=2)
        planksbox(t,.32,.035,.92,(s*.90,.60,1.02),n=3,tint=WD,seed=int(5+s)); t.tube([(s*.47,.80,.75),(s*.60,.585,.75),(s*1.0,.575,.75)],.014,I,10,smooth_path=1); t.tube([(s*.47,.80,1.30),(s*.60,.585,1.30),(s*1.0,.575,1.30)],.014,I,10,smooth_path=1)
    for z in (2.62,1.45,.35,-.9,-2.6,-3.2): t.box(.86,.12,.05,P,(0,.86,z),bevel=.004,tint=GR)
    # axles, steering, shaft, worm box
    with t.at((0,.43,f)):
        t.box(1.36,.085,.022,P,(0,0,0),bevel=.004,tint=GR)
        for dy in (-.045,.045): t.box(1.36,.022,.07,P,(0,dy,0),bevel=.005,tint=GR)
        for s in (-1,1): t.rod((s*.69,-.10,0),(s*.69,.12,0),.034,I,18,bevel=.005); t.rod((s*.69,-.06,0),(s*.64,-.07,-.22),.017,I,12)
        t.rod((-.64,-.07,-.22),(.64,-.07,-.22),.015,S,12); t.rod((.64,.02,.0),(.46,.33,-.55),.014,S,12)
    t.rod((-.78,.52,re),(.78,.52,re),.070,P,28,tint=GR)
    with t.at((0,.53,re)):
        t.lathe([(.22*sin(a),.19*cos(a)*-1) for a in [i/18*pi for i in range(19)]],P,32,tint=GR); t.lathe([(.19,-.012),(.262,-.012),(.262,.012),(.19,.012)],P,40,tint=GR)
        for i in range(14): t.bolt((.244*cos(i*.4488),.244*sin(i*.4488),.012),(0,0,1),.009,I)
        t.rod((0,.06,.10),(0,.10,.34),.062,P,20,bevel=.006,tint=GR)
    t.rod((0,.63,-1.66),(0,.70,.55),.034,I,18); 
    for z,y in ((-1.60,.632),(.50,.698)): t.rod((0,y-.002,z-.05),(0,y+.002,z+.05),.062,I,20,bevel=.008); 
    # gearbox, flywheel case, sump, exhaust with silencer
    t.box(.36,.34,.62,I,(0,.80,.80),bevel=.03,seg=3); t.box(.40,.05,.66,I,(0,.90,.80),bevel=.008)
    for i in range(6):
        for s in (-1,1): t.bolt((s*.185,.925,.53+i*.108),(0,1,0),.009,I)
    with t.at((0,.86,1.28)): t.lathe([(.05,-.12),(.20,-.10),(.25,-.03),(.25,.05),(.10,.09)],I,40)
    t.box(.34,.26,.95,I,(0,.80,1.98),bevel=.05,seg=3)
    t.tube([(.24,1.05,1.95),(.30,.92,1.60),(.33,.70,1.30),(.34,.66,.6)],.032,I,16,smooth_path=2); t.rod((.34,.66,.60),(.34,.62,-.30),.085,I,28,bevel=.02); t.tube([(.34,.62,-.30),(.36,.60,-.9),(.44,.56,-1.30)],.030,I,16,smooth_path=2)
    # engine: four cylinders in pairs, seen past the open side of the bonnet
    for z in (1.78,2.18):
        t.box(.26,.30,.34,I,(0,1.14,z),bevel=.02,seg=3)
        for a in (-.09,.09): t.rod((.0,1.28,z+a),(.0,1.33,z+a),.030,B,18,bevel=.004); t.tube([(0,1.33,z+a),(.03,1.38,z+a),(.13,1.34,2.0)],.005,R,8,smooth_path=2)
    # bonnet: top in two leaves with a brass hinge, sides with pressed louvres
    prof=[(-.365,.96),(-.365,1.40),(-.345,1.475),(-.24,1.565),(-.10,1.615),(0,1.625),(.10,1.615),(.24,1.565),(.345,1.475),(.365,1.40),(.365,.96)]
    q=[prof[0]]
    for a,b in zip(prof,prof[1:]):
        for k in range(1,5): q.append((a[0]+(b[0]-a[0])*k/4,a[1]+(b[1]-a[1])*k/4))
    rows=[]
    for i in range(9):
        z=1.52+i/8*1.02; rows.append([(x+(.004*sin(z*9+y*7)),y+.003*sin(z*7+x*9),z) for x,y in q])
    t.grid(rows,P,closed=False,caps=False,tint=GR,smooth=60); t.grid([[(x*.988,y-.005,z) for x,y,z in reversed(r)] for r in rows],P,closed=False,caps=False,tint=GR,smooth=60)
    t.rod((0,1.630,1.53),(0,1.630,2.53),.008,B,10)
    for s in (-1,1):
        t.rod((s*.352,1.470,1.53),(s*.352,1.470,2.53),.006,P,8,tint=GR)
        for i in range(9):
            with t.at((s*.366,1.19,1.66+i*.092)): t.mesh([(0,-.12,-.03),(0,.12,-.03),(s*.020,.112,.012),(s*.020,-.112,.012),(0,-.12,.014),(0,.12,.014)],[(0,1,2,3),(3,2,5,4),(0,3,4),(1,5,2)] if s<0 else [(3,2,1,0),(4,5,2,3),(4,3,0),(2,5,1)],P,tint=GR,smooth=30)
        for z in (1.62,2.44): t.box(.012,.05,.030,I,(s*.372,1.02,z),bevel=.003); t.rod((s*.375,1.04,z),(s*.395,.97,z),.006,I,8)
        t.tube([(s*.369,1.33,1.98),(s*.40,1.33,1.99),(s*.40,1.33,2.09),(s*.369,1.33,2.10)],.006,B,8,smooth_path=2)
    # radiator: cast shell, gilled tubes, cap, name plate left to the lettering
    zf=2.56
    t.plate([(-.42,.80),(.42,.80),(.42,1.52),(.36,1.60),(.13,1.68),(-.13,1.68),(-.36,1.60),(-.42,1.52)],.045,P,bevel=.010,seg=3,tint=BK) if 0 else None
    with t.at((0,0,zf-.02)):
        for s in (-1,1): t.box(.085,.80,.11,I,(s*.385,1.20,.045),bevel=.018,seg=3)
        t.plate([(-.43,1.50),(.43,1.50),(.40,1.62),(.30,1.665),(.14,1.70),(-.14,1.70),(-.30,1.665),(-.40,1.62)],.115,I,bevel=.016,seg=3)
        t.box(.86,.12,.12,I,(0,.82,.050),bevel=.018,seg=3)
        for s in (-1,1):
            for y in (.90,1.06,1.22,1.38,1.52): t.bolt((s*.40,y,.10),(0,0,1),.011,I)
        for i in range(8): t.bolt((-.35+i*.1,.83,.110),(0,0,1),.011,I)
        for i in range(19):
            x=-.324+i*.036; t.rod((x,.88,.045),(x,1.51,.045),.0085,B if i%7==3 else S,8)
        for i in range(56): t.box(.68,.0022,.040,S,(0,.885+i*.0112,.045),bevel=0,tint=(.55,.55,.55))
        t.box(.68,.66,.01,'steelDark',(0,1.19,-.01),bevel=0,tint=(.05,.05,.05))
        with t.at((0,1.70,.055),axis=(0,1,0)): t.lathe([(.075,-.02),(.075,.015),(.062,.022),(.062,.050),(.070,.054),(.070,.068),(.050,.080),(.018,.084),(.018,.100),(0,.104)],B,32)
        for s in (-1,1): t.rod((s*.062,1.774,.055),(s*.100,1.774,.055),.010,B,10,bevel=.003)
        # tow bar and starting handle
        t.box(1.30,.10,.055,W,(0,.74,.16),bevel=.010,tint=GR); 
        for s in (-1,1): t.box(.05,.13,.012,I,(s*.44,.74,.193),bevel=.002); t.bolt((s*.44,.74,.199),(0,0,1),.013,I)
        t.tube([(0,.66,.05),(0,.66,.24),(.02,.655,.26),(.13,.53,.27),(.14,.52,.29),(.14,.52,.44)],.013,S,12,smooth_path=2); t.rod((.14,.52,.31),(.14,.52,.43),.019,W,14,bevel=.004,tint=TI)
        t.tube([(-.02,.655,.27),(.03,.70,.275),(.14,.60,.30)],.004,L,6,smooth_path=2)
    for s in (-1,1):
        lamp(t,(s*.57,1.22,2.62),.125); t.tube([(s*.57,1.01,2.59),(s*.55,.90,2.58),(s*.46,.88,2.55)],.014,I,10,smooth_path=2)
        # oil side lamps
        with t.at((s*.84,1.50,1.56)):
            t.box(.10,.13,.10,P,(0,.02,0),bevel=.008,tint=BK); 
            with t.at((0,.085,0),axis=(0,1,0)): t.lathe([(.05,0),(.032,.03),(.032,.05),(.044,.055),(.030,.075),(0,.080)],P,18,tint=BK)
            with t.at((0,.02,.05)): t.lathe([(.043,0),(.048,.004),(.048,.016),(.040,.020),(.036,.012),(0,.008)],B,24)
            with t.at((0,-.075,0),axis=(0,1,0)): t.lathe([(0,-.03),(.030,-.03),(.034,-.02),(.034,.03)],P,16,tint=BK)
            t.rod((-s*.05,.02,-.03),(-s*.12,.0,-.05),.009,I,8)
    # scuttle with dash, floor, pedals, seat, levers, wheel
    t.box(1.50,.62,.028,P,(0,1.27,1.48),bevel=.004,tint=GR); t.box(1.52,.03,.05,W,(0,1.585,1.48),bevel=.008,tint=TI)
    t.box(.20,.13,.03,W,(-.12,1.42,1.455),bevel=.004,tint=TI)
    with t.at((-.16,1.42,1.44),rot=(0,pi,0)): t.lathe([(0,.004),(.035,.004),(.038,.010),(.043,.010),(.043,0)],B,28)
    with t.at((-.06,1.42,1.44),rot=(0,pi,0)): t.lathe([(0,.016),(.010,.016),(.012,.004),(.024,.004),(.024,0)],B,20)
    planksbox(t,1.88,.035,1.30,(0,.985,.83),n=9,seed=3,tint=WD)
    for x,z in ((.30,1.30),(.46,1.33),(.60,1.30)): t.rod((x,1.0,z+.05),(x,1.12,z-.02),.009,S,10); t.box(.075,.012,.095,S,(x,1.135,z-.035),rot=(.7,0,0),bevel=.003)
    t.box(1.80,.40,.50,P,(0,1.195,.40),bevel=.008,tint=GR); 
    for x in (-.45,.45): t.box(.80,.33,.012,P,(x,1.19,.652),bevel=.003,tint=GR); t.rod((x,1.30,.66),(x,1.30,.685),.012,B,12)
    def cushion(w,h,d,pos,rot,n,m):
        with t.at(pos,rot):
            rows=[]
            for i in range(n*6+1):
                r=[]
                for j in range(m*6+1):
                    u=i/(n*6); v=j/(m*6); e=min(1,min(u,1-u)*14)**.5*min(1,min(v,1-v)*8)**.5
                    b=abs(sin(u*n*pi))**.6*abs(sin(v*m*pi))**.6
                    r.append(((u-.5)*w,h*(e*(.62+.38*b))-.0,(v-.5)*d))
                rows.append(r)
            t.grid(rows,L,closed=False,caps=False,smooth=80); t.box(w,h*.30,d,L,(0,h*.05,0),bevel=.012)
            for i in range(1,n):
                for j in range(1,m): t.dome(((i/n-.5)*w,h*.60,(j/m-.5)*d),(0,1,0),.010,L,.5,8)
    cushion(1.74,.15,.50,(0,1.39,.42),None,9,3); cushion(1.74,.13,.46,(0,1.76,.13),(-pi/2-.14+pi,0,0) if 0 else (pi/2-.14,0,0),9,3)
    t.box(1.78,.52,.03,P,(0,1.72,.085),rot=(-.14,0,0),bevel=.005,tint=GR)
    t.rod((.42,1.10,1.40),(.42,1.655,.87),.019,S,16); t.rod((.42,1.02,1.47),(.42,1.12,1.38),.05,I,18,bevel=.01)
    with t.at((.42,1.665,.86),axis=(0,.70,-.72)):
        t.ring(.225,.0155,W,52,14,tint=TI); t.lathe([(0,-.03),(.040,-.03),(.045,-.012),(.045,.014),(.032,.022),(0,.024)],B,24)
        for i in range(4): t.tube([(.03*cos(i*pi/2+.4),.03*sin(i*pi/2+.4),0),(.12*cos(i*pi/2+.4),.12*sin(i*pi/2+.4),-.006),(.217*cos(i*pi/2+.4),.217*sin(i*pi/2+.4),0)],.001,I,flat=(.024,.010),up=(0,0,1))
        t.ring(.085,.005,B,30,8,pos=(0,0,.035)); 
        for a in (.4,1.2): t.rod((0,0,.038),(.10*cos(a),.10*sin(a),.042),.004,B,8)
    for x,h in ((.88,1.52),(.95,1.46)):
        t.tube([(x,.92,.80),(x,1.20,.77),(x+.01,h,.66)],.012,S,12,smooth_path=2); t.rod((x+.01,h-.02,.67),(x+.012,h+.10,.63),.015,S,14,bevel=.005); t.rod((x+.026,h-.06,.655),(x+.028,h+.05,.61),.004,S,8)
    t.plate([(-.10,0),(.10,0),(.12,.14),(-.12,.14)],.008,I,bevel=.002) if 0 else None
    # bulb horn
    t.tube([(.70,1.62,1.46),(.74,1.66,1.52),(.76,1.66,1.62),(.76,1.65,1.70)],.011,B,12,smooth_path=2)
    with t.at((.76,1.65,1.70)): t.lathe([(.011,0),(.016,.05),(.030,.10),(.062,.135),(.064,.136),(.030,.104)],B,28)
    with t.at((.69,1.61,1.42),axis=(-.3,-.3,-1)): t.lathe([(.012,0),(.020,.01),(.040,.05),(.042,.08),(.028,.115),(0,.125)],R,20)
    # hoops of the cab hood
    for z in (.10,1.30): t.tube([(-.92,1.40,z),(-.93,2.10,z),(-.70,2.30,z),(0,2.355,z),(.70,2.30,z),(.93,2.10,z),(.92,1.40,z)],.013,I,10,smooth_path=3)
    # body: floor, cross bearers, drop sides of three planks with their irons, tailboard with chains
    planksbox(t,2.14,.045,3.74,(0,1.150,-1.72),n=13,seed=9,tint=WD)
    for z in (-3.35,-2.55,-1.75,-.95,-.15): t.box(2.10,.075,.085,W,(0,1.09,z),bevel=.008,tint=GR); t.tube([(-1.08,1.10,z),(-.9,1.03,z),(-.46,.95,z)],.013,I,8); t.tube([(1.08,1.10,z),(.9,1.03,z),(.46,.95,z)],.013,I,8)
    for s in (-1,1): t.box(.10,.12,3.74,W,(s*.44,1.0,-1.72),bevel=.008,tint=GR,uv='z')
    LG=tuple(a*1.5 for a in GR)
    def board(w,y,at,axis,seed):
        r=random.Random(seed); k=.8+.4*r.random(); c=tuple(a*k for a in LG)
        if axis=='z': t.box(.032,.186,w,W,(at,y,-1.72),rot=((r.random()-.5)*.004,0,(r.random()-.5)*.02),bevel=.005,tint=c,uv='z')
        else: t.box(w,.186,.032,W,(0,y,at),rot=((r.random()-.5)*.02,0,(r.random()-.5)*.004),bevel=.005,tint=c)
    for i in range(3):
        for s in (-1,1): board(3.72,1.275+i*.196,s*1.082,'z',i*7+s+3)
        board(2.13,1.275+i*.196,.145,'x',i+20); board(2.13,1.275+i*.196,-3.585,'x',i+30)
    for s in (-1,1):
        for z in (-3.45,-2.6,-1.72,-.85,.02):
            t.box(.010,.60,.050,I,(s*1.104,1.46,z),bevel=.002)
            for y in (1.24,1.31,1.44,1.50,1.64,1.71): t.bolt((s*1.110,y,z),(s,0,0),.009,I)
            t.rod((s*1.10,1.165,z-.045),(s*1.10,1.165,z+.045),.013,I,12)
        t.box(.016,.045,3.70,I,(s*1.082,1.770,-1.72),bevel=.004) if 0 else None
        for x in (.40,.86):
            t.box(.050,.60,.010,I,(s*x,1.46,-3.606),bevel=.002)
            for y in (1.25,1.44,1.64,1.71): t.bolt((s*x,y,-3.612),(0,0,-1),.009,I)
        # chain of the tailboard: links
        a=Vector((s*1.09,1.72,-3.45)); b=Vector((s*1.05,1.33,-3.64))
        for i in range(13):
            k=(i+.5)/13; p=a.lerp(b,k)+Vector((s*.02*sin(k*pi),-.03*sin(k*pi),-.05*sin(k*pi))); d=(b-a).normalized()
            with t.at(tuple(p),axis=tuple(d)):
                with t.at(rot=(0,0,i%2*pi/2)): t.tube([(-.009,0,-.016),(-.009,0,.016),(0,0,.024),(.009,0,.016),(.009,0,-.016),(0,0,-.024)],.0034,I,6,closed=True,smooth_path=1)
        t.rod((s*1.085,1.74,-3.62),(s*1.135,1.74,-3.62),.010,I,10,bevel=.002); t.rod((s*1.13,1.78,-3.62),(s*1.13,1.60,-3.62),.008,I,8)
        # rear lamp, tool boxes, petrol tins of two gallons
    for z in (.05,-.83,-1.71,-2.59,-3.47): t.tube([(-1.055,1.30,z),(-1.055,2.25,z),(-.80,2.62,z),(0,2.80,z),(.80,2.62,z),(1.055,2.25,z),(1.055,1.30,z)],.001,W,flat=(.045,.022),up=(1,0,0),smooth_path=3,tint=WD,uv='long')
    for x,y in ((0,2.755),(-.60,2.655),(.60,2.655),(-1.015,2.2),(1.015,2.2)): t.box(.035,.018,3.55,W,(x,y,-1.71),bevel=.004,tint=WD,uv='z')
    t.box(.40,.32,.80,P,(-.76,.78,-.42),bevel=.010,tint=GR); t.box(.42,.018,.82,P,(-.76,.948,-.42),bevel=.005,tint=GR); t.box(.012,.06,.05,I,(-.968,.91,-.42),bevel=.002); t.ring(.018,.004,I,14,6,pos=(-.98,.88,-.42))
    for k in range(3):
        with t.at((.74,.80,-.12-k*.19),rot=(0,.04*(k-1),0)):
            c=hx((0x7a2a1c,0x55583c,0x8a7a3a)[k]); t.box(.255,.29,.155,P,(0,0,0),bevel=.012,seg=3,tint=c); t.rod((.07,.145,0),(.07,.172,0),.026,B,18,bevel=.003); t.tube([(-.10,.145,0),(-.095,.190,0),(-.02,.190,0),(-.015,.145,0)],.007,I,8,smooth_path=2)
            for s in (-1,1): t.box(.17,.11,.003,P,(0,-.02,s*.0785),bevel=.001,tint=tuple(a*1.2 for a in c))
    t.box(.34,.02,.66,I,(.74,.645,-.31),bevel=.004); 
    for z in (-.60,-.02): t.tube([(.46,.90,z),(.62,.655,z),(.90,.655,z),(.90,.76,z)],.010,I,8,smooth_path=1)
    with t.at((-.60,1.00,-3.60)): t.box(.11,.13,.09,P,(0,0,0),bevel=.008,tint=BK); t.lathe([(0,0)],P) if 0 else None; t.rod((0,0,-.045),(0,0,-.062),.034,B,20,bevel=.004)
    # sprag, rope on a hook, spade along the side
    t.rod((.30,.60,-1.55),(.34,.34,-2.45),.018,I,12,bevel=.004)
    with t.at((1.128,1.36,-2.15),axis=(1,0,.02)):
        for k in range(4): t.ring(.13+.008*(k%2),.011,'rope',34,8,pos=(0,-.08,k*.011+.004))
        t.rod((0,.05,-.02),(0,.05,.06),.008,I,8)
    t.done(ao=.35,rays=26,wear=.55,lods=(.24,.045))

def clothhood(name,base,w,d,setup,frames=60,quality=7,stiff=9):
    # canvas laid over hoops by the simulation: pinned along the lower edge, it sags between them and wrinkles
    sc=bpy.context.scene
    n=len(base); m=len(base[0]); V=[p for r in base for p in r]; F=[(i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(n-1) for j in range(m-1)]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    obs=setup()
    for q in obs:
        q.modifiers.new('c','COLLISION'); q.collision.thickness_outer=.006; q.collision.cloth_friction=12
    vg=o.vertex_groups.new(name='pin')
    for i in range(n):
        for j in range(m):
            k=1 if j<2 or j>m-3 else (.85 if i in (0,n-1) else 0)
            if k: vg.add([i*m+j],k,'REPLACE')
    c=o.modifiers.new('cloth','CLOTH'); s=c.settings; s.quality=quality; s.mass=.5; s.air_damping=1.5; s.tension_stiffness=s.compression_stiffness=40; s.shear_stiffness=14; s.bending_stiffness=stiff; s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=-.025
    c.collision_settings.collision_quality=3; c.collision_settings.distance_min=.008; c.collision_settings.use_self_collision=False
    # gravity points down the scene's y axis here
    sc.gravity=(0,-9.81,0); c.point_cache.frame_end=frames; sc.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f)
    q=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); P2=[v.co.copy() for v in q.vertices]
    for x in obs+[o]: bpy.data.objects.remove(x)
    return [[tuple(P2[i*m+j]) for j in range(m)] for i in range(n)]
def hood(name,z0,z1,w,y0,shoulder,top,hoops,step,tint,sag=.05,ends=(False,False),stiff=9):
    n=int((z1-z0)/step)+1; prof=[(-w,y0),(-w,shoulder-.12),(-w*.96,shoulder+.02),(-w*.74,top-.17),(-w*.35,top-.035),(0,top),(w*.35,top-.035),(w*.74,top-.17),(w*.96,shoulder+.02),(w,shoulder-.12),(w,y0)]
    pr=[Vector((x,y,0)) for x,y in prof]
    for _ in range(2): pr=[pr[0]]+[q for a,b in zip(pr,pr[1:]) for q in (a.lerp(b,.25),a.lerp(b,.75))]+[pr[-1]]
    L2=[0]
    for a,b in zip(pr,pr[1:]): L2.append(L2[-1]+(b-a).length)
    m=int(L2[-1]/step)+1; line=[]
    for j in range(m):
        s=j/(m-1)*L2[-1]; i=max(k for k in range(len(L2)) if L2[k]<=s+1e-9); i=min(i,len(pr)-2); line.append(pr[i].lerp(pr[i+1],(s-L2[i])/(L2[i+1]-L2[i])))
    rnd=random.Random(name)
    base=[[(p.x*1.012,p.y+.012+rnd.random()*.006,z0+(z1-z0)*i/(n-1)) for p in line] for i in range(n)]
    def setup():
        r=[]
        for z in hoops:
            cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.016; cu.bevel_resolution=2; sp=cu.splines.new('POLY'); sp.points.add(len(line)-1)
            for k,p in enumerate(line): sp.points[k].co=(p.x*.985,p.y-.012,z,1)
            ob=bpy.data.objects.new('h',cu); bpy.context.scene.collection.objects.link(ob); mm=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); ob=bpy.data.objects.new('h',mm); bpy.context.scene.collection.objects.link(ob); r.append(ob)
        return r
    rows=clothhood(name,base,w,z1-z0,setup,stiff=stiff)
    t=Thing(name)
    # outside and inside are two sheets, so light doesn't leak through
    t.grid([list(reversed(r)) for r in rows],'cloth',closed=False,caps=False,tint=tint,smooth=80) if 0 else t.grid(rows,'cloth',closed=False,caps=False,tint=tint,smooth=80)
    # hem, eyelets and rope along the lower edge
    for e in (0,-1):
        s=-1 if e==0 else 1
        for k in range(2,len(rows)-1,7):
            p=rows[k][e]; t.ring(.016,.004,B,14,6,pos=(p[0]+s*.004,p[1]+.05,p[2]),axis=(1,0,0))
            a=rows[min(k+3,len(rows)-1)][e]; t.tube([(p[0]+s*.008,p[1]+.05,p[2]),(p[0]+s*.012,p[1]-.10,p[2]+.05),(a[0]+s*.010,a[1]-.13,a[2])],.005,'rope',6,smooth_path=2)
    return t,rows
def endsheet(t,rows,z,w,y0,tint,open_=0,out=-1):
    # flap at the end, gathered in folds
    n=46; k=18; edge=rows; V=[]
    m=len(edge); 
    for i in range(k):
        v=i/(k-1); r=[]
        for j in range(n):
            u=j/(n-1); p=edge[int(u*(m-1))]; y=p[1]*(1-v)+(y0)*v; x=p[0]*(1-v*.02)
            r.append((x,min(y,p[1]),z+out*(.020+.055*v*sin(u*34+sin(u*9)*2)*(.4+.6*abs(sin(u*5))) )))
        V.append(r)
    t.grid(V,'cloth',closed=False,caps=False,tint=tint,smooth=80)
def tilt():
    t,rows=hood('lorrytilt',-3.64,.20,1.10,1.60,2.30,2.86,(.05,-.83,-1.71,-2.59,-3.47),.045,hx(0x9b9070))
    endsheet(t,rows[-1],.21,1.1,1.62,hx(0x9b9070),out=.4)
    t.done(ao=.4,rays=20,wear=0,lods=(.25,.05))
def cab():
    t,rows=hood('lorrycab',.02,1.50,.97,1.86,2.14,2.42,(.10,1.30),.040,hx(0x938867))
    t.done(ao=.4,rays=20,wear=0,lods=(.25,.05))

def tender():
    t=Thing('tender'); f,re=1.72,-1.70
    def wh(at,s,twin=False):
        with t.at(at,rot=(.3*s,0 if s>0 else pi,0)):
            with t.at(axis=(1,0,0)):
                for o in ((-.078,.078) if twin else (0,)):
                    # tyre with a studded tread, beaded edge
                    rows=[]; seg=96
                    pr=[(.318,-.030),(.334,-.048),(.365,-.060),(.400,-.054),(.424,-.036),(.434,-.014),(.434,.014),(.424,.036),(.400,.054),(.365,.060),(.334,.048),(.318,.030)]
                    for q,z in pr: rows.append([((q-(.007 if q>.42 and j%4==0 else 0))*cos(j/seg*math.tau),(q-(.007 if q>.42 and j%4==0 else 0))*sin(j/seg*math.tau),o+z) for j in range(seg)])
                    t.grid(rows,R,caps=False,smooth=45)
                    t.lathe([(.300,o-.032),(.322,o-.044),(.330,o-.044),(.330,o-.036),(.314,o-.026),(.310,o),(.314,o+.026),(.330,o+.036),(.330,o+.044),(.322,o+.044),(.300,o+.032),(.296,o),(.300,o-.032)],P,64,tint=GR)
                for i in range(12):
                    a=i/12*math.tau; c,s2=cos(a),sin(a); rows=[]
                    for q,w,d in ((.050,.014,.030),(.10,.017,.026),(.17,.0145,.022),(.27,.015,.022),(.302,.022,.026)):
                        rows.append([(q*c-w*cos(b)*s2,q*s2+w*cos(b)*c,d*sin(b)+(0 if not twin else .03)) for b in [j/12*math.tau for j in range(12)]])
                    t.grid(rows,P,tint=GR,caps=False,smooth=60)
                t.lathe([(0,-.09),(.075,-.09),(.082,-.05),(.082,.045),(.070,.055),(.050,.060),(.046,.105),(.038,.125),(0,.130)],P,32,tint=GR)
                for i in range(8): t.bolt((.064*cos(i*pi/4),.064*sin(i*pi/4),.054),(0,0,1),.008,I)
                t.rod((.305,0,.02),(.27,0,.03),.004,B,8)
                if twin: t.lathe([(.05,-.14),(.16,-.14),(.165,-.13),(.165,-.07),(.15,-.07)],I,40)
    for s in (-1,1):
        wh((s*.71,.434,f),s); wh((s*.76,.434,re),s,True); leafspring(t,s*.42,f,.56,.98,6,wide=.05,rise=.06); leafspring(t,s*.46,re,.58,1.20,8,wide=.055)
        t.box(.045,.115,4.45,P,(s*.38,.70,-.2),bevel=.006,tint=GR); t.tube([(s*.38,.70,2.0),(s*.38,.69,2.16),(s*.40,.63,2.26)],lambda k:.036-.01*k,P,14,smooth_path=2,tint=GR)
        guard(t,[(1.08,.56),(1.22,.80),(1.42,.955),(1.72,1.00),(2.00,.93),(2.17,.72),(2.20,.60)],s*.73,.235); guard(t,[(-2.30,.66),(-2.14,.90),(-1.80,1.00),(-1.55,.99),(-1.28,.84),(-1.14,.60)],s*.80,.34)
        planksbox(t,.29,.028,2.20,(s*.735,.565,-.05),n=2,seed=int(4+s),tint=WD)
        for z in (.75,-.75): t.tube([(s*.40,.68,z),(s*.52,.555,z),(s*.86,.550,z)],.012,I,8,smooth_path=1)
        lamp(t,(s*.41,1.02,2.12),.118,hx(0x33322a)); t.tube([(s*.41,.83,2.09),(s*.40,.76,2.06),(s*.38,.74,2.02)],.013,I,10,smooth_path=2)
        with t.at((s*.70,1.24,.93)):
            t.box(.085,.11,.085,P,(0,0,0),bevel=.008,tint=BK); t.rod((0,0,.040),(0,0,.056),.034,B,20,bevel=.004)
            with t.at((0,.055,0),axis=(0,1,0)): t.lathe([(.04,0),(.026,.025),(.034,.035),(.022,.055),(0,.058)],P,16,tint=BK)
        # side planks, seats along the bed, supports
        for i in range(2): t.box(.026,.150,1.98,W,(s*.815,1.0+i*.158,-1.50),bevel=.004,tint=tuple(a*(1.35+.2*i) for a in GR),uv='z')
        for z in (-2.35,-1.5,-.65):
            t.box(.008,.34,.040,I,(s*.832,1.08,z),bevel=.002); [t.bolt((s*.836,y,z),(s,0,0),.008,I) for y in (.96,1.04,1.13,1.20)]
        planksbox(t,.27,.026,1.86,(s*.655,1.225,-1.50),n=2,seed=int(8+s),tint=WD)
        for z in (-2.2,-1.5,-.8): t.box(.05,.28,.04,W,(s*.56,1.07,z),bevel=.005,tint=WD)
    t.rod((-.70,.434,f),(.70,.434,f),.026,I,16); t.box(.78,.055,.045,I,(0,.445,f),bevel=.01); t.rod((-.60,.40,f-.16),(.60,.40,f-.16),.012,S,10)
    t.rod((-.74,.434,re),(.74,.434,re),.046,I,22)
    with t.at((0,.45,re)):
        t.lathe([(.17*sin(a),-.16*cos(a)) for a in [i/16*pi for i in range(17)]],I,28); t.lathe([(.15,-.01),(.195,-.01),(.195,.01),(.15,.01)],I,32); [t.bolt((.18*cos(i*.5236),.18*sin(i*.5236),.01),(0,0,1),.007,I) for i in range(12)]
        t.rod((0,.0,.12),(0,.10,1.60),.045,I,20)
    t.box(.28,.26,.50,I,(0,.62,.46),bevel=.03,seg=3); t.box(.30,.20,.85,I,(0,.60,1.35),bevel=.04,seg=3); t.rod((-.30,.52,.7),(-.30,.50,-.35),.065,I,24,bevel=.02); t.tube([(-.30,.50,-.35),(-.32,.48,-1.0),(-.45,.42,-1.6)],.022,I,14,smooth_path=2)
    # bonnet, tapering to the radiator; louvres; strap
    def outl(w,h): return [(-w,0),(-w,h*.40),(-w,h*.70),(-w*.93,h*.83),(-w*.74,h*.93),(-w*.40,h*.985),(0,h),(w*.40,h*.985),(w*.74,h*.93),(w*.93,h*.83),(w,h*.70),(w,h*.40),(w,0)]
    rows=[]
    for i in range(12):
        k=i/11; w=.285+(.405-.285)*k**1.1; h=.585+(.66-.585)*k; z=1.96-(1.96-.86)*k; rows.append([(x+.002*sin(z*17+y*9),y+.70,z) for x,y in outl(w,h)])
    rows=[list(reversed(r)) for r in rows]
    t.grid(rows,P,closed=False,caps=False,tint=GR,smooth=60); t.grid([[(x*.985,y-.005,z) for x,y,z in reversed(r)] for r in rows],P,closed=False,caps=False,tint=GR,smooth=60)
    t.rod((0,1.288,1.95),(0,1.363,.87),.007,B,10)
    for s in (-1,1):
        for i in range(7):
            z=1.12+i*.105; w=.405-(z-.86)/1.1*.12
            t.mesh([(s*w,.80,z-.03),(s*w,1.02,z-.03),(s*(w+.018),1.01,z+.014),(s*(w+.018),.81,z+.014),(s*w,.80,z+.016),(s*w,1.02,z+.016)],[(0,1,2,3),(3,2,5,4),(0,3,4),(1,5,2)] if s<0 else [(3,2,1,0),(4,5,2,3),(4,3,0),(2,5,1)],P,tint=GR,smooth=30)
        t.tube([(s*(.365),1.10,1.42),(s*.385,1.10,1.43),(s*.385,1.10,1.50),(s*(.358),1.10,1.51)],.005,B,8,smooth_path=2)
    # radiator with rounded shoulders, honeycomb behind a stone guard
    o=[(x,y) for x,y in outl(.315,.64)]
    t.plate([(x,y+.655) for x,y in reversed(o)],.10,B,bevel=.012,seg=3,tint=(.62,.62,.55)) if 0 else None
    rows=[]
    for k,z in ((1.0,1.945),(1.02,1.955),(1.02,2.035),(1.0,2.050),(.87,2.052),(.85,2.040),(.85,2.0)): rows.append([(x*k,.975+(y+.655-.975)*k,z) for x,y in outl(.315,.64)])
    t.grid([list(r) for r in rows],B,closed=True,caps=False,tint=(.72,.72,.66),smooth=50)
    t.box(.50,.50,.006,'steelDark',(0,.96,2.0),bevel=0,tint=(.05,.05,.05))
    for i in range(26): t.box(.0022,.50,.030,S,(-.25+i*.02,.945,2.018),bevel=0,tint=(.6,.6,.55))
    for i in range(26): t.box(.50,.0022,.030,S,(0,.70+i*.02,2.018),bevel=0,tint=(.6,.6,.55))
    with t.at((0,1.295,1.995),axis=(0,1,0)): t.lathe([(.046,-.01),(.046,.012),(.036,.018),(.036,.040),(.046,.044),(.044,.058),(.020,.068),(0,.070)],B,28)
    t.tube([(0,.60,2.02),(0,.60,2.16),(.02,.59,2.18),(.10,.49,2.19),(.11,.48,2.21),(.11,.48,2.33)],.011,S,12,smooth_path=2)
    # scuttle, floor, seats, wheel, screen
    t.box(1.24,.50,.026,P,(0,1.05,.86),bevel=.004,tint=GR); t.box(1.26,.028,.05,W,(0,1.31,.86),bevel=.008,tint=TI)
    planksbox(t,1.48,.030,1.28,(0,.775,.20),n=7,seed=5,tint=WD); t.box(1.26,.28,.44,P,(0,.94,.0),bevel=.008,tint=GR)
    def pad(w,h,d,pos,rot,n,m):
        with t.at(pos,rot):
            rows=[]
            for i in range(n*6+1):
                rows.append([((i/(n*6)-.5)*w,h*(min(1,min(i,n*6-i)/(n*6)*14)**.5*min(1,min(j,m*6-j)/(m*6)*8)**.5*(.62+.38*abs(sin(i/6*pi))**.6*abs(sin(j/6*pi))**.6)),(j/(m*6)-.5)*d) for j in range(m*6+1)])
            t.grid(rows,L,closed=False,caps=False,smooth=80); t.box(w,h*.3,d,L,(0,h*.05,0),bevel=.01)
    pad(1.22,.14,.48,(0,1.08,.0),None,7,3); pad(1.22,.12,.44,(0,1.40,-.27),(pi/2-.15,0,0),7,3); t.box(1.26,.48,.026,P,(0,1.36,-.31),rot=(-.15,0,0),bevel=.005,tint=GR)
    t.rod((.33,.86,.82),(.33,1.315,.37),.016,S,14)
    with t.at((.33,1.325,.36),axis=(0,.72,-.69)):
        t.ring(.20,.0135,W,48,12,tint=TI); t.lathe([(0,-.02),(.034,-.02),(.036,.012),(.024,.018),(0,.020)],B,20)
        for i in range(4): t.rod((0,0,0),(.195*cos(i*pi/2+.3),.195*sin(i*pi/2+.3),0),.007,I,8)
    for x in (.70,.76): t.tube([(x,.75,.55),(x,1.05,.52),(x,1.28,.44)],.010,S,10,smooth_path=1); t.rod((x,1.26,.445),(x,1.35,.42),.014,S,12,bevel=.004)
    for x in (.22,.34,.46): t.box(.06,.01,.08,S,(x,.90,.72),rot=(.7,0,0),bevel=.002)
    t.tube([(-.62,1.32,.88),(-.62,1.76,.86),(.62,1.76,.86),(.62,1.32,.88)],.010,B,10); t.rod((-.62,1.54,.87),(.62,1.54,.87),.006,B,8)
    # bed, headboard, tailboard, hoops
    planksbox(t,1.62,.034,1.98,(0,.915,-1.50),n=10,seed=11,tint=WD)
    for z in (-.505,-2.505):
        for i in range(2): t.box(1.63,.150,.026,W,(0,1.0+i*.158,z),bevel=.004,tint=tuple(a*(1.3+.2*i) for a in GR))
    for x in (-.5,.5): t.box(.045,.33,.008,I,(x,1.08,-2.522),bevel=.002)
    for z in (-2.44,-1.5,-.56,.80): t.tube([(-.80,1.15,z),(-.80,1.72,z),(-.58,1.97,z),(0,2.045,z),(.58,1.97,z),(.80,1.72,z),(.80,1.15,z)],.001,W,flat=(.032,.018),up=(1,0,0),smooth_path=3,tint=WD)
    # spare tyre on the running board, tins, tool box, number lamp
    with t.at((.99,.99,.30)):
        rows=[]; 
        for q,z in ((.318,-.030),(.334,-.048),(.365,-.060),(.400,-.054),(.424,-.036),(.434,0),(.424,.036),(.400,.054),(.365,.060),(.334,.048),(.318,.030),(.318,-.030)): rows.append([(z,q*cos(j/80*math.tau),q*sin(j/80*math.tau)) for j in range(80)])
        t.grid(rows,R,caps=False,smooth=50)
        for a in (.6,2.6,4.6): t.box(.13,.010,.035,L,(0,.42*cos(a)*.0+.376*sin(a),.376*cos(a)),rot=(-a+pi/2,0,0),bevel=.002) if 0 else None
    for k in range(2):
        with t.at((-.76,.725,.35-k*.2),rot=(0,.03,0)):
            c=hx((0x55583c,0x7a2a1c)[k]); t.box(.255,.29,.155,P,(0,0,0),bevel=.012,seg=3,tint=c); t.rod((.07,.145,0),(.07,.172,0),.026,B,18,bevel=.003); t.tube([(-.10,.145,0),(-.095,.190,0),(-.02,.190,0),(-.015,.145,0)],.007,I,8,smooth_path=2)
    t.box(.24,.20,.52,P,(-.755,.68,-.42),bevel=.008,tint=GR); t.box(.012,.05,.04,I,(-.878,.75,-.42),bevel=.002)
    with t.at((-.55,.86,-2.53)): t.box(.09,.11,.07,P,(0,0,0),bevel=.006,tint=BK); t.rod((0,0,-.035),(0,0,-.050),.028,B,18,bevel=.003)
    t.done(ao=.3,rays=26,wear=.55,lods=(.25,.05))
def tenderhood():
    t,rows=hood('tenderhood',-2.52,.88,.82,1.46,1.74,2.09,(-2.44,-1.5,-.56,.80),.042,hx(0xa3987a))
    t.done(ao=.35,rays=20,wear=0,lods=(.25,.05))

def bike():
    t=Thing('bike'); K=hx(0x5a5940)
    def tyre(z,back):
        with t.at((0,.345,z),axis=(1,0,0)):
            rows=[]; seg=110
            for q,x in ((.283,-.020),(.296,-.031),(.318,-.035),(.334,-.026),(.343,-.010),(.343,.010),(.334,.026),(.318,.035),(.296,.031),(.283,.020)): rows.append([((q-(.004 if q>.33 and (j+(1 if x>0 else 0))%2 else 0))*cos(j/seg*math.tau),(q-(.004 if q>.33 and (j+(1 if x>0 else 0))%2 else 0))*sin(j/seg*math.tau),x) for j in range(seg)])
            t.grid(rows,R,caps=False,smooth=45)
            t.lathe([(.270,-.020),(.292,-.029),(.294,-.024),(.279,-.012),(.276,0),(.279,.012),(.294,.024),(.292,.029),(.270,.020),(.266,0),(.270,-.020)],P,72,tint=K)
            t.lathe([(0,-.062),(.010,-.062),(.022,-.050),(.034,-.044),(.034,-.036),(.022,-.030),(.022,.030),(.034,.036),(.034,.044),(.022,.050),(.010,.062),(0,.062)],S,28)
            for i in range(36):
                a=i/36*math.tau; b=a+(.55 if (i//2)%2 else -.55); s=1 if i%2 else -1
                t.rod((.031*cos(b),.031*sin(b),s*.040),(.270*cos(a),.270*sin(a),s*.006),.0014,S,5)
            if back: t.lathe([(.150,-.075),(.182,-.080),(.182,-.068),(.160,-.052),(.182,-.040),(.182,-.030),(.150,-.034)],P,56,tint=BK)
            else: t.lathe([(.090,.040),(.100,.040),(.100,.055),(.090,.055)],S,40)
    tyre(.70,False); tyre(-.68,True)
    def tb(a,b,r=.0135): t.rod(a,b,r,P,16,tint=BK)
    tb((0,.815,.430),(0,.770,-.215)); tb((0,.665,.475),(0,.615,-.170)); tb((0,.665,.475),(0,.250,.255),.0155); tb((0,.785,-.225),(0,.240,-.085)); tb((0,.250,.255),(0,.240,-.085),.012)
    for p in ((0,.815,.430),(0,.665,.475),(0,.770,-.215),(0,.615,-.170),(0,.25,.255),(0,.24,-.085)): t.lathe([(0,0)],P) if 0 else None; t.rod((-.022,p[1],p[2]),(.022,p[1],p[2]),.022,P,18,bevel=.006,tint=BK)
    t.rod((0,.60,.505),(0,.90,.400),.020,P,18,tint=BK); t.rod((0,.598,.506),(0,.612,.501),.027,S,20,bevel=.003); t.rod((0,.890,.404),(0,.910,.397),.027,S,20,bevel=.003)
    for s in (-1,1):
        x=s*.052; tb((x,.245,-.085),(x*1.25,.345,-.68),.010); tb((x*.6,.615,-.185),(x*1.25,.345,-.68),.008); t.rod((x*1.1,.345,-.68),(x*1.5,.345,-.68),.016,S,12,bevel=.003); t.bolt((x*1.5,.345,-.68),(s,0,0),.010,S)
        # fork: rocking girder with its spring
        t.tube([(s*.050,.345,.700),(s*.055,.55,.585),(s*.050,.80,.485),(s*.035,.93,.440)],.0125,P,14,smooth_path=2,tint=BK); t.bolt((s*.058,.345,.700),(s,0,0),.010,S)
        t.tube([(s*.062,.345,-.68),(s*.080,.52,-.86),(s*.080,.735,-1.00)],.006,P,10,smooth_path=2,tint=BK); t.tube([(s*.080,.735,-1.02),(s*.080,.735,-.40),(s*.045,.76,-.26)],.006,P,10,smooth_path=1,tint=BK)
        t.rod((s*.055,.345,.70),(s*.050,.62,.94) if 0 else (s*.052,.70,.66),.004,P,8,tint=BK)
        # panniers of leather, strapped
        with t.at((s*.155,.575,-.74)):
            t.box(.110,.250,.290,L,(0,0,0),bevel=.022,seg=3); t.box(.118,.110,.300,L,(s*.004,.085,0),bevel=.020,seg=3)
            for z in (-.08,.08): t.tube([(s*.062,.135,z),(s*.066,.02,z),(s*.064,-.07,z)],.001,L,flat=(.020,.004),tint=(.7,.7,.7)); t.box(.004,.022,.026,B,(s*.069,-.02,z),bevel=.001)
        # handlebar, levers, grips
        t.tube([(0,.945,.395),(s*.10,.975,.415),(s*.22,1.000,.400),(s*.31,.985,.270),(s*.335,.955,.080)],.0115,S,14,smooth_path=2); t.rod((s*.331,.963,.130),(s*.338,.950,.000),.0165,R,16,bevel=.004)
        t.tube([(s*.325,.955,.150),(s*.350,.930,.080),(s*.352,.915,-.005)],lambda k:.0055-.002*k,S,8,smooth_path=2); t.tube([(s*.322,.965,.155),(s*.23,.93,.38),(s*.06,.86,.42),(s*.02,.72,.36)],.0035,R,6,smooth_path=2)
        # foot boards
        t.box(.085,.008,.230,P,(s*.150,.232,.110),bevel=.002,tint=BK); t.box(.080,.005,.220,R,(s*.150,.238,.110),bevel=.001); t.rod((0,.240,.02),(s*.110,.228,.02),.008,I,8); t.rod((0,.240,.20),(s*.110,.228,.20),.008,I,8)
    t.tube([(0,.735,.605),(0,.735,.42)],.001,S,flat=(.02,.02)) if 0 else None
    pts=[(0+.021*cos(i*.62),.745+.021*sin(i*.62),.590-i*.0016) for i in range(96)]; t.tube(pts,.0036,S,7,up=(0,0,1))
    guard(t,[(.40,.45),(.46,.60),(.58,.70),(.72,.725),(.88,.680),(1.00,.56),(1.05,.40)],0,.085,tint=K); guard(t,[(-1.045,.36),(-1.02,.55),(-.90,.69),(-.70,.735),(-.50,.68),(-.36,.56)],0,.105,tint=K)
    # flat tank between the tubes, caps, pump, knee pads
    t.box(.128,.128,.600,P,(0,.728,.125),rot=(-.055+.11,0,0),bevel=.030,seg=4,tint=K); t.box(.132,.030,.52,P,(0,.728,.125),rot=(.055,0,0),bevel=.004,tint=hx(0x31412f))
    for z in (.32,.0): 
        with t.at((0,.795+(z-.1)*-.0,z),axis=(0,1,0)): t.lathe([(.026,-.012),(.026,.004),(.030,.006),(.030,.016),(.022,.020),(0,.021)],B,24)
    t.rod((-.045,.785,.16),(-.045,.838,.16),.010,B,14,bevel=.002)
    # engine: crankcase, barrel with fins, head, valve chest, carburettor, magneto, belt and chain cases
    with t.at((0,.315,.085),axis=(1,0,0)):
        t.lathe([(0,-.055),(.030,-.056),(.045,-.050),(.108,-.044),(.118,-.034),(.118,.034),(.108,.044),(.045,.050),(.030,.075),(0,.076)],S,44,tint=(1.1,1.1,1.1))
        for i in range(9): t.bolt((.110*cos(i*.698),.110*sin(i*.698),.036),(0,0,1),.006,S)
    with t.at((0,.425,.095),axis=(0,.996,.08)):
        t.lathe([(0,-.02),(.052,-.02),(.052,.205),(0,.205)],I,28)
        for i in range(13): t.lathe([(.045,i*.0145),(.078-.0012*max(0,i-8),i*.0145),(.078-.0012*max(0,i-8),i*.0145+.0036),(.045,i*.0145+.0036)],I,36)
        for i in range(5): t.box(.006,.10,.022,I,(-.03+i*.015,0,.215),bevel=.002)
        t.lathe([(0,.195),(.014,.195),(.014,.225),(.010,.228),(.010,.250),(.005,.262),(0,.262)],B,14)
    t.tube([(0,.690,.125),(.03,.70,.05),(.05,.52,-.06),(.03,.40,-.10)],.004,R,8,smooth_path=2)
    for z in (.055,.125): t.rod((.062,.33,z),(.062,.50,z+.012),.010,S,12); pts=[(.062+.013*cos(i*.8),.36+i*.0024,z+.013*sin(i*.8)) for i in range(48)]; t.tube(pts,.002,S,6)
    with t.at((0,.505,-.02),axis=(0,1,0)): t.lathe([(.016,-.05),(.026,-.045),(.026,.005),(.018,.010),(.018,.055),(.012,.060),(0,.060)],B,22)
    t.rod((0,.515,-.02),(0,.515,.05),.014,B,14); t.box(.075,.095,.085,S,(0,.300,.265),bevel=.014,seg=3); t.box(.050,.05,.05,'steelDark',(0,.365,.265),bevel=.008)
    t.tube([(.052,.485,.150),(.085,.480,.245),(.098,.36,.300),(.100,.215,.200),(.100,.195,.0)],.0165,S,16,smooth_path=3); t.rod((.100,.195,.0),(.100,.215,-.30),.032,S,24,bevel=.010); t.tube([(.100,.215,-.30),(.105,.235,-.62)],.013,S,12)
    # gearbox of Sturmey-Archer, its lever, chain case, kick-starter, belt to the back wheel
    t.box(.125,.125,.150,S,(0,.290,-.155),bevel=.028,seg=3); t.tube([(.055,.36,-.12),(.075,.60,-.02),(.090,.76,.05)],.0055,S,10,smooth_path=1); t.dome((.090,.765,.05),(0,1,0),.013,R,1,12)
    with t.at((-.068,0,0)): t.tube([(0,.315,.150),(0,.380,.06),(0,.350,-.16),(0,.245,-.19),(0,.225,-.05),(0,.235,.12)],.001,P,flat=(.036,.07),up=(1,0,0),closed=False,smooth_path=2,tint=BK) if 0 else None; t.plate([(z,y) for y,z in ()],.1,P) if 0 else None
    with t.at((-.060,0,0),rot=(0,-pi/2,0)):
        o=[(.085+.105*cos(a),.315+.105*sin(a)) for a in [pi*.5-i/12*pi*1.0 for i in range(0)]]
        pr=[(.085+.095*cos(a),.315+.095*sin(a)) for a in [(-.5+i/14)*pi for i in range(15)]]+[(-.155+.080*cos(a),.290+.080*sin(a)) for a in [(.5+i/12)*pi for i in range(13)]]
        t.plate(pr,.034,P,bevel=.008,seg=3,tint=BK)
    for y0,y1 in ((.345+.172,.29+.052),(.345-.172,.29-.052)): t.tube([(-.095 if 0 else -.066,y0,-.68),(-.105 if 0 else -.066,y1,-.155)],.001,L,flat=(.020,.012),up=(0,1,0),tint=(.35,.32,.3))
    t.tube([(.066,.29,-.155),(.105,.29,-.155),(.115,.25,-.26),(.150,.25,-.27)],.009,S,10,smooth_path=2)
    # saddle on coil springs, stand, lamp with its generator, horn, plate
    rows=[]
    for i in range(17):
        u=i/16; w=.030+.092*max(0,(u-.18)/.82)**.7; z=-.075-u*.285; r=[]
        for j in range(17):
            v=j/8-1; r.append((v*w*(1-(.25 if u>.94 else 0)),.842+.020*u-.018*sin(u*pi)-.020*abs(v)**3+.012*abs(v)*u,z+(.0)))
        rows.append(r)
    t.grid(rows,L,closed=False,caps=False,smooth=80); t.grid([[(x,y-.007-.012*abs(k/8-1)**2,z) for k,(x,y,z) in enumerate(reversed(r))] for r in rows],L,closed=False,caps=False,smooth=80)
    for s in (-1,1): t.tube([(s*.070+.018*cos(i*.7),.775+i*.0011,-.315+.018*sin(i*.7)) for i in range(56)],.0032,S,7)
    t.tube([(0,.775,-.10),(0,.785,-.20),(-.07,.775,-.315)],.006,S,8,smooth_path=1); t.tube([(0,.775,-.10),(0,.785,-.20),(.07,.775,-.315)],.006,S,8,smooth_path=1)
    for s in (-1,1): t.tube([(s*.075,.345,-.70),(s*.085,.10,-.80),(s*.095,.012,-.84)],.008,I,10,smooth_path=1)
    t.rod((-.095,.012,-.84),(.095,.012,-.84),.008,I,10)
    lamp(t,(0,.86,.615),.078,BK,False); t.rod((0,.86,.55),(0,.86,.46),.008,I,10)
    with t.at((.10,.70,.36),axis=(0,1,0)): t.lathe([(0,-.07),(.034,-.07),(.036,-.064),(.036,.03),(.030,.040),(.030,.060),(.012,.070),(0,.070)],B,24)
    t.tube([(.10,.77,.36),(.10,.83,.44),(.04,.82,.54)],.005,R,8,smooth_path=2)
    t.box(.24,.010,.30,P,(0,.745,-.80),bevel=.002,tint=BK)
    t.done(ao=.10,rays=26,wear=.6,lods=(.28,.06))
make={'lorry':lorry,'lorrytilt':tilt,'lorrycab':cab,'tender':tender,'tenderhood':tenderhood,'bike':bike}
for k,f in make.items():
    if not only or k in only: f()
for o in list(bpy.data.objects):
    if '_' not in o.name: bpy.data.objects.remove(o)
save(out); print('SIZE',os.path.getsize(out)/1e6)
