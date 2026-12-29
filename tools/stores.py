# What stands and lies about in the hall and the yard: iron columns, racks, a loom, bales, sandbags, straw, broken boards.
#   blender -b --factory-startup -P tools/stores.py -- public/models/stores.glb
import sys, os, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import noise
out=sys.argv[sys.argv.index('--')+1]
only=sys.argv[sys.argv.index('--')+2:]
fresh(); pi=math.pi; tau=math.tau
def hx(h):
    f=lambda v:(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)
    return tuple(f((h>>s)&255) for s in (16,8,0))
W='timber'; I='iron'; P='paint'; S='steel'; B='brass'; OLD=hx(0xb09a78); DARK=hx(0x7a6244)
def dirty(c,r,a=.25): q=1-a+2*a*r.random(); return tuple(k*q for k in c)
def plank(t,w,h,l,pos,rot=None,tint=OLD,seed=0,split=0,mat=W,nails=()):
    # a sawn board along z: slightly bent and twisted, its ends splintered when it is broken
    r=random.Random(seed); n=9; m=7; rows=[]; bend=(r.random()-.5)*.012*l; tw=(r.random()-.5)*.05*l
    for i in range(n):
        u=i/(n-1); z=(u-.5)*l; a=tw*(u-.5); y0=bend*(1-(2*u-1)**2); r1=[]
        for j in range(m): r1.append(((j/(m-1)-.5)*w,h/2))
        for j in range(m-1,-1,-1): r1.append(((j/(m-1)-.5)*w,-h/2))
        row=[]
        for k,(x,y) in enumerate(r1):
            zz=z
            if split and ((i==n-1) or (split>1 and i==0)): zz+=(1 if i else -1)*(random.Random(seed*31+min(k,2*m-1-k)).random()-.6)*.16
            c,s=math.cos(a),math.sin(a); row.append((x*c-y*s+.0015*math.sin(z*40+k),x*s+y*c+y0+.001*math.sin(z*31+k*2),zz))
        rows.append(row)
    with t.at(pos,rot):
        t.grid(rows,mat,tint=dirty(tint,r),uv='z',smooth=35)
        for x,z in nails: t.dome((x,h/2,z),(0,1,0),.0045,I,.4,8); 

