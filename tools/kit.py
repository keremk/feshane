# Modelling kit for Blender: lofts, turned parts, tubes, plates with bevelled edges, rivets; then dirt in the hollows and
# bright wear on the edges as vertex colours, simpler copies for the distance, and a GLB file.
# Coordinates are those of the scene: x right, y up, z forward, metres. UV is in metres as well.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)

class Thing:
    def __init__(s, name):
        s.name=name; s.parts=[]; s.stack=[Matrix()]; s.tint=(1,1,1); s.rnd=random.Random(name)
    # --- frames
    def at(s, pos=(0,0,0), rot=None, axis=None, scale=None):
        m=Matrix.Translation(Vector(pos))
        if rot:
            for a,k in zip(rot,'XYZ'):
                if a: m=m@Matrix.Rotation(a,4,k)
        if axis is not None: m=m@Vector((0,0,1)).rotation_difference(Vector(axis).normalized()).to_matrix().to_4x4()
        if scale: m=m@Matrix.Diagonal((*scale,1) if not isinstance(scale,(int,float)) else (scale,)*3+(1,))
        t=s
        class F:
            def __enter__(f): t.stack.append(t.stack[-1]@m)
            def __exit__(f,*a): t.stack.pop()
        return F()
    def mesh(s, verts, faces, mat, smooth=40, bevel=0, seg=2, tint=None, sub=0, uv=None, weld=False):
        me=bpy.data.meshes.new(s.name)
        M=s.stack[-1]
        me.from_pydata([M@Vector(v) for v in verts],[],faces)
        if M.determinant()<0: me.flip_normals()
        me.validate()
        bm=bmesh.new(); bm.from_mesh(me)
        if weld: bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces) if bevel or weld else None
        if bevel:
            es=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(28)]
            if es: bmesh.ops.bevel(bm,geom=es,offset=bevel,segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
        if sub: bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=sub,use_grid_fill=True)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
        bm.to_mesh(me); bm.free()
        o=bpy.data.objects.new(s.name,me); bpy.context.scene.collection.objects.link(o)
        mt=bpy.data.materials.get(mat) or bpy.data.materials.new(mat); me.materials.append(mt)
        me.shade_smooth()
        if smooth<180: me.set_sharp_from_angle(angle=math.radians(smooth))
        # uv in metres, each part from another place, projected in the frame of the part
        u=me.uv_layers.new(name='UVMap'); Mi=M.inverted(); N=Mi.to_3x3(); off=(s.rnd.random()*3,s.rnd.random()*3)
        for p in me.polygons:
            n=N@p.normal; a=[abs(k) for k in n]; k=a.index(max(a))
            for li in p.loop_indices:
                v=Mi@me.vertices[me.loops[li].vertex_index].co
                q=(v.z,v.y) if k==0 else (v.x,v.z) if k==1 else (v.x,v.y)
                if uv=='long': q=(v.y,v.x if k==2 else v.z)          # grain along y
                if uv=='z': q=(v.z,v.y if k==0 else v.x)             # grain along z
                u.data[li].uv=(q[0]+off[0],q[1]+off[1])
        c=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); t=tint or s.tint
        for d in c.data: d.color=(*t,1)
        s.parts.append(o); return o
    # --- shapes
    def grid(s, rows, mat, closed=True, caps=True, **k):
        n=len(rows[0]); V=[p for r in rows for p in r]; F=[]
        for i in range(len(rows)-1):
            for j in range(n if closed else n-1):
                a=i*n+j; b=i*n+(j+1)%n; F.append((a,b,b+n,a+n))
        if caps and closed: F.append(tuple(reversed(range(n)))); F.append(tuple(range(len(V)-n,len(V))))
        return s.mesh(V,F,mat,**k)
    def lathe(s, pts, mat, seg=32, caps=False, arc=math.tau, **k):
        # profile (radius, along z)
        c=abs(arc-math.tau)<1e-6; m=seg if c else seg+1
        rows=[[(r*math.cos(j/seg*arc),r*math.sin(j/seg*arc),z) for j in range(m)] for r,z in pts]
        return s.grid(rows,mat,closed=c,caps=caps,weld=any(p[0]<1e-6 for p in pts),**k)
    def rod(s, a, b, r, mat, seg=16, r2=None, bevel=0, **k):
        a=Vector(a); b=Vector(b); d=b-a; L=d.length
        with s.at(a,axis=d):
            r2=r if r2 is None else r2; e=min(bevel,r*.6,L*.4)
            p=[(0,0),(r-e,0),(r,e),(r2,L-e),(r2-e,L),(0,L)] if e else [(0,0),(r,0),(r2,L),(0,L)]
            return s.lathe(p,mat,seg,**k)
    def box(s, w, h, d, mat, pos=(0,0,0), rot=None, bevel=.003, seg=2, **k):
        x,y,z=w/2,h/2,d/2
        with s.at(pos,rot):
            return s.mesh([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(0,4,7,3)],mat,bevel=bevel,seg=seg,**k)
    def plate(s, outline, t, mat, bevel=.002, seg=2, **k):
        # outline in x,y, extruded along z from 0 to t
        n=len(outline); V=[(x,y,0) for x,y in outline]+[(x,y,t) for x,y in outline]
        return s.mesh(V,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],mat,bevel=bevel,seg=seg,weld=True,**k)
    def tube(s, pts, r, mat, seg=10, closed=False, smooth_path=0, flat=None, up=(0,1,0), **k):
        P=[Vector(p) for p in pts]
        for _ in range(smooth_path):
            Q=[] 
            for i in range(len(P) if closed else len(P)-1):
                a,b=P[i],P[(i+1)%len(P)]; Q+= [a.lerp(b,.25),a.lerp(b,.75)]
            P=Q if closed else [P[0]]+Q+[P[-1]]
        rows=[]; prev=None
        for i,p in enumerate(P):
            t=((P[(i+1)%len(P)]-P[i-1]) if closed else (P[min(i+1,len(P)-1)]-P[max(i-1,0)])).normalized()
            if prev is None:
                u=Vector(up)-t*Vector(up).dot(t)
                if u.length<1e-3: u=Vector((1,0,0))-t*t.x
                u.normalize()
            else: u=(prev-t*prev.dot(t)).normalized()
            prev=u; w=t.cross(u); rr=r(i/(len(P)-1)) if callable(r) else r
            if flat: rows.append([tuple(p+u*(y*flat[1]/2)+w*(x*flat[0]/2)) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))])
            else: rows.append([tuple(p+u*math.cos(j/seg*math.tau)*rr+w*math.sin(j/seg*math.tau)*rr) for j in range(seg)])
        if closed:
            rows.append(rows[0]); return s.grid(rows,mat,caps=False,weld=True,**k)
        return s.grid(rows,mat,**k)
    def dome(s, pos, nrm, r, mat, h=.55, seg=10, slot=False, **k):
        with s.at(pos,axis=nrm):
            s.lathe([(r*math.cos(a),r*h*math.sin(a)) for a in (0,.45,.95,math.pi/2)],mat,seg,**k)
            if slot: s.box(r*1.7,r*.28,r*.10,mat,(0,0,r*h*.99),bevel=0,tint=(.15,.15,.15))
    def bolt(s, pos, nrm, r, mat, h=None, **k):
        h=h or r*.8
        with s.at(pos,axis=nrm):
            s.lathe([(r*1.45,0),(r*1.45,h*.18),(r,h*.18),(r,h*.85),(r*.82,h),(0,h)],mat,6,smooth=20,**k)
    def ring(s, R, r, mat, seg=40, sides=10, pos=(0,0,0), axis=(0,0,1), **k):
        with s.at(pos,axis=axis):
            return s.tube([(R*math.cos(i/seg*math.tau),R*math.sin(i/seg*math.tau),0) for i in range(seg)],r,mat,sides,closed=True,up=(0,0,1),**k)
    # --- finishing
    # Flat plates stay flat: normals weighed by the size of the faces, edges kept hard
    @staticmethod
    def crisp(ob, angle=None):
        if angle: ob.data.shade_smooth(); ob.data.set_sharp_from_angle(angle=math.radians(angle))
        m=ob.modifiers.new('n','WEIGHTED_NORMAL'); m.keep_sharp=True; m.weight=50; m.mode='FACE_AREA'
        q=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data=q
    def done(s, ao=.12, rays=40, wear=.5, lods=(.3,.07), floor=False):
        ob=s.parts[0]
        with bpy.context.temp_override(active_object=ob,object=ob,selected_objects=s.parts,selected_editable_objects=s.parts): bpy.ops.object.join()
        me=ob.data; ob.name=s.name+'_0'
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(me)
        bm.verts.ensure_lookup_table(); tree=BVHTree.FromBMesh(bm)
        rnd=random.Random(5); dirs=[]
        for i in range(rays):
            z=math.sqrt((i+.5)/rays); a=i*2.39996; q=math.sqrt(1-z*z); dirs.append(Vector((q*math.cos(a),q*math.sin(a),z)))
        col=me.color_attributes['Col'].data
        nor=[v.normal.copy() for v in bm.verts]
        occ=[]; 
        for v in bm.verts:
            n=nor[v.index]
            if n.length<.5: occ.append(1); continue
            R=Vector((0,0,1)).rotation_difference(n); hit=0
            for d in dirs:
                w=R@d; h=tree.ray_cast(v.co+n*.0006,w,ao)
                if h[0] is not None: hit+=1-(h[3]/ao)*.7
            occ.append(max(0,1-hit/rays))
        for v in bm.verts:
            c=0;k=0
            for e in v.link_edges:
                if len(e.link_faces)==2: c+=max(-1,min(1,e.calc_face_angle_signed(0)));k+=1
            edge=max(0,min(1,(c/k if k else 0)*2.2))
            f=.72*(.30+.70*occ[v.index]**1.3)*(1+wear*edge*.55)
            t=col[v.index].color; col[v.index].color=(t[0]*f,t[1]*f,t[2]*f,1)
        n0=len(bm.faces); bm.free(); me.validate(); out=[n0]
        for i,k in enumerate(lods):
            c=ob.copy(); c.data=me.copy(); c.name=f'{s.name}_{i+1}'; bpy.context.scene.collection.objects.link(c)
            m=c.modifiers.new('d','DECIMATE'); m.ratio=k; m.use_collapse_triangulate=True
            dg=bpy.context.evaluated_depsgraph_get(); q=bpy.data.meshes.new_from_object(c.evaluated_get(dg)); q.validate(); c.modifiers.clear(); c.data=q; out.append(len(q.polygons))
            s.crisp(c,42)
        s.crisp(ob); ob.name=s.name+'_0'
        print('MODEL',s.name,out,flush=True)
        return ob

