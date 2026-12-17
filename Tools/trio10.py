"""Three independently editable parts for each of the fifteen specimens.

Run Blender in a fresh background instance:
  blender -b --factory-startup --python-exit-code 1 -P Tools/trio10.py
  blender -b --factory-startup --python-exit-code 1 -P Tools/trio10.py -- --render
  blender -b --factory-startup --python-exit-code 1 -P Tools/trio10.py -- --proof

The scene uses metres. All teaching models are exported in their assembled
frames before any studio or display transforms. Proof mode never publishes
assets. This file shares the original generator's namespace intentionally.
"""
import bpy, sys
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError("Run in a new background Blender process")
_trio_dir=Path(__file__).resolve().parent
_trio_args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
proof=PROOF='--proof' in _trio_args
_trio_render=proof or '--render' in _trio_args

def _trio_exec(file,source=None):
    path=_trio_dir/file
    if source is None:
        source=path.read_text(encoding='utf-8-sig')
    exec(compile(source,str(path),'exec'),globals())

_source9=(_trio_dir/'scopes9.py').read_text(encoding='utf-8-sig')
_trio_exec('scopes9.py',_source9[:_source9.index('def driver(k):')])
_trio_exec('scopes9.py',_source9[_source9.index('def wristpin('):_source9.index('def jaws(k):')])
for _name in ('sc9in09','sc9in10','sc9in15'):
    _old=groups.pop(_name)
    camFrame.pop(_name,None)
    bpy.data.collections.remove(_old)
_trio_legacy=('sc9fitTube','sc9fitSeal','sc9fitCore','sc9Camera',
              'sc9fitScope','sc9Controller','sc9Field')
if set(groups)!=set(_trio_legacy):
    raise RuntimeError(f'Unexpected base groups: {tuple(groups)}')

def trio(k,seg):
    if k not in range(1,16) or seg not in (0,1,2):
        raise ValueError((k,seg))
    name=f"tri{k:02d}{'ABC'[seg]}"
    if name in groups:
        raise ValueError('Duplicate segment '+name)
    group(name)
    return cur

if not proof:
    _trio_exec('trio_drive.py')
    _trio_exec('trio_aux.py')
_trio_exec('trio_heads.py')

def _trio_stream(eo,me):
    """Match the Unity library's eight floats and packed integer per vertex."""
    n=len(me.vertices)
    data=np.empty((n,9),dtype='<f4')
    tmp=np.empty((n,3),dtype=np.float32)
    me.vertices.foreach_get('co',tmp.reshape(-1))
    t=eo.matrix_world
    basis=np.asarray(t,dtype=np.float32)
    data[:,:3]=tmp@basis[:3,:3].T+basis[:3,3]
    me.vertices.foreach_get('normal',tmp.reshape(-1))
    normal=tmp@np.asarray(t.to_3x3().inverted_safe(),dtype=np.float32)
    length=np.sqrt(np.einsum('ij,ij->i',normal,normal))
    data[:,3:6]=normal/np.maximum(length[:,None],1e-20)
    data[:,2]*=-1
    data[:,5]*=-1
    material=me.materials[0]
    data[:,6]=material['reflectivity']
    data[:,7]=material['rough']
    rgb=int(material['color_code'])
    packed=data.view('<u4')[:,8]
    contact=me.attributes.get('contact')
    if contact is None:
        packed[:]=rgb
    else:
        if contact.domain!='POINT' or len(contact.data)!=n:
            raise ValueError('Unexpected contact attribute on '+eo.name)
        weight=np.empty(n,dtype=np.float32)
        contact.data.foreach_get('value',weight)
        weight=weight.astype(np.float64)
        packed[:]=0
        for shift in (16,8,0):
            packed[:]|=np.rint(weight*((rgb>>shift)&255)).astype('<u4')<<shift
    me.calc_loop_triangles()
    indices=np.empty((len(me.loop_triangles),3),dtype='<i4')
    me.loop_triangles.foreach_get('vertices',indices.reshape(-1))
    if not np.isfinite(data[:,:8]).all():
        raise ValueError('Non-finite coordinates on '+eo.name)
    return data,indices[:,(0,2,1)]

