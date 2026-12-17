"""Cycles study of the in-game operating room from ReviewExport.cs.
Run from the project folder in a separate background process:
blender -b --factory-startup -t 8 --python-exit-code 1 -P Tools/reviewScene9.py -- ../playG/LabChecks/room_review
The opening camera matches the saved Unity eye position, direction and vertical FOV.
All images used by this file are packed in the resulting Blender project.
"""
import bpy,struct,sys,math,numpy as np
from pathlib import Path
from mathutils import Vector
if not bpy.app.background:raise RuntimeError('Run as a background process')
ROOT=Path(__file__).resolve().parents[1]
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
source=Path(ARGS[0]).resolve() if ARGS else ROOT.parent/'playG'/'LabChecks'/'room_review'
assert (source/'scene.bin').is_file(),source
stock=source.name=='stock_review'
subject='无菌物品间' if stock else '手术间'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
proof='--proof' in ARGS
out=ROOT/'Models'
out.mkdir(exist_ok=True)
sc.render.engine='CYCLES'
sc.render.threads_mode='FIXED';sc.render.threads=8
sc.cycles.samples=5 if proof else 26
sc.cycles.use_denoising=True
sc.cycles.adaptive_threshold=.033
sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=3
sc.cycles.glossy_bounces=3;sc.cycles.sample_clamp_indirect=4
sc.cycles.use_light_tree=True
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=50 if proof else 100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.render.filepath=str(out/(subject+'_实模.png'))
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('Studio');sc.world.color=(.27,.3,.34)
sc.view_settings.exposure=-1.07
mats={};collections={}
def collect(name):
    if name not in collections:
        g=bpy.data.collections.new(name);sc.collection.children.link(g);collections[name]=g
    return collections[name]
def ink(kind,tx):
    key=kind,tx
    if key in mats:return mats[key]
    mat=mats[key]=bpy.data.materials.new(kind+(f' • image {tx}' if tx!=-1 else ''))
    mat.use_nodes=True
    nodes=mat.node_tree.nodes;bind=mat.node_tree.links.new
    def node(t,a,b):
        n=nodes.new('ShaderNode'+t);n.location=(a,b);return n
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    bs.location=(170,260);next(n for n in nodes if n.type=='OUTPUT_MATERIAL').location=(530,200)
    def setv(s,v):bs.inputs[s].default_value=v
    setv('Roughness',.355)
    v=node('VertexColor',-930,400);v.layer_name='GameColour'
    pigment=v.outputs['Color']
    if tx!=-1:
        t=node('TexImage',-930,120)
        t.image=bpy.data.images.load(str(ROOT/'Assets'/'Resources'/'Instructor9.png' if tx==-2 else source/f'{tx}.png'),check_existing=True)
        if not t.image.packed_file:t.image.pack()
        mix=node('MixRGB',-550,280);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        bind(pigment,mix.inputs[1]);bind(t.outputs[0],mix.inputs[2]);pigment=mix.outputs[0]
    if kind=='地材':
        hs=node('HueSaturation',-315,380);hs.inputs['Saturation'].default_value=.37
        bind(pigment,hs.inputs['Color']);pigment=hs.outputs[0]
        setv('Roughness',.235);setv('IOR',1.57)
        setv('Coat Weight',.33);setv('Coat Roughness',.16)
    if kind in ('织物','地材'):
        tex=node('TexCoord',-940,-255)
        noise=node('TexNoise',-666,-275)
        cloth=kind=='织物'
        noise.inputs['Scale'].default_value=570 if cloth else 147
        noise.inputs['Detail'].default_value=2.6
        bind(tex.outputs['Object'],noise.inputs['Vector'])
        bump=node('Bump',-215,-320)
        bump.inputs['Distance'].default_value=.00083 if cloth else .00036
        bump.inputs['Strength'].default_value=.32 if cloth else .15
        bind(noise.outputs['Fac'],bump.inputs['Height']);bind(bump.outputs['Normal'],bs.inputs['Normal'])
        if cloth:
            setv('Sheen Weight',.035);setv('Roughness',.79);setv('Specular IOR Level',.28)
    elif kind=='层压面':
        setv('Roughness',.47)
    elif kind=='不锈钢':
        setv('Roughness',.265);setv('Metallic',.69)
    elif kind=='覆膜':
        setv('Roughness',.39);setv('Coat Weight',.095)
    elif kind=='硅胶':setv('Roughness',.57)
    elif kind in ('LED','天花灯','显示器'):
        bind(pigment,bs.inputs['Emission Color'])
        setv('Emission Strength',{'LED':5.7,'天花灯':6.6,'显示器':.96}[kind])
        setv('Roughness',.28)
        mat.cycles.emission_sampling='NONE'
    elif kind=='护士肖像':
        setv('Roughness',.66);setv('Specular IOR Level',.21)
    if stock and tx==3:
        bind(t.outputs['Alpha'],bs.inputs['Alpha'])
        setv('Coat Weight',.17)
    if kind=='皮肤':
        setv('Subsurface Weight',.075);setv('Subsurface Scale',.006)
        setv('Roughness',.69)
    bind(pigment,bs.inputs['Base Color'])
    return mat