def column():
    t=Thing('column'); C='column'
    t.box(.44,.045,.44,C,(0,.0225,0),bevel=.008,seg=3)
    for x in (-.18,.18):
        for z in (-.18,.18): t.bolt((x,.045,z),(0,1,0),.017,I)
    with t.at(axis=(0,1,0)):
        t.lathe([(.205,.045),(.205,.075),(.198,.085),(.172,.095),(.166,.108),(.176,.120),(.190,.135),(.190,.150),(.176,.165),(.160,.172),(.156,.186),(.142,.215),(.134,.255),(.128,.300)],C,48)
        t.lathe([(.128-.016*(i/24)+.0012*math.sin(i*2.1),.30+i*(2.92/24)) for i in range(25)],C,48)
        t.lathe([(.112,3.20),(.124,3.205),(.130,3.215),(.124,3.228),(.113,3.235)],C,48)
        t.lathe([(.100,3.93),(.106,3.95),(.100,3.97),(.098,4.40),(.112,4.415),(.118,4.43),(.112,4.448),(.100,4.46),(.104,4.50),(.122,4.56),(.158,4.605),(.196,4.625),(.200,4.635),(.200,4.66),(0,4.66)],C,44)
    # the box that carried the bearings of the shafts: cover plates, bolts, the name of the foundry
    t.box(.32,.045,.36,C,(0,3.265,0),bevel=.010,seg=3); t.box(.25,.64,.29,C,(0,3.60,0),bevel=.012,seg=3); t.box(.32,.045,.36,C,(0,3.935,0),bevel=.010,seg=3)
    for s in (-1,1):
        t.box(.045,.56,.11,C,(s*.142,3.60,0),bevel=.008); t.box(.030,.48,.045,C,(s*.172,3.60,0),bevel=.006)
        for y in (3.36,3.84):
            for z in (-.030,.030): t.bolt((s*.165,y,z),(s,0,0),.012,I)
        with t.at((0,3.60,s*.145),rot=(0,0 if s>0 else pi,0)):
            t.box(.215,.40,.006,C,(0,0,.002),bevel=.002)
            for k,(txt,size) in enumerate((('PROVIDENCE',.030),('MARCHIENNE',.030),('BELGIQUE',.034))):
                cu=bpy.data.curves.new('f','FONT'); cu.body=txt; cu.size=size*1.05; cu.extrude=.0032; cu.bevel_depth=.0006; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=3; cu.space_character=1.02
                ob=bpy.data.objects.new('f',cu); bpy.context.scene.collection.objects.link(ob); me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); V=[tuple(v.co) for v in me.vertices]; F=[tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(ob)
                with t.at((0,.115-.115*k,.0075)): t.mesh(V,F,C,smooth=30)
            for x in (-.092,.092):
                for y in (-.18,.18): t.dome((x,y,.005),(0,0,1),.009,C,.6,10)
    t.done(ao=.12,rays=26,wear=.5,lods=(.16,.03))

def rack(broken=False):
    t=Thing('rackb' if broken else 'rack'); r=random.Random(4+broken); n=18; w=n*.115+.10; k=0
    for s in (-1,1):
        with t.at((s*w/2,0,-.12),rot=(pi/2,0,0) if 0 else None): plank(t,.075,.070,1.16,(0,.58,0),(-pi/2,0,0),OLD,11+s)
        plank(t,.070,.085,.54,(s*w/2,.043,.02),None,OLD,13+s); plank(t,.055,.045,.90,(s*(w/2-.005),.50,.075),(-1.13,0,0),OLD,15+s)
        t.bolt((s*(w/2+.037),1.02,-.12),(s,0,0),.012,I); t.bolt((s*(w/2+.037),.09,-.12),(s,0,0),.012,I)
    if not broken:
        # top rail with a notch for each barrel, lined with leather
        o=[(-w/2,0)]; 
        for i in range(n):
            x=(i-(n-1)/2)*.115; o+= [(x-.020,0),(x-.016,-.034),(x,-.044),(x+.016,-.034),(x+.020,0)]
        o+=[(w/2,0)]
        with t.at((0,1.035,-.075),rot=(pi/2,0,0)): t.plate([(x,-y+.0) for x,y in reversed(o)]+[(-w/2,-.05),(w/2,-.05)] if 0 else [(-w/2,-.055),(w/2,-.055)]+[(x,-y) if y==0 else (x,y+.0) for x,y in reversed(o)],.032,W,bevel=.002,tint=OLD)
    else:
        plank(t,.10,.03,1.25,(-.43,.98,-.10),(0,pi/2,.0),OLD,40,split=1); plank(t,.10,.03,.95,(.66,.60,.02),(.10,pi/2+.15,0),OLD,41,split=2)
    for z in (-.06,.05,.15): plank(t,.105,.024,w-.02,(0,.105+.004*k,z),(0,pi/2,0),OLD,20+k); k+=1
    plank(t,.12,.022,w,(0,.40,-.155),(pi/2,0,pi/2) if 0 else (0,pi/2,0),OLD,27) if 0 else None
    t.box(w,.10,.022,W,(0,.42,-.165),bevel=.004,tint=OLD)
    t.done(ao=.2,rays=24,wear=.5,lods=(.35,.08))

def desk():
    t=Thing('desk'); T=hx(0x8a6238)
    for i in range(4): plank(t,.198,.030,1.56,(0,.765,-.30+i*.20),(0,pi/2,0),T,50+i)
    for x in (-.70,.70):
        for z in (-.34,.34): t.mesh([(x+a*k,y,z+b*k) for y,k in ((0,.022),(.62,.034),(.75,.034)) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))],[(0,1,2,3),(11,10,9,8)]+[(i*4+j,i*4+j+4,i*4+(j+1)%4+4,i*4+(j+1)%4) for i in range(2) for j in range(4)],W,bevel=.004,tint=T,weld=True)
    for z in (-.33,.33): t.box(1.36,.115,.022,W,(0,.69,z),bevel=.003,tint=T)
    for x in (-.69,.69): t.box(.022,.115,.66,W,(x,.69,0),bevel=.003,tint=T)
    for x in (-.35,.33): t.box(.48,.085,.02,W,(x,.69,.35),bevel=.004,tint=dirty(T,t.rnd)); t.lathe([(0,0)],W) if 0 else None; t.dome((x,.69,.362),(0,0,1),.016,B,.9,14)
    # ledgers, loose sheets, ink and pen, seals of lead, tin mug, candle end
    def book(at,ry,c,w=.22,h=.035,d=.32):
        with t.at(at,rot=(0,ry,0)): t.box(w,h*.72,d*.97,'plain',(.003,h/2,0),bevel=.002,tint=hx(0xb8ab88)); t.box(w,.004,d,'leather',(0,.002,0),bevel=.001,tint=c); t.box(w,.004,d,'leather',(0,h-.002,0),bevel=.001,tint=c); t.box(.007,h,d,'leather',(-w/2,h/2,0),bevel=.003,tint=c)
    book((-.52,.782,-.18),.12,(1,.9,.8)); book((-.50,.817,-.17),-.10,(.6,.7,.9),.20,.028,.30); book((-.53,.845,-.19),.3,(.9,.6,.5),.17,.022,.25)
    with t.at((.06,.782,.05),rot=(0,.10,0)):
        for s in (-1,1):
            rows=[[(s*(.004+.150*u),.020+.016*math.sin(u*pi*.9)-.010*u,(v/8-.5)*.40) for v in range(9)] for u in [i/10 for i in range(11)]]
            t.grid(rows if s<0 else rows[::-1],'plain',closed=False,caps=False,tint=hx(0xc2b48f))
        t.box(.32,.016,.42,'leather',(0,.008,0),bevel=.004,tint=(.7,.6,.5))
    for i in range(7):
        a=t.rnd.random()*6; x=.38+t.rnd.random()*.25; z=-.25+t.rnd.random()*.42
        with t.at((x,.783+i*.0012,z),rot=(0,a,0)): t.grid([[(u*.10,.004*math.sin(u*3+i)+.003*v*v,v*.14) for v in (-1,-.5,0,.5,1)] for u in (1,.5,0,-.5,-1)],'plain',closed=False,caps=False,tint=dirty(hx(0xbfb291),t.rnd))
    with t.at((.30,.781,-.27),axis=(0,1,0)): t.lathe([(0,0),(.030,0),(.032,.006),(.032,.030),(.022,.038),(.014,.040),(.014,.050),(.010,.050),(.010,.012),(0,.012)],'plain',24,tint=(.03,.04,.07))
    t.rod((.20,.790,-.24),(.36,.800,-.19),.0032,W,8,tint=(.2,.1,.05))
    with t.at((.66,.781,-.12),axis=(0,1,0)): t.lathe([(0,.001),(.036,.001),(.038,.004),(.038,.080),(.0395,.082),(.036,.082),(.036,.006),(0,.006)],P,28,tint=hx(0x8f9ba0)); 
    t.tube([(.698,.845,-.12),(.722,.840,-.12),(.722,.805,-.12),(.698,.800,-.12)],.0035,P,8,smooth_path=2,tint=hx(0x8f9ba0))
    for i in range(11): t.rod((.50+t.rnd.random()*.12,.784,.12+t.rnd.random()*.10),(.50+t.rnd.random()*.0+.02*i,.788,.14+.008*i),.0045,'lead',12) if 0 else None
    with t.at((-.22,.781,.24),axis=(0,1,0)): t.lathe([(0,0),(.045,0),(.052,.006),(.050,.010),(.018,.010),(.016,.028),(.011,.030)],B,24); t.lathe([(0,.030),(.0105,.030),(.0115,.060),(.009,.066),(0,.064)],'plain',14,tint=hx(0xe0d6b4))
    t.done(ao=.2,rays=24,wear=.5,lods=(.3,.06))