def _trio_export():
    order=_trio_legacy+tuple(f'tri{k:02d}{part}' for k in range(1,16) for part in 'ABC')
    if set(groups)!=set(order):
        raise RuntimeError('Incomplete part set: '+str(set(groups)^set(order)))
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    dst=base/'Assets'/'Resources'/'scopes9.bytes'
    dst.parent.mkdir(parents=True,exist_ok=True)
    temp=dst.with_name(dst.name+'.new')
    with temp.open('wb') as f:
        f.write(struct.pack('<ii',0,len(order)))
        for name in order:
            vertices=bytearray()
            triangles=bytearray()
            count=0
            for ob in groups[name].objects:
                eo=ob.evaluated_get(deps)
                me=eo.to_mesh()
                try:
                    data,tri=_trio_stream(eo,me)
                    vertices.extend(data.tobytes())
                    triangles.extend((tri+count).astype('<i4',copy=False).tobytes())
                    count+=len(data)
                finally:
                    eo.to_mesh_clear()
            if not triangles or len(vertices)!=count*36:
                raise RuntimeError('Invalid specimen geometry: '+name)
            key=name.encode('utf-8')
            f.write(struct.pack('<i',len(key)));f.write(key)
            f.write(struct.pack('<iiii',1,-1,0,count));f.write(vertices)
            f.write(struct.pack('<i',len(triangles)//4));f.write(triangles)
            print('SPECIMEN',name,count,len(triangles)//12,flush=True)
    os.replace(temp,dst)
    print('TRIO EXPORT',dst,dst.stat().st_size,flush=True)

_trio_names=('','剪刀 470179','马里兰双极钳 470172','无创双极钳 470205',
    '大力抓钳 470093','无创抓钳 470049','黑钻微型钳 470033','电钩','持针器 470006',
    '穿刺器外鞘','钝头闭孔器','双极连接线','单极连接线','腹腔镜施夹钳（大）',
    '腹腔镜施夹钳（中）','30° 内窥镜')
_trio_sections={9:('套管','安装座','密封件'),10:('钝头','芯杆','握柄'),
    11:('双孔插座','线缆','双针插头'),12:('单孔插座','线缆','三针插头'),
    13:('钳口','钳杆','手柄'),14:('钳口','钳杆','手柄'),15:('镜杆','镜柄','线缆与插头')}

def _trio_slot(k):
    """Pocket centre and usable size in millimetres, no scale changes."""
    if k<=8:
        return (-623 if k<=4 else 0),356-114*((k-1)%4),611,102
    return {9:(478,335,298,144),10:(782,335,282,144),
            11:(478,114,298,274),12:(782,114,282,274),
            13:(-670,-223,522,354),14:(-139,-223,516,354),
            15:(529,-223,792,354)}[k]

def _trio_limits(objects):
    xyz=np.asarray([o.matrix_world@Vector(corner) for o in objects
                    for corner in o.bound_box],dtype=np.float64)
    return xyz.min(axis=0),xyz.max(axis=0)

def _trio_empty(parent,name,where,size):
    o=bpy.data.objects.new(name,None)
    o.empty_display_type='PLAIN_AXES'
    o.empty_display_size=size
    o.location=Vector(where)
    parent.objects.link(o)
    return o

def _trio_parent(o,parent):
    pose=o.matrix_world.copy()
    o.parent=parent
    o.matrix_parent_inverse=parent.matrix_world.inverted_safe()
    o.matrix_world=pose

def _trio_gallery(poses):
    global cur
    # Clear only studio objects created by the optional render pass. The seven
    # service assemblies remain available as unlinked datablocks in the file.
    for o in list(scene.objects):
        if o not in poses:
            bpy.data.objects.remove(o,do_unlink=True)
        else:
            o.matrix_world=poses[o]
            o.hide_render=False
            o.hide_viewport=False
            o.hide_set(False)
    for g in list(scene.collection.children):
        scene.collection.children.unlink(g)
    for key in _trio_legacy:
        g=groups[key]
        g.use_fake_user=True
        g.hide_render=True
        g.hide_viewport=True
    scene.name='器械图鉴 · 十五件'
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='MILLIMETERS'
    scene.unit_settings.scale_length=1
    scene.cursor.location=(0,0,0)
    cur=scene.collection
    board_mat=mat('Slate · 展台',0x192B38,.09,.48)
    pad_mat=mat('Insert · 微纹垫',0x435D6C,.04,.61)
    index_mat=mat('Index · 序号',0xACF6E6,0,.48)
    board=block('展示底板 · 仅用于浏览',(0,0,-12),(1904,856,21),board_mat,9)
    board.hide_select=True
    placements=[]
    for k in range(1,16):
        title=f'I{k:02d}  {_trio_names[k]}'
        parent=bpy.data.collections.new(title)
        parent.color_tag='COLOR_05' if k<=8 else 'COLOR_04'
        scene.collection.children.link(parent)
        x,y,w,h=_trio_slot(k)
        pad=block(f'展示垫 I{k:02d}',(x,y,-2.1),(w,h,6.2),pad_mat,3)
        label=decal(f'I{k:02d}',(x-w*.5+25,y+h*.5-15,1.15),17,index_mat)
        for o in (pad,label):
            o.parent=board
            o.matrix_parent_inverse=Matrix.Translation((0,0,.012))
            o.hide_select=True
        segments=[]
        for j,part in enumerate('ABC'):
            key=f'tri{k:02d}{part}'
            g=groups[key]
            segment=_trio_sections.get(k,('工作端与腕部','杆身','驱动盒'))[j]
            g.name=key+'  '+segment
            g.color_tag=('COLOR_03','COLOR_04','COLOR_05')[j]
            g.hide_render=False
            g.hide_viewport=False
            parent.children.link(g)
            segments.append(g)
        placements.append((title,k,parent,segments,x,y,w,h))
    bpy.context.view_layer.update()
    moves=[]
    for title,k,parent,segments,x,y,w,h in placements:
        objects=[o for g in segments for o in g.objects]
        lo,hi=_trio_limits(objects)
        size=(hi-lo)*1000
        if size[0]>w or size[1]>h:
            raise ValueError(f'Instrument outside pocket: {title} {size} > {w} {h}')
        center=(lo+hi)*.5
        delta=Vector((x*.001-center[0],y*.001-center[1],.002-lo[2]))
        root=_trio_empty(parent,title+' · 整件',center,.013)
        root['catalogue']=f'I{k:02d}'
        root['assembly_offset_m']=list(delta)
        parts=[]
        for g in segments:
            contents=list(g.objects)
            a,b=_trio_limits(contents)
            ctrl=_trio_empty(g,g.name+' · 移动',(a+b)*.5,min(.009,max(.002,float(max(b-a))*.1)))
            ctrl['resource']=g.name[:6]
            parts.append((ctrl,contents))
        moves.append((root,delta,parts))
    bpy.context.view_layer.update()
    for root,delta,parts in moves:
        for ctrl,contents in parts:
            _trio_parent(ctrl,root)
            for ob in contents:
                _trio_parent(ob,ctrl)
        root.location+=delta
    _trio_lighting(board)
    bpy.context.view_layer.update()
    for ob in bpy.context.selected_objects:
        ob.select_set(False)
    bpy.context.view_layer.objects.active=None
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':
                continue
            v=area.spaces.active
            v.overlay.show_overlays=False
            v.clip_start=.00005
            v.clip_end=20
            v.lens=50
            v.shading.type='SOLID'
            v.shading.color_type='MATERIAL'
            v.shading.light='STUDIO'
            v.shading.show_specular_highlight=True
            v.shading.show_cavity=True
            v.shading.cavity_type='BOTH'
            v.shading.background_type='VIEWPORT'
            v.shading.background_color=(.012,.019,.03)
            view=v.region_3d
            view.view_perspective='ORTHO'
            view.view_rotation=(1,0,0,0)
            view.view_distance=1.54
            view.view_location=(0,0,.025)
    scene.render.filepath='//十五件总览.png'
    bpy.context.preferences.filepaths.save_version=0
    target=out/'器械十五件_三段精修.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    print('TRIO STUDIO',target,flush=True)

def _trio_lighting(board):
    scene.world=bpy.data.worlds.new('Viewing room')
    scene.world.use_nodes=True
    bg=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND')
    bg.inputs[0].default_value=(.45,.51,.59,1)
    bg.inputs[1].default_value=.28
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.render.resolution_x=2400
    scene.render.resolution_y=1152
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.film_transparent=False
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    def studio_object(name,data,p):
        ob=bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        ob.parent=board
        ob.matrix_parent_inverse=Matrix.Translation((0,0,.012))
        ob.location=p
        ob.hide_select=True
        return ob
    for n,p,e,w,h in [('主光',(-.33,.76,1.36),24,2.3,.44),
                      ('边光',(.37,-1.1,.73),16,2.05,.15),
                      ('补光',(.88,.13,1.02),9,.61,1.4)]:
        data=bpy.data.lights.new(n,'AREA')
        data.energy=e;data.shape='RECTANGLE';data.size=w;data.size_y=h
        ob=studio_object(n,data,p)
        ob.rotation_euler=Vector(p).to_track_quat('Z','Y').to_euler()
    camera=bpy.data.cameras.new('总览')
    camera.type='ORTHO'
    camera.ortho_scale=1.992
    camera.clip_start=.001
    scene.camera=studio_object('总览',camera,(0,0,2.1))

if not proof:
    _trio_export()
    _trio_poses={ob:ob.matrix_world.copy() for g in groups.values() for ob in g.objects}
if _trio_render:
    # Let the proof scene use its own path, camera and lighting conventions.
    # Keep the resource table and output directory stable for the gallery.
    _trio_keep=proof,scene,out,base,groups.copy()
    _trio_exec('trio_render.py')
    proof,scene,out,base,groups=_trio_keep
if not proof:
    _trio_gallery(_trio_poses)