def parse():
    with (source/'scene.bin').open('rb') as f:
        def nn(n=1):return struct.unpack('<'+'i'*n,f.read(n*4))
        x,y,z,fx,fy,fz,fov=struct.unpack('<7f',f.read(28))
        cam=bpy.data.cameras.new('Review • Unity original camera')
        o=bpy.data.objects.new('一致视点',cam);collect('00 • 审阅视点及布光').objects.link(o)
        o.location=(x,y,z);o.rotation_euler=Vector((fx,fy,fz)).to_track_quat('-Z','Y').to_euler()
        cam.sensor_fit='VERTICAL';cam.lens=cam.sensor_height/(2*math.tan(math.radians(fov)*.5));cam.clip_start=.012;sc.camera=o
        n=0
        while size:=nn()[0]:
            name=f.read(size).decode('utf8');tx,vc,ic=nn(3)
            rows=np.fromfile(f,'<f4',count=8*vc).reshape(vc,8)
            ids=np.fromfile(f,'<i4',count=ic).reshape(-1,3)
            assert ids.min()>=0 and ids.max()<vc and np.isfinite(rows).all()
            n+=1
            yield n,name,tx,rows,ids
def import_mesh(index,name,tx,rows,faces):
    root=name.split(' / ')[0]
    env=root in ('wards','sterile','airCanopy')
    staff=root.startswith('rn9')
    if stock:g='01 • 建筑' if root=='base' else '02 • 带教护士' if staff else '03 • 货架与储物柜' if root=='st9Room' else '04 • 可取包装' if root.startswith('st9M') else '05 • 备物车及读签器'
    elif env:g='01 • 结构及固定设备'
    elif staff:g='02 • 护理人员'
    elif root.startswith('or'):g='03 • 手术室设备'
    elif root=='bed4':g='04 • 手术床和铺单'
    elif root.startswith(('dv','dav','臂号')) and root!='dvTower':g='05 • 机器人系统'
    else:g='06 • 影像系统和连接线'
    me=bpy.data.meshes.new(name);ob=bpy.data.objects.new('%03d • %s'%(index,root),me);collect(g).objects.link(ob)
    ob['Unity object']=name;ob['Game texture']=tx
    n=len(rows);l=faces.size;f=len(faces)
    me.vertices.add(n);me.loops.add(l);me.polygons.add(f)
    me.vertices.foreach_set('co',rows[:,:3].copy().ravel())
    me.loops.foreach_set('vertex_index',faces.ravel())
    me.polygons.foreach_set('loop_start',np.arange(0,l,3,dtype=np.int32))
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth',np.full(f,True))
    me.set_sharp_from_angle(angle=math.radians(48))
    if tx!=-1:
        uv=me.uv_layers.new(name='GameUV')
        uv.uv.foreach_set('vector',rows[faces.ravel(),6:8].ravel())
    srgb=np.ones((n,4),np.float32);srgb[:,:3]=rows[:,3:6]
    ca=me.color_attributes.new(name='GameColour',type='BYTE_COLOR',domain='POINT')
    ca.data.foreach_set('color_srgb',srgb.ravel())
    categories=['覆膜','层压面','不锈钢','织物','硅胶','天花灯','LED','护士肖像','地材','显示器','皮肤']
    kinds=np.zeros(f,dtype=np.int32)
    rgb=rows[faces[:,0],3:6]
    centers=rows[faces,:3].mean(axis=1)
    light=rgb.mean(axis=1)
    kinds[(light>.34)&(light<.78)&(np.ptp(rgb,axis=1)<.19)]=2
    if tx==-2:kinds[:]=7
    elif tx==0:kinds[:]=8
    elif stock and tx>0:kinds[:]=0
    elif stock and staff:
        kinds[:]=3
        kinds[(rgb[:,0]-rgb[:,2]>.16)]=10
    elif stock and root.startswith('st9'):
        kinds[(rgb[:,2]-rgb[:,0]>.16)&(rgb[:,2]>.54)]=3
    elif stock and root=='base':
        kinds[:]=1
        kinds[(rgb[:,0]>.925)&(centers[:,2]>3.39)]=5
    elif tx in (3,4,5):kinds[:]=9
    elif staff:kinds[:]=3
    elif root=='bed4':
        kinds[(rgb[:,2]-rgb[:,0]>.18)&(centers[:,2]>.25)]=3
    elif root=='sterile':
        kinds[:]=1
        kinds[(rgb[:,0]>.925)&(centers[:,2]>3.53)]=5
    elif root=='airCanopy':
        kinds[(rgb[:,0]>.93)&(tx==-1)]=5
    elif root=='wards':
        kinds[(rgb[:,0]>.98)&(centers[:,2]>2.3)&(centers[:,2]<2.8)]=6
    elif 'cable' in name:kinds[:]=4
    slots=np.zeros(len(categories),np.int32)
    for k in np.unique(kinds):
        slots[k]=len(me.materials);me.materials.append(ink(categories[k],tx))
    me.polygons.foreach_set('material_index',slots[kinds])
    # The original renderer's translucent drop-shadow decals are unnecessary
    # with Cycles contact shadows. Keep their meshes available to inspect.
    if not stock and tx==2:
        ob.hide_render=True;ob.hide_set(True)