def chair():
    t=Thing('chair'); T=hx(0x7a5230)
    with t.at((0,.455,0)): t.plate([(-.19,-.18),(.19,-.18),(.22,.10),(.19,.20),(-.19,.20),(-.22,.10)],.001,W) if 0 else None; t.box(.42,.028,.40,W,(0,0,0),bevel=.010,seg=3,tint=T)
    for s in (-1,1):
        t.rod((s*.18,0,.17),(s*.165,.45,.15),.014,W,14,r2=.018,tint=T); t.tube([(s*.185,0,-.20),(s*.170,.45,-.17),(s*.175,.75,-.20),(s*.185,.96,-.26)],.0165,W,14,smooth_path=2,tint=T); t.rod((s*.178,.20,.162),(s*.180,.20,-.188),.010,W,10,tint=T)
    t.rod((-.178,.24,.16),(.178,.24,.16),.010,W,10,tint=T)
    for y,z in ((.62,-.19),(.74,-.205),(.88,-.235)): t.tube([(-.172,y,z),(-.09,y+.004,z-.020),(0,y+.006,z-.028),(.09,y+.004,z-.020),(.172,y,z)],.001,W,flat=(.012,.055),up=(0,1,0),smooth_path=2,tint=T)
    t.done(ao=.15,rays=24,wear=.5,lods=(.3,.08))
def bench():
    t=Thing('bench'); r=t.rnd
    for i in range(3): plank(t,.215,.055,2.4,(0,.84,-.23+i*.225),(0,pi/2,0),DARK,60+i)
    for x in (-1.0,1.0):
        for z in (-.26,.26): t.box(.09,.80,.09,W,(x,.40,z),bevel=.006,tint=DARK)
        t.box(.07,.09,.60,W,(x,.18,0),bevel=.006,tint=DARK)
    plank(t,.24,.03,2.05,(0,.24,-.12),(0,pi/2,0),DARK,64); plank(t,.24,.03,2.05,(0,.24,.14),(0,pi/2,0),DARK,65)
    # leg vice, hammer, files, a pan of bolts, a rag
    with t.at((-.75,.87,.30)):
        t.box(.12,.05,.10,I,(0,.02,-.02),bevel=.006); t.box(.10,.12,.055,I,(0,.09,.0),bevel=.008); t.box(.10,.12,.050,I,(0,.09,.075),bevel=.008); t.rod((0,.05,-.10),(0,.05,.20),.016,S,18); t.rod((-.10,.05,.185),(.10,.05,.185),.007,S,10,bevel=.002); t.rod((0,.05,.17),(0,.05,.205),.022,I,16,bevel=.003)
        t.tube([(0,.0,.075),(0,-.35,.075),(0,-.80,.06)],.018,I,10)
    with t.at((.1,.875,.05),rot=(0,.6,0)): t.rod((0,.012,-.16),(0,.012,.14),.013,W,12,r2=.011,tint=OLD); t.box(.095,.030,.028,S,(0,.014,.15),bevel=.005)
    for i in range(4): t.box(.018,.006,.26,S,(.45+i*.035,.873,.0+i*.02),rot=(0,.2+i*.1,0),bevel=.001); t.rod((.45+i*.035+.03,.875,.15+i*.02),(.45+i*.035+.05,.875,.25+i*.02),.011,W,12,bevel=.003,tint=OLD)
    with t.at((.85,.867,-.10),axis=(0,1,0)): t.lathe([(0,.002),(.095,.002),(.120,.035),(.124,.036),(.098,.0),(0,0)],I,32)
    for i in range(30): a=r.random()*tau; q=r.random()**.5*.075; t.bolt((.85+q*math.cos(a),.875+r.random()*.012,-.10+q*math.sin(a)),(r.random()-.5,r.random(),r.random()-.5),.007,I,h=.02)
    t.done(ao=.2,rays=22,wear=.6,lods=(.3,.07))