# Wheel, 1.3 m: hub, twelve spokes, six felloes, an iron tyre with its bolts. The axle is x
def wheel(t,R=.65,P='paint',tint=(1,1,1),n=12,wide=.066,seg=72):
    I='iron'
    with t.at(axis=(1,0,0)):
        # felloes with small gaps
        N=n//2
        for f in range(N):
            a0=f/N*math.tau+.006; a1=(f+1)/N*math.tau-.006; rows=[]
            for i in range(seg//N+1):
                a=a0+(a1-a0)*i/(seg//N); c,s=math.cos(a),math.sin(a); r=[]
                for x,z in ((R-.012,-wide/2),(R-.012,wide/2),(R-.070,wide/2),(R-.084,wide/2-.014),(R-.084,-wide/2+.014),(R-.070,-wide/2)): r.append((x*c,x*s,z))
                rows.append(list(reversed(r)))
            t.grid(rows,P,tint=tint,bevel=0,smooth=50)
        t.lathe([(R-.012,-wide/2-.003),(R-.003,-wide/2-.003),(R,-wide/2),(R,wide/2),(R-.003,wide/2+.003),(R-.012,wide/2+.003),(R-.012,-wide/2-.003)],I,seg)
        for f in range(N):
            for d in (-.05,.05):
                a=f/N*math.tau+d; c,s=math.cos(a),math.sin(a)
                t.bolt(((R-.084)*c,(R-.084)*s,0),(-c,-s,0),.007,I)
        # hub: wood between two iron rings, box and cap
        t.lathe([(.035,-.150),(.058,-.150),(.062,-.145),(.062,-.118),(.068,-.114),(.082,-.060),(.105,-.040),(.105,.040),(.082,.060),(.068,.114),(.062,.118),(.062,.150),(.055,.156),(.035,.156)],P,32,tint=tint)
        for z in (-.13,-.075,.075,.13):
            r=.0645 if abs(z)>.1 else .0805; t.lathe([(r-.004,z-.011),(r+.003,z-.011),(r+.004,z-.008),(r+.004,z+.008),(r+.003,z+.011),(r-.004,z+.011)],I,32)
        t.lathe([(.04,.150),(.050,.152),(.050,.180),(.044,.190),(.020,.194),(0,.194)],I,24)
        t.bolt((0,0,.192),(0,0,1),.012,I)
        # flange that holds the spokes
        for z in (-.041,.041):
            t.lathe([(.098,z-.004),(.150,z-.004),(.152,z),(.150,z+.004),(.098,z+.004)],I,36)
            for i in range(n):
                a=(i+.5)/n*math.tau; t.bolt((.134*math.cos(a),.134*math.sin(a),z+math.copysign(.004,z)),(0,0,z),.006,I)
        for i in range(n):
            a=i/n*math.tau; c,s=math.cos(a),math.sin(a); rows=[]
            for r,w,d in ((.085,.021,.036),(.150,.021,.034),(.19,.0165,.027),(.30,.0150,.0235),(.46,.0155,.0225),(R-.10,.0180,.025),(R-.078,.0180,.025)):
                row=[]
                for j in range(14):
                    b=j/14*math.tau; u=w*math.copysign(abs(math.cos(b))**.75,math.cos(b)); v=d*math.copysign(abs(math.sin(b))**.75,math.sin(b))
                    row.append((r*c-u*s,r*s+u*c,v))
                rows.append(row)
            t.grid(rows,P,tint=tint,caps=False,uv=None,smooth=60)

def save(path, colours=True):
    for o in bpy.data.objects: o.select_set(o.type=='MESH')
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_yup=False,export_apply=False,export_animations=False,export_skins=False,export_morph=False,export_materials='EXPORT',export_vertex_color='ACTIVE' if colours else 'NONE',export_all_vertex_colors=False)
