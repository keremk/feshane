# Tarpaulins and sheets that have really fallen: Blender's cloth is dropped on boxes, wheels and poles, and kept as it lies.
#   blender -b --factory-startup -P tools/cloth.py -- public/models/cloth.glb
import sys, os, math, random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
out=sys.argv[sys.argv.index('--')+1]
fresh(); sc=bpy.context.scene; done=[]
def block(w,d,h,x=0,y=0,z=0,r=0,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2),rotation=(tilt,0,r)); o=bpy.context.object; o.scale=(w,d,h); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=2; return o
def drum(r,l,x,y,z,rot): bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=l,location=(x,y,z),rotation=rot,vertices=28); return bpy.context.object
def drop(name,w,d,things,step=.045,at=(0,0),z=2.4,turn=0,frames=95,stiff=6,heavy=.45,hook=None,push=(0,0),lod=.28):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,0)); g=bpy.context.object; sc.collection.objects.unlink(g) if 0 else None
    floor=g; floor.scale=(14,14,1)
    obs=[floor]+things
    for o in obs:
        c=o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=.012; o.collision.cloth_friction=28 if o is not floor else 14; o.collision.damping=.6
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=int(w/step),y_subdivisions=int(d/step),size=1,location=(at[0],at[1],z),rotation=(0,0,turn)); c=bpy.context.object; c.scale=(w,d,1)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    r=random.Random(name); 
    for v in c.data.vertices: v.co.z+=.05*math.sin(v.co.x*3+r.random()*.2)*math.sin(v.co.y*2.3)+r.random()*.012
    if hook:
        vg=c.vertex_groups.new(name='pin')
        for v in c.data.vertices:
            if hook(c.matrix_world@v.co): vg.add([v.index],1,'REPLACE')
    m=c.modifiers.new('cloth','CLOTH'); s=m.settings; s.quality=8; s.mass=heavy; s.air_damping=1.2; s.tension_stiffness=s.compression_stiffness=30; s.shear_stiffness=12; s.bending_stiffness=stiff; s.bending_damping=1
    if hook: s.vertex_group_mass='pin'
    m.collision_settings.collision_quality=4; m.collision_settings.distance_min=.010; m.collision_settings.use_self_collision=True; m.collision_settings.self_distance_min=.010
    m.point_cache.frame_end=frames; sc.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(c.evaluated_get(dg)); W=c.matrix_world.copy()
    o=bpy.data.objects.new(name+'_0',me); sc.collection.objects.link(o); me.transform(W)
    o.data.materials.clear(); mt=bpy.data.materials.get('cloth') or bpy.data.materials.new('cloth'); me.materials.append(mt); me.shade_smooth()
    # smooth the small facets, keep uv in metres
    md=o.modifiers.new('s','SUBSURF'); md.levels=1; md.render_levels=1
    me2=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data=me2
    u=me2.uv_layers[0]
    for l in u.data: l.uv=(l.uv[0]*w,l.uv[1]*d)
    # z up to y up
    me2.transform(Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))); me2.shade_smooth()
    bm=bmesh.new(); bm.from_mesh(me2); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(me2); bm.verts.ensure_lookup_table(); tree=BVHTree.FromBMesh(bm)
    col=me2.color_attributes.new('Col','FLOAT_COLOR','POINT'); dirs=[]
    for i in range(24): q=math.sqrt((i+.5)/24); a=i*2.39996; k=math.sqrt(1-q*q); dirs.append(Vector((k*math.cos(a),k*math.sin(a),q)))
    for v in bm.verts:
        n=v.normal if v.normal.y>-.2 else -v.normal; R=Vector((0,0,1)).rotation_difference(n); h=0
        for e in dirs:
            t=tree.ray_cast(v.co+n*.004,R@e,.35)
            if t[0] is not None: h+=1-t[3]/.35*.6
        f=.72*(.35+.65*(1-h/24)); col.data[v.index].color=(f,f,f,1)
    n0=len(bm.faces); bm.free(); q=[n0]
    for i,k in enumerate((lod,lod*.16)):
        e=o.copy(); e.data=me2.copy(); e.name=f'{name}_{i+1}'; sc.collection.objects.link(e); m=e.modifiers.new('d','DECIMATE'); m.ratio=k
        e2=bpy.data.meshes.new_from_object(e.evaluated_get(bpy.context.evaluated_depsgraph_get())); e.modifiers.clear(); e.data=e2; q.append(len(e2.polygons))
    zs=[v.co.y for v in me2.vertices]; print('MODEL',name,q,round(min(zs),3),round(max(zs),3),flush=True)
    done.extend([f'{name}_{i}' for i in range(3)])
    for b in obs+[c]: bpy.data.objects.remove(b)
b=block
# looms under sheets
drop('loomA',4.2,3.5,[b(2.3,.9,.75),b(2.4,.16,1.35,0,.45),b(2.4,.16,1.15,0,-.5),b(.12,1.1,1.5,-1.0),b(.12,1.1,1.42,1.05)],turn=.05,stiff=3)
drop('loomB',4.0,3.7,[b(2.2,1.0,.7),b(2.3,.14,1.5,0,.3),b(.14,1.2,1.2,-1.05),b(.14,1.2,1.3,1.0),drum(.18,2.1,0,-.55,.9,(0,math.pi/2,0))],turn=-.12,stiff=3,at=(.12,-.1))
# piles of chests under tarpaulin, one slipping off
drop('pileA',4.9,4.4,[b(2.6,1.9,.9),b(1.6,1.7,.5,-.4,.05,.9,.05),b(.8,.7,.32,.5,-.3,1.4,.3)],turn=.08,stiff=14)
drop('pileB',4.4,4.0,[b(2.9,1.8,.7),b(1.5,1.1,.55,.55,-.2,.7,-.1)],turn=-.2,at=(.55,-.35),stiff=14)
drop('pileC',3.4,3.0,[b(1.5,1.1,1.0),b(1.1,.6,.4,-.1,.1,1.0,.2)],turn=.5,stiff=12)
# thrown on the floor
drop('heapA',2.6,2.2,[b(.5,.35,.25,.2,.1,0,.5),b(.3,.5,.16,-.4,-.1,0,.2)],turn=.4,z=1.0,stiff=4,hook=None)
drop('heapB',1.7,1.5,[b(.3,.25,.3),b(.7,.12,.12,.1,.3,0,.7)],turn=1.0,z=1.0,stiff=2.5,step=.035)
# over the barrel and shield of a gun, hanging to one side
drop('overgun',3.2,2.9,[b(1.3,.05,1.5,0,-.29,0),drum(.09,1.9,0,-1.0,1.1,(math.pi/2,0,0)),drum(.64,.08,.765,0,.65,(0,math.pi/2,0)),drum(.64,.08,-.765,0,.65,(0,math.pi/2,0)),b(.24,1.7,.12,0,.9,.35)],at=(.35,-.25),turn=.25,stiff=8,z=2.2)
for o in list(bpy.data.objects):
    if o.name not in done: bpy.data.objects.remove(o)
save(out); print('SIZE',os.path.getsize(out)/1e6)