def loom():
    # power loom of the 1880s: two cast frames, warp beam with its yarn, healds, sley and picking sticks, driving wheels
    t=Thing('loom'); F='iron'; Y=hx(0x9a9078)
    for s in (-1,1):
        x=s*1.05
        def bar(p,w=.045,d=.050): t.tube([(x,y,z) for z,y in p],.001,F,flat=(d,w),up=(0,1,0),smooth_path=2,smooth=60)
        bar([(-.80,0),(-.78,.45),(-.70,.72),(-.50,.86),(-.20,.90),(.25,.84),(.55,.80),(.66,.60),(.70,0)]); bar([(-.76,.25),(0,.20),(.68,.25)]); bar([(-.20,.90),(-.24,1.30),(-.18,1.62),(.05,1.70),(.20,1.60),(.16,1.20),(.18,.85)]); bar([(-.45,.86),(-.10,.30),(.35,.82)],.035)
        for z in (-.80,.70): t.box(.11,.03,.16,F,(x,.015,z),bevel=.006); t.bolt((x+s*.03,.03,z+.045),(0,1,0),.012,I)
        t.rod((x-.05*s,.42,-.62) if 0 else (x-s*.06,.62,.12),(x+s*.09,.62,.12),.045,F,24,bevel=.006); t.rod((x-s*.05,.33,-.10),(x+s*.08,.33,-.10),.045,F,24,bevel=.006)
        # picking stick, leather straps, box of the shuttle
        t.rod((s*.92,.18,.34),(s*.84,1.08,.30),.017,W,12,tint=OLD); t.tube([(s*.84,1.05,.30),(s*.70,1.03,.29),(s*.62,.99,.25)],.001,'leather',flat=(.03,.004)); t.box(.46,.09,.13,W,(s*.98,.97,.22),bevel=.008,tint=DARK)
    # crank and tappet shafts with gears; driving pulleys outside
    t.rod((-1.25,.62,.12),(1.48,.62,.12),.022,S,18); t.rod((-1.18,.33,-.10),(1.20,.33,-.10),.022,S,18)
    def gear(x,y,z,r,n,w=.045):
        with t.at((x,y,z),axis=(1,0,0)):
            o=[]; 
            for i in range(n):
                for k,q in ((0,r-.012),(.25,r-.012),(.38,r+.008),(.62,r+.008),(.75,r-.012)): a=(i+k)/n*tau; o.append((q*math.cos(a),q*math.sin(a)))
            inn=[(( r-.05)*math.cos(i/len(o)*tau),(r-.05)*math.sin(i/len(o)*tau)) for i in range(len(o))]; m=len(o)
            t.mesh([(a,b,-w/2) for a,b in o]+[(a,b,w/2) for a,b in o]+[(a,b,-w/2) for a,b in inn]+[(a,b,w/2) for a,b in inn],[(i,(i+1)%m,(i+1)%m+m,i+m) for i in range(m)]+[((i+1)%m,i,i+2*m,(i+1)%m+2*m) for i in range(m)]+[(i+m,(i+1)%m+m,(i+1)%m+3*m,i+3*m) for i in range(m)]+[((i+1)%m+2*m,i+2*m,i+3*m,(i+1)%m+3*m) for i in range(m)],F,smooth=30)
            for i in range(5): t.rod((0,0,0),((r-.045)*math.cos(i*tau/5),(r-.045)*math.sin(i*tau/5),0),.015,F,8)
            t.lathe([(0,-w*.8),(.045,-w*.8),(.045,w*.8),(0,w*.8)],F,20)
    gear(1.16,.62,.12,.115,22); gear(1.16,.33,-.10,.235,44)
    for x in (1.30,1.41):
        with t.at((x,.62,.12),axis=(1,0,0)):
            t.lathe([(.205,-.045),(.222,-.045),(.226,0),(.222,.045),(.205,.045),(.202,0),(.205,-.045)],F,48); [t.box(.36,.022,.018,F,(0,0,0),rot=(0,0,i*pi/3),bevel=.003) for i in range(3)]; t.lathe([(0,-.05),(.04,-.05),(.04,.05),(0,.05)],F,18)
    # warp beam with flanges, yarn; threads over the back rest through the healds to the cloth
    t.rod((-.98,.42,-.62),(.98,.42,-.62),.165,'canvas',40,tint=Y); 
    for s in (-1,1):
        with t.at((s*.94,.42,-.62),axis=(1,0,0)): t.lathe([(0,-.012),(.255,-.012),(.262,0),(.255,.012),(0,.012)],F,48)
    t.rod((-1.03,.92,-.70),(1.03,.92,-.70),.040,W,20,tint=OLD); t.rod((-1.03,.86,.60),(1.03,.86,.60),.055,W,24,tint=OLD); t.rod((-.96,.50,.52),(.96,.50,.52),.085,'canvas',30,tint=hx(0x6a2b22))
    n=96
    for i in range(n):
        x=-.86+i*1.72/(n-1); j=i%2
        if (i*7)%23==0: continue
        t.tube([(x,.58,-.66),(x,.955,-.72),(x,.90+(.035 if j else -.035),.0),(x,.90,.28)],.0013,'canvas',3,tint=Y)
    t.grid([[(x,y,z) for x in [-.86+k*1.72/12 for k in range(13)]] for y,z in ((.90,.28),(.905,.45),(.918,.60),(.86,.660),(.70,.63),(.585,.54))][::-1],'canvas',closed=False,caps=False,tint=hx(0x6a2b22)); t.grid([[(x,y-.002,z) for x in [-.86+k*1.72/12 for k in range(13)]] for y,z in ((.90,.28),(.905,.45),(.918,.60),(.86,.660),(.70,.63),(.585,.54))],'canvas',closed=False,caps=False,tint=hx(0x6a2b22))
    for k,z in ((0,-.10),(1,-.04),(2,.02)):
        dy=.03*(k%2); 
        for y in (.72,1.12): t.box(1.86,.035,.014,W,(0,y+dy,z),bevel=.003,tint=OLD)
        for i in range(62): t.rod((-.84+i*1.68/61,.735+dy,z),(-.84+i*1.68/61,1.105+dy,z),.0011,S,3)
        for x in (-.6,.6): t.rod((x,1.14+dy,z),(x,1.62,z*.3),.0045,'rope',6)
    t.box(2.06,.10,.09,W,(0,.845,.22),bevel=.010,tint=DARK); t.box(1.80,.05,.06,W,(0,1.03,.235),bevel=.012,tint=DARK)
    for i in range(110): t.box(.0012,.12,.010,S,(-.85+i*1.70/109,.95,.235),bevel=0)
    for z in (-.12,.14): t.rod((-1.05,1.64,z),(1.05,1.64,z),.022,F,14)
    t.box(2.1,.07,.05,F,(0,.75,-.42),bevel=.006); t.box(2.1,.07,.05,F,(0,.22,.56),bevel=.006)
    t.done(ao=.3,rays=22,wear=.4,lods=(.3,.05))

