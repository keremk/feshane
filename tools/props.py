# Takes the scanned props (Poly Haven, CC0) apart, centres them, makes simpler copies for the distance and writes two files.
#   blender -b --factory-startup -P tools/props.py -- <folder with the scans> <folder with the plant pictures> public/models
import bpy, sys, os, math
from mathutils import Vector, Matrix
src,plants,out=sys.argv[sys.argv.index('--')+1:][:3]
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)
def load(n):
    b=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{src}/{n}/{n}.gltf'); bpy.context.view_layer.update()
    r={}
    for o in [o for o in bpy.data.objects if o not in b]:
        if o.type=='MESH':
            m=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(m); o.matrix_world=Matrix(); r[o.name]=o
    return r
kept=[]
def crisp(ob):
    # after thinning out, edges are found again and flat boards are flat
    if any(k in ob.data.materials[0].name for k in ('grass','nettle','weed','rock','stone','bark','branch')): return
    ob.data.shade_smooth(); ob.data.set_sharp_from_angle(angle=.8); m=ob.modifiers.new('n','WEIGHTED_NORMAL'); m.keep_sharp=True
    q=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data=q
def paint(name,f):
    # changes a picture in place: f gets rows from the top, 0 to 1
    import numpy as np
    im=bpy.data.images[name]; w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1].copy(); f(a); im.pixels.foreach_set(a[::-1].ravel()); im.update(); im.pack()
def grey(k,b):
    def f(a): l=a[...,:3]@__import__('numpy').array([.3,.6,.1],'f'); a[...,:3]=((l[...,None]*(1-k))+a[...,:3]*k)*b
    return f
def cleanchest(a):
    # the stencils on this scan are modern English: cover them with the wood beside them
    import numpy as np
    for x0,x1,y0,y1,d in ((1,20,692,940,21),(524,543,720,928,-26)):
        w=x1-x0; m=np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/3,0,1)[None,:,None]; a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-m)+a[y0-37:y1-37,x0+d:x1+d]*m
    grey(.42,1.35)(a)
def model(name,obs,lods=(1,.25,.06),base=True,turn=0,centre=None):
    obs=[(lambda c:(setattr(c,'data',o.data.copy()),bpy.context.scene.collection.objects.link(c),c)[2])(o.copy()) for o in obs]
    ob=obs[0]
    if len(obs)>1:
        with bpy.context.temp_override(active_object=ob,object=ob,selected_objects=obs,selected_editable_objects=obs): bpy.ops.object.join()
    P=[v.co for v in ob.data.vertices]; lo=Vector([min(p[k] for p in P) for k in range(3)]); hi=Vector([max(p[k] for p in P) for k in range(3)]); c=(lo+hi)/2
    if centre: c=Vector(centre)
    ob.data.transform(Matrix.Rotation(turn,4,'Z')@Matrix.Translation(Vector((-c.x,-c.y,-lo.z if base else -c.z)))); n=[]
    for i,k in enumerate(lods):
        d=ob.copy(); d.data=ob.data.copy(); d.name=f'{name}_{i}'; bpy.context.scene.collection.objects.link(d)
        if k<1:
            m=d.modifiers.new('d','DECIMATE'); m.ratio=k; q=bpy.data.meshes.new_from_object(d.evaluated_get(bpy.context.evaluated_depsgraph_get())); d.modifiers.clear(); d.data=q; crisp(d)
        d.data.calc_loop_triangles(); n.append(len(d.data.loop_triangles)); kept.append(d)
    bpy.data.objects.remove(ob); print('MODEL',name,n,[round(v,3) for v in hi-lo],flush=True)
def save(path,q=86):
    for o in list(bpy.data.objects):
        if o not in kept: bpy.data.objects.remove(o)
    for o in kept: o.select_set(True); o.location=(0,0,0)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_animations=False,export_materials='EXPORT',export_image_format='WEBP',export_image_quality=q,export_vertex_color='NONE')
    print('SIZE',path,round(os.path.getsize(path)/1e6,1),flush=True); kept.clear()
fresh()
a=load('wooden_crate_01'); k=list(a.values()); body=a['wooden_crate_01']; lid=a['wooden_crate_01_lid']; latch=a['wooden_crate_01_latch']
model('crate',k,(1,.3,.05)); model('tray',[body],(1,.3,.05)); model('lid',[lid,latch],(1,.4,.12))
a=load('wooden_military_crate'); paint(next(i.name for i in bpy.data.images if i.name.startswith('wooden_military_crate_diff')),cleanchest); model('chest',list(a.values()),(.6,.12,.02)); model('chestopen',[a['wooden_military_crate']],(.6,.12,.02)); model('chestlid',[a['wooden_military_crate_lid']],(.6,.12,.03))
a=load('wooden_barrels_01'); p=lambda i:a[f'wooden_barrels_01_{i}']
model('barrel',[p('barrel01')],(1,.2,.04)); model('barrelb',[p('barrel02')],(1,.2,.04))
for i in (1,2,3,4,5,6,7,8,9,13,17): model(f'stave{i}',[p(f'piece{i:02d}')],(1,.25))
a=load('wine_barrel_01'); model('cask',list(a.values()),(1,.2,.04))
a=load('wooden_bucket_01'); model('bucket',list(a.values()),(1,.25,.06))
a=load('rusted_spade_01'); model('spade',list(a.values()),(.7,.15,.04))
a=load('dry_branches_medium_01'); [model(f'branch{i}',[o],(1,.2,.05)) for i,o in enumerate(a.values())]
a=load('bark_debris_01'); [model(f'bark{i}',[o],(.08,.012)) for i,o in enumerate(a.values())]
a=load('namaqualand_stones_01'); [model(f'stone{i}',[o],(.12,.015),turn=i) for i,o in enumerate(a.values())]
a=load('Lantern_01'); [i.scale(1024,1024) for i in bpy.data.images if i.name.startswith('Lantern') and i.size[0]>1024]; [m.node_tree.nodes.clear() for m in a['Lantern_01_glass'].data.materials]; model('lantern',[a['Lantern_01']],(1,.2,.05),centre=(0,0,0)); model('lanternglass',[a['Lantern_01_glass']],(1,.2),base=False,centre=(0,0,0))
save(out+'/props.glb')
fresh()
for n,pick in (('grass_medium_01',None),('grass_medium_02',None),('nettle_plant',None),('weed_plant_02',None)):
    a=load(n)
    for k,o in a.items():
        s=k.replace('_LOD0','').replace('grass_medium_01_','turf_').replace('grass_medium_02_','straw_').replace('nettle_plant_','nettle_').replace('weed_plant_02_','dock_')
        if 'tiny_b' in s or 'tiny_c' in s or 'small_b' in k and 'nettle' in s: continue
        c=(sum(o.bound_box[i][0] for i in (0,4))/2,sum(o.bound_box[i][1] for i in (0,3))/2,0)
        heavy=len(o.data.polygons)
        model(s,[o],(1,.3,.1) if heavy>900 else (1,.4),base=False,centre=c)
save(out+'/plants.glb',q=80)