def area(label,at,look,energy,w,h,tint):
    lamp=bpy.data.lights.new(label,type='AREA')
    lamp.shape='RECTANGLE';lamp.size=w;lamp.size_y=h;lamp.energy=energy;lamp.color=tint
    o=bpy.data.objects.new(label,lamp);collect('00 • 审阅视点及布光').objects.link(o)
    o.location=at;o.rotation_euler=(Vector(look)-Vector(at)).to_track_quat('-Z','Y').to_euler()
def light():
    if stock:
        sc.cycles.samples=25 if not proof else 6
        sc.view_settings.exposure=-1.78
        sc.camera.data.dof.use_dof=True
        sc.camera.data.dof.focus_distance=2.32
        sc.camera.data.dof.aperture_fstop=2.5
        for x in (-3.0,0,3.0):
            for y in (-3.9,-.94,1.8):
                area('Ceiling',(x,y,3.36),(x,y,0),102 if x else 127,1.51,1.03,(.953,.974,1))
        area('Portrait',(-1.19,-3.34,2.5),(-.5,-1.18,1.36),51,1.63,1.52,(1,.943,.912))
        area('Fill',(2.78,-2.1,2.24),(-.55,-.88,1.24),65,1.82,1.45,(.893,.964,1))
        area('Cart',(-.81,.56,2.79),(.3,.22,.81),61,1.6,.9,(1,1,1))
        area('Bounce',(-.12,-4.2,.39),(0,.2,2.4),53,3.14,1.85,(1,.937,.904))
        return
    for x in (-3.08,0,3.08):
        for y in (-2.35,1.86):
            area('Ceiling', (x,y,3.37),(x,y,0),145 if x else 172,1.65,.89,(1,.97,.944))
    area('Front softbox',(-1.8,-4.11,2.9),(0,0,1.21),74,3.65,1.55,(1,.972,.941))
    area('Return',(3.4,-2.94,2.47),(-.3,.22,1.57),54,2.58,2.05,(.89,.93,1))
    area('Surgical field',(.43,.2,3.22),(0,-1,1.16),49,1,.71,(1,.982,.943))
    area('Bounce',(0,-2,.56),(0,.75,3.66),42,3.8,1.62,(1,.95,.91))
seen=[]
for item in parse():
    seen.append(item[1])
    import_mesh(*item)
print('ROOM STUDY imported',len(seen),flush=True)

light()
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            a.spaces.active.region_3d.view_perspective='CAMERA'
            a.spaces.active.overlay.show_overlays=False
            a.spaces.active.shading.color_type='VERTEX'
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
if not proof:bpy.ops.wm.save_as_mainfile(filepath=str(out/(subject+'_审阅.blend')),compress=True)
bpy.ops.render.render(write_still=True)