def soft(t,w,h,d,mat,tint,seed,n=26,square=5,lump=.03,crease=.02,flat=True):
    # something stuffed: a box with round corners, lumps, and creases that run from the seams
    V=[]; F=[]; off=Vector((seed*3.1,seed*1.7,seed))
    m=n*2; rows=[]
    for i in range(n+1):
        a=(i/n-.5)*pi; row=[]
        for j in range(m):
            b=j/m*tau; e=2/square
            f=lambda c:math.copysign(abs(c)**e,c)
            p=Vector((f(math.cos(a))*f(math.cos(b))*w/2,f(math.cos(a))*f(math.sin(b))*d/2,f(math.sin(a))*h/2)); q=Vector((p.x,p.z,p.y)); nn=q.normalized()
            k=lump*(noise.noise(q*3.1/max(w,.4)+off)+.5*noise.noise(q*7/max(w,.4)+off))+crease*(abs(noise.noise(Vector((q.x*9,q.y*4,q.z*9))+off))-.25)
            q+=nn*k
            if flat: q.y=max(q.y,-h/2+.012+.006*noise.noise(q*20))
            row.append((q.x,q.y+h/2,q.z))
        rows.append(row)
    t.grid([list(reversed(r)) for r in rows],mat,tint=tint,smooth=80,weld=True)
def bale(i):
    t=Thing(f'bale{i}'); w,h,d=((1.02,.56,.70),(.98,.60,.66),(1.08,.50,.74))[i]
    soft(t,w,h,d,'sack',hx(0xe6dcc4),i+2,n=34,square=6,lump=.035,crease=.028)
    for x in (-.30,.02,.31):
        x*=w; o=[]; 
        for k in range(28):
            a=k/28*tau; c,s=math.cos(a),math.sin(a); e=(abs(c)**6+abs(s)**6)**(-1/6); o.append((x+.012*math.sin(a*2+i),max(.004,h/2+s*e*(h/2+.004)),c*e*(d/2+.004)))
        t.tube(o,.0075,'rope',8,closed=True)
    t.done(ao=.12,rays=20,wear=0,lods=(.3,.06))
def sack(i):
    t=Thing(f'sack{i}'); w,h,d=((.56,.175,.34),(.54,.19,.32),(.60,.165,.35),(.50,.20,.33))[i]
    soft(t,w,h,d,'sack',(1,1,1),i+20,n=26,square=3.2+.4*i,lump=.030,crease=.030)
    # tied neck
    t.lathe([(0,0)],'sack') if 0 else None
    with t.at((w/2-.01,h*.52,0),axis=(1,.15,.1)): t.lathe([(.050,-.02),(.026,.012),(.022,.022),(.030,.036),(.046,.062),(.050,.072),(.030,.060),(0,.050)],'sack',18); t.ring(.024,.004,'rope',18,6,pos=(0,0,.018))
    t.done(ao=.08,rays=20,wear=0,lods=(.25,.06))
def coil():
    t=Thing('coil'); r=random.Random(3); pts=[]; R=.32; N=6*34
    for i in range(N): a=i/34*tau; pts.append(((R+.05*math.sin(a*.37+1)+.012*math.sin(a*2.3))*math.cos(a),.022+(i/34)*.030+.007*math.sin(a*1.7),(R+.04*math.cos(a*.29)+.012*math.cos(a*3.1))*math.sin(a)))
    e=pts[-1]; pts+= [(e[0]+.12,e[1]-.02,e[2]+.14),(e[0]+.30,.05,e[2]+.26),(e[0]+.55,.022,e[2]+.25),(e[0]+.80,.022,e[2]+.10)]
    # three strands laid round each other
    for k in range(3):
        q=[]; P=[Vector(p) for p in pts]
        for i,p in enumerate(P):
            for u in ((0,.5) if i<len(P)-1 else (0,)):
                c=p.lerp(P[min(i+1,len(P)-1)],u); d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); a=Vector((0,1,0)); b=d.cross(a).normalized(); ph=(i+u)*1.15+k*tau/3; q.append(tuple(c+(a*math.sin(ph)+b*math.cos(ph))*.0095))
        t.tube(q,.0118,'rope',7)
    t.done(ao=.06,rays=18,wear=0,lods=(.25,.06))
def handcart():
    t=Thing('handcart'); 
    for s in (-1,1):
        with t.at((s*.64,.52,0),rot=(0,0 if s>0 else pi,0)): wheel(t,R=.52,P=W,tint=OLD,n=10,wide=.050,seg=60)
        t.tube([(s*.40,.60,-1.05),(s*.40,.64,0),(s*.37,.74,1.2),(s*.33,.80,2.05)],lambda k:.036-.010*k,W,14,smooth_path=2,tint=OLD,uv='z')
        for z in (-.8,-.1,.6): t.rod((s*.40,.62,z),(s*.44,.96,z),.018,W,10,tint=OLD)
        plank(t,.12,.022,2.0,(s*.425,.80,-.08),(0,0,pi/2-.12*s),OLD,70+s); plank(t,.12,.022,2.0,(s*.440,.93,-.08),(0,0,pi/2-.12*s),OLD,73+s)
        t.rod((s*.34,.62,.9),(s*.34,.02,1.02),.020,W,10,tint=OLD)
    t.rod((-.62,.52,0),(.62,.52,0),.026,I,16); t.rod((-.34,.80,2.0),(.34,.80,2.0),.021,W,14,bevel=.004,tint=OLD)
    for i in range(6): plank(t,.135,.026,2.05,(-.35+i*.14,.665,-.08),None,OLD,80+i,split=1 if i==4 else 0)
    t.done(ao=.2,rays=22,wear=.5,lods=(.25,.05))
def barrow():
    t=Thing('barrow')
    with t.at((0,.20,.86)): wheel(t,R=.20,P=W,tint=OLD,n=6,wide=.040,seg=36)
    for s in (-1,1): t.tube([(s*.11,.21,.90),(s*.20,.33,.30),(s*.28,.45,-.35),(s*.30,.50,-.92)],.021,W,12,smooth_path=2,tint=OLD); t.rod((s*.26,.42,-.20),(s*.28,.0,-.28),.019,W,10,tint=OLD)
    for i in range(4): plank(t,.13,.02,.72,(-.20+i*.133,.42-.0,.02),(.17,0,0),OLD,90+i)
    for s in (-1,1): plank(t,.24,.02,.80,(s*.31,.54,.02),(.17,0,s*1.15),OLD,95+s)
    plank(t,.26,.02,.52,(0,.50,.43),(0,pi/2,1.15),OLD,99)
    t.done(ao=.15,rays=22,wear=.5,lods=(.3,.07))
def brazier():
    t=Thing('brazier'); r=t.rnd
    for i in range(3): a=i*tau/3; t.tube([(.34*math.cos(a),0,.34*math.sin(a)),(.30*math.cos(a),.25,.30*math.sin(a)),(.265*math.cos(a),.55,.265*math.sin(a)),(.31*math.cos(a),.80,.31*math.sin(a))],.011,I,10,smooth_path=2)
    # an oil drum of thin iron, punched with holes
    H=[]; seg=54; ny=22; V=[]; F=[]
    for k in range(ny+1):
        for j in range(seg): a=j/seg*tau; q=.255+.018*k/ny+.004*math.sin(a*3+k*.3)+(.006 if k in (7,14) else 0); V.append((q*math.cos(a),.34+k*.022,q*math.sin(a)))
    for k in range(ny):
        for j in range(seg):
            if k%4 in (1,2) and (j+(k//4)*3)%6 in (0,1) and 1<k<ny-3: continue
            F.append((k*seg+j,(k+1)*seg+j,(k+1)*seg+(j+1)%seg,k*seg+(j+1)%seg))
    t.mesh(V,F,I,smooth=60); t.mesh([(x*.985,y,z*.985) for x,y,z in V],[tuple(reversed(f)) for f in F],I,smooth=60); t.ring(.274,.006,I,54,8,pos=(0,.825,0),axis=(0,1,0)); t.rod((0,.35,0),(0,.352,0),.25,I,40)
    for i in range(150):
        a=r.random()*tau; q=r.random()**.5*.235; y=.40+r.random()*.37; s=.022+r.random()*.028; hot=y>.66 or q>.19
        V=[Vector((r.random()-.5,r.random()-.5,r.random()-.5)).normalized()*s*(.75+.5*r.random()) for _ in range(12)]; bm=bmesh.new(); [bm.verts.new(v+Vector((q*math.cos(a),y,q*math.sin(a)))) for v in V]; h=bmesh.ops.convex_hull(bm,input=bm.verts); [bm.verts.remove(v) for v in [v for v in bm.verts if not v.link_faces]]; bm.verts.index_update(); W2=[tuple(v.co) for v in bm.verts]; F2=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
        t.mesh(W2,F2,'ember' if hot and r.random()<.55 else 'coal',smooth=20)
    t.done(ao=.12,rays=20,wear=.4,lods=(.35,.10))
def straw(i):
    t=Thing(f'litter{i}'); r=random.Random(i+7); Rr=(.50,.36,.62)[i]; n=(340,200,300)[i]; hh=(.05,.03,.018)[i]
    for k in range(n):
        q=r.random()**(.55 if i<2 else .5)*Rr; a=r.random()*tau; l=.07+r.random()*.20; b=r.random()*tau; y=.003+r.random()*hh*(1-q/Rr); el=(r.random()-.5)*.25; bend=(r.random()-.5)*.04
        c=Vector((q*math.cos(a),y,q*math.sin(a))); d=Vector((math.cos(b),el,math.sin(b)))
        p=[c-d*l/2,c+Vector((-d.z*bend,.004,d.x*bend)),c+d*l/2]; p=[Vector((v.x,max(.0022,v.y),v.z)) for v in p]
        t.tube([tuple(v) for v in p],.0011+r.random()*.0009,W,3,tint=dirty(hx(0xd9bd7c),r,.35))
    t.done(ao=.04,rays=14,wear=0,lods=(.5,.25))
def rounds():
    # cartridges fallen out of a box, some still in their chargers, and a torn carton
    t=Thing('rounds'); r=random.Random(2)
    def shot(at,rot):
        with t.at(at,rot): t.lathe([(0,0),(.0052,0),(.0060,.0008),(.0060,.0022),(.0050,.0030),(.0050,.0038),(.0059,.0048),(.0055,.044),(.0043,.048),(.0043,.0535),(.0039,.0535)],B,12); t.lathe([(.0039,.053),(.0038,.066),(.0030,.076),(.0014,.0815),(0,.082)],S,10)
    for k in range(52): q=r.random()**.7*.42; a=r.random()*tau; shot((q*math.cos(a),.0062+(r.random()*.006 if q<.12 else 0),q*math.sin(a)),((r.random()-.5)*.06,r.random()*tau,0))
    for k in range(6):
        with t.at((.05+r.random()*.3,.0065,-.2+r.random()*.35),rot=(0,r.random()*tau,0)):
            for i in range(5): shot((i*.0125-.025,0,0),None)
            t.box(.062,.011,.0025,S,(0,0,.0015),bevel=.0005)
    with t.at((-.16,.028,.10),rot=(.1,.5,.2)):
        for q,p,ro in (((.13,.001,.09),(0,-.024,0),None),((.13,.05,.001),(0,0,.045),None),((.13,.05,.001),(0,0,-.045),None),((.001,.05,.09),(-.065,0,0),None),((.13,.001,.09),(.03,.030,.07),(1.0,.2,0))): t.box(*q,'plain',p,rot=ro,bevel=0,tint=hx(0x9b7f55))
    t.done(ao=.03,rays=16,wear=.4,lods=(.35,.10))
def boards(i):
    # broken boards of chests, with their nails
    t=Thing(f'wreck{i}'); r=random.Random(i+50)
    for k in range((9,6,12)[i]):
        l=.35+r.random()*.75; plank(t,.09+r.random()*.07,.018,l,((r.random()-.5)*.9,.012+k*.011+r.random()*.02,(r.random()-.5)*.8),((r.random()-.5)*.10,r.random()*tau,(r.random()-.5)*.08),OLD,i*40+k,split=1+(r.random()<.3),nails=((0,-l*.44),(.02,-l*.42)))
    if i==2: t.tube([(-.4,.06,.2),(-.2,.13,.1),(.1,.12,-.1),(.35,.05,-.3)],.001,I,flat=(.022,.0012),smooth_path=2)
    t.done(ao=.10,rays=20,wear=.3,lods=(.45,.18))
def papers():
    # forms and pages, trodden on
    t=Thing('papers'); r=t.rnd
    for k in range(9):
        a=r.random()*tau; q=r.random()**.6*.62; w,d=((.21,.30),(.17,.22),(.30,.42))[int(r.random()*3)]; c=r.random()*3; f=.35+r.random()
        with t.at((q*math.cos(a),.003+k*.0012,q*math.sin(a)),rot=(0,r.random()*tau,0)):
            def y(u,v): return max(0,.022*f*(math.sin(u*2.2+c)*math.sin(v*1.7+c*2))+.030*f*max(0,u*v*(1 if k%2 else -1))**2+.004*math.sin(u*9+v*7+c))
            G=[[(u/4*w/2,y(u/4,v/5),v/5*d/2) for v in range(-5,6)] for u in range(4,-5,-1)]
            t.grid(G,'plain',closed=False,caps=False,tint=dirty(hx(0xcfc4a6),r,.3)); t.grid([[(x,yy-.0006,z) for x,yy,z in reversed(g)] for g in G],'plain',closed=False,caps=False,tint=hx(0x9a907a))
            if k%2:
                for i in range(9): t.box(w*(.45+.35*r.random()),.0002,.0025,'plain',(-.01,.004+.012*f*0+y(0,(i-4)/5)*1.0,(i-4)*d*.095),bevel=0,tint=(.06,.06,.08))
    t.done(ao=.04,rays=14,wear=0,lods=(.4,.12))
def brick():
    t=Thing('brick'); t.box(.23,.060,.11,'plain',(0,.030,0),bevel=.006,seg=2,sub=0,tint=hx(0xa65f43)); t.box(.19,.008,.085,'plain',(-.01,.064,.004),bevel=.003,tint=hx(0xb8ab95)); t.done(ao=.05,rays=12,wear=.3,lods=(.5,))
def chain():
    t=Thing('chain'); pts=[]; r=random.Random(9)
    for i in range(46): a=i*.62; q=.05+.16*abs(math.sin(i*.33))+i*.0035; pts.append(Vector((q*math.cos(a),.010+.028*max(0,1-i/20)*(i%3)/2,q*math.sin(a))))
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        d=(b-a); m=(a+b)/2
        with t.at(tuple(m),axis=tuple(d)):
            with t.at(rot=(0,0,(i%2)*pi/2+.2)): t.tube([(-.014,0,-.020),(-.014,0,.020),(0,0,.032),(.014,0,.020),(.014,0,-.020),(0,0,-.032)],.0048,I,8,closed=True,smooth_path=1)
    t.done(ao=.05,rays=16,wear=.6,lods=(.35,.10))
def sentry():
    t=Thing('sentry'); r=t.rnd; C=hx(0x8d8870)
    for i in range(7): plank(t,.145,.022,1.02,(-.44+i*.147,.045,0),None,OLD,120+i)
    for k in range(7):
        x=-.44+k*.147; plank(t,.143,.022,2.06,(x,1.09,-.475),(-pi/2,0,0),C,130+k)
        for s in (-1,1): plank(t,.143,.022,2.06-.04*abs(k-3),(s*.505,1.08,-.44+k*.147),(-pi/2,0,0) if 0 else (-pi/2,0,s*pi/2),C,140+k+s*10)
    for sx in (-1,1):
        for z in (-.44,.44): t.box(.07,2.08,.07,W,(sx*.46,1.08,z),bevel=.005,tint=OLD)
        for y in (.35,1.7): t.box(.05,.07,.86,W,(sx*.47,y,0),bevel=.005,tint=OLD)
    t.box(.98,.14,.024,W,(0,2.04,.48),bevel=.004,tint=C)
    for s in (-1,1): plankroof=[(-.68,0),(.68,0)]; t.grid([[(x,2.40-.33*u*1.0+.010*math.sin(x*55),s*(.02+.70*u)) for x in [(-.68+i*1.36/60) for i in range(61)]] for u in ((0,.5,1) if s<0 else (1,.5,0))],'sheet',closed=False,caps=False,smooth=60); t.grid([[(x,2.395-.33*u*1.0+.010*math.sin(x*55),s*(.02+.70*u)) for x in [(-.68+i*1.36/60) for i in range(61)]] for u in ((1,.5,0) if s<0 else (0,.5,1))],'sheet',closed=False,caps=False,smooth=60)
    t.mesh([(-.50,2.08,-.49),(-.50,2.08,.49),(-.50,2.38,0),(.50,2.08,-.49),(.50,2.08,.49),(.50,2.38,0)],[(0,1,2),(5,4,3)],W,tint=C)
    t.done(ao=.3,rays=20,wear=.5,lods=(.35,.08))
def post():
    t=Thing('post'); plank(t,.14,.135,3.15,(0,1.55,0),(-pi/2,0,0),DARK,160); I2=I
    t.tube([(.05,2.92,0),(.25,2.99,0),(.45,3.01,0),(.53,2.99,0),(.545,2.96,0)],.012,I2,12,smooth_path=2); t.tube([(.06,2.46,0),(.13,2.64,0),(.28,2.82,0),(.40,2.99,0)],.009,I2,10,smooth_path=2); t.tube([(.53,2.985,0),(.545,2.955,0),(.525,2.935,0),(.505,2.95,0)],.006,I2,8,smooth_path=2)
    for y in (2.44,2.92): t.box(.012,.16,.05,I2,(.075,y,0),bevel=.003); [t.bolt((.081,y+d,0),(1,0,0),.010,I2) for d in (-.05,.05)]
    for k in range(3): a=k*2.1; plank(t,.09,.045,.7,(.18*math.cos(a),.30,.18*math.sin(a)),(-.95,-a+pi/2,0) if 0 else (-1.1,pi/2-a,0),DARK,165+k)
    t.done(ao=.2,rays=20,wear=.5,lods=(.35,.10))
make={'column':column,'rack':rack,'rackb':lambda:rack(True),'desk':desk,'chair':chair,'bench':bench,'loom':loom,'coil':coil,'handcart':handcart,'barrow':barrow,'brazier':brazier,'rounds':rounds,'brick':brick,'papers':papers,'chain':chain,'sentry':sentry,'post':post}
for i in range(3): make[f'bale{i}']=lambda i=i:bale(i); make[f'litter{i}']=lambda i=i:straw(i); make[f'wreck{i}']=lambda i=i:boards(i)
for i in range(4): make[f'sack{i}']=lambda i=i:sack(i)
for k,f in make.items():
    if not only or k in only: f()
for o in list(bpy.data.objects):
    if '_' not in o.name: bpy.data.objects.remove(o)
save(out); print('SIZE',os.path.getsize(out)/1e6)
