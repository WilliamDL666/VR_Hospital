"""Blender 5.x. Import with load_ward(file, keys), or run in background to rebuild this library."""
from pathlib import Path
from tempfile import TemporaryDirectory
import math, re, struct, sys
import bpy, numpy as np
from mathutils import Quaternion, Vector

ROOT = Path(__file__).resolve().parent.parent

def _material(label, img, translucent, luminous, metal):
    mat = bpy.data.materials.new(label)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    surface = nodes.get("Principled BSDF")
    surface.inputs['Metallic'].default_value = .66 if metal else .04
    surface.inputs['Roughness'].default_value = .29 if metal else .46
    tint = nodes.new("ShaderNodeVertexColor")
    tint.location = -740, 260
    tint.layer_name = "Paint"
    source = tint.outputs["Color"]
    if img is not None:
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = img
        texture.location = -760,-40
        mix = nodes.new('ShaderNodeMixRGB')
        mix.location = -430,240
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        link(source, mix.inputs[1])
        link(texture.outputs["Color"], mix.inputs[2])
        source = mix.outputs[0]
        if translucent:
            link(texture.outputs["Alpha"],surface.inputs["Alpha"])
            mat.surface_render_method = 'BLENDED'
    link(source, surface.inputs['Base Color'])
    if luminous:
        link(source, surface.inputs['Emission Color'])
        surface.inputs["Emission Strength"].default_value = .42
    return mat

def load_ward(path,names=None):
    """Read Unity left-handed geometry into Blender Z-up metres. No scene reset."""
    wanted = set(names) if names is not None else None
    objects, images, materials = {},{},{}
    with open(path,'rb') as fp, TemporaryDirectory() as scratch:
        def integer():
            return struct.unpack('<i',fp.read(4))[0]
        def blob():
            return fp.read(integer())
        def mat(tid,alpha,glow,alloy):
            key = (tid, alpha, glow, alloy)
            if key not in materials:
                desc = "Steel" if alloy else "Satin"
                if tid>=0:
                    if tid not in images:
                        buf = textures[tid]
                        file = Path(scratch)/('Surface_%03d'%tid + ('.png' if buf[:4]==b'\x89PNG' else '.jpg'))
                        file.write_bytes(buf)
                        img = images[tid] = bpy.data.images.load(str(file),check_existing=False)
                        img.pack()
                        img.filepath = '//Embedded/' + file.name
                    desc = 'Texture %03d'%tid
                materials[key]=_material(desc + (' • Light' if glow else ''),images.get(tid),alpha,glow,alloy)
            return materials[key]
        textures = [blob() for _ in range(integer())]
        for _ in range(integer()):
            key = blob().decode()
            accept = wanted is None or key in wanted
            batches, idx, slots, library = [],[],[],[]
            offset = 0
            for j in range(integer()):
                tid, alpha, n = struct.unpack('<iii',fp.read(12))
                if not accept:
                    fp.seek(36*n,1)
                    fp.seek(4*integer(),1)
                    continue
                pos = np.frombuffer(fp.read(n*36),dtype='<f4').reshape(-1,9)
                order = np.frombuffer(fp.read(4*integer()),dtype='<i4').reshape(-1,3)[:,[0,2,1]]
                if not len(order):continue
                area = np.cross(pos[order[:,1],:3]-pos[order[:,0],:3],pos[order[:,2],:3]-pos[order[:,0],:3])
                order = order[np.sum(area**2,axis=1)>1e-28]
                if not len(order):continue
                # Classify by original sRGB vertex tint before moving to scene linear.
                bits = pos[:,8].view('<u4')[order[:,0]]
                r,g,b = (bits >> 16)&255,(bits >> 8)&255,bits&255
                glow=(bits >> 24)==1
                alloy=(~glow)&(tid<0)&(r>84)&(r<217)&(b>r)&(b-r<45)&(g>=r)
                labels = glow.astype('i')+alloy.astype('i')*2
                indices = np.empty(len(order),dtype='i')
                for label in np.unique(labels):
                    indices[labels==label]=len(library)
                    library.append(mat(tid,alpha,label==1,label==2))
                slots.append(indices)
                idx.append(order+offset)
                batches.append(pos)
                offset+=n
            if not batches:continue
            vertex = np.vstack(batches)
            face = np.vstack(idx)
            co = np.ascontiguousarray(vertex[:,[0,2,1]])
            normals = np.ascontiguousarray(vertex[:,[3,5,4]])
            rgb = vertex[:,8].view('<u4')
            colors = np.ones((len(co),4),np.float32)
            srgb=((rgb[:,None]>>np.array([16,8,0],np.uint32))&255)/255.0
            colors[:,:3]=np.where(srgb<.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)
            mesh=bpy.data.meshes.new(key)
            mesh.vertices.add(len(co))
            mesh.vertices.foreach_set('co',co.ravel())
            mesh.loops.add(face.size)
            mesh.loops.foreach_set('vertex_index',face.ravel())
            mesh.polygons.add(len(face))
            mesh.polygons.foreach_set('loop_start',np.arange(0,face.size,3,dtype='i'))
            mesh.polygons.foreach_set('use_smooth',np.ones(len(face),np.bool_))
            for m in library:mesh.materials.append(m)
            mesh.polygons.foreach_set('material_index',np.concatenate(slots))
            mesh.update(calc_edges=True)
            uv=mesh.uv_layers.new(name="Texcoord")
            uv.data.foreach_set('uv',vertex[face.ravel(),6:8].ravel())
            paint=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
            paint.data.foreach_set('color',colors.ravel())
            mesh.normals_split_custom_set_from_vertices(normals.tolist())
            ob=bpy.data.objects.new(key,mesh)
            bpy.context.scene.collection.objects.link(ob)
            ob['ward_id']=key
            objects[key]=ob
    return objects

def make_library():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='MILLIMETERS'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.render.resolution_x=2200
    scene.render.resolution_y=1260
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('柔光棚')
    scene.world.color=(.19,.2,.22)
    def section(label):
        c=bpy.data.collections.new(label)
        scene.collection.children.link(c)
        return c
    instruments=section('01  机器人器械')
    ancillary=section('02  配件与内镜')
    stock=section('03  封装耗材')
    wrapped=section('04  器械包')
    stage=section('05  展示底板与相机')
    labels=['剪刀 470179','马里兰双极钳 470172','无创双极钳 470205','大力抓钳 470093',
        '无创抓钳 470049','黑钻微型钳 470033','电钩','持针器 470006','穿刺器外鞘','钝头闭孔器',
        '双极连接线','单极连接线','大号施夹钳','中号施夹钳','30° 镜']
    lib={f'in{i:02}':(label,instruments if i<=8 else ancillary) for i,label in enumerate(labels,1)}
    source=next(p for p in [ROOT/'Tools/parcels.mjs',ROOT.parent/'parcels.mjs'] if p.exists())
    data=source.read_text(encoding='utf-8-sig').split('export const sealedStock = [',1)[1].split('\n]',1)[0]
    packs=re.findall(r"\[\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*'([^']+)'",data)
    assert len(packs)==40, len(packs)
    for i,(name,short,kind) in enumerate(packs,1):
        key=('pkg' if i<=30 else '')+f'M{i:03}'
        lib[key]=(short,wrapped if kind=='wrap' else stock)
    objects=load_ward(ROOT/'Assets/Resources/ward.bytes',lib)
    missing=set(lib)-objects.keys()
    if missing:raise KeyError('Rebuild ward.bytes first. Missing '+str(sorted(missing)))
    for key,(label,category) in lib.items():
        ob=objects[key]
        scene.collection.objects.unlink(ob)
        category.objects.link(ob)
        ob.name=key+'  '+label
        ob.rotation_euler.x=-math.pi/2
        ob.asset_mark()
        ob.asset_data.description='护理实训 · '+label+' / '+key
        ob.asset_data.tags.new(category.name[4:])
    for i in range(1,4):
        ob=objects['in09'].copy()
        ob.asset_clear()
        ancillary.objects.link(ob)
        objects[f'sleeve{i}']=ob
    bpy.context.view_layer.update()
    def rect(ob):
        bounds=[ob.matrix_world.to_3x3()@Vector(p) for p in ob.bound_box]
        low=Vector([min(p[i] for p in bounds) for i in range(3)])
        high=Vector([max(p[i] for p in bounds) for i in range(3)])
        return low,high
    def place(ob,x,y):
        lo,hi=rect(ob)
        ob.location=(x-(lo.x+hi.x)/2,y-(lo.y+hi.y)/2,.001-lo.z)
    right=['in01','in02','in03','in04','in05','in06','in07','in08']
    for i,key in enumerate(right):
        place(objects[key],-.41-.62*(1-i//4),.56-(i%4)*.12)
    for i,key in enumerate(('in09','sleeve1','sleeve2','sleeve3','in10')):
        place(objects[key],-1.19+i*.235,.055)
    for i,key in enumerate(('in13','in14')):
        place(objects[key],-1.08,-.12-i*.18)
    place(objects['in11'],-1.205,-.535)
    place(objects['in12'],-.93,-.535)
    place(objects['in15'],-.448,-.31)
    # Height-sorted strips keep labels legible at each product's native size.
    def span(ob):
        low,high=rect(ob)
        return high-low
    rows=[]
    for key in sorted((k for k in lib if not k.startswith('in')),key=lambda k:-span(objects[k]).y):
        ob=objects[key]
        w,h=span(ob).x+.032,span(ob).y+.032
        row=next((r for r in rows if r[0]+w<=1.94),None)
        if row is None:row=[0,h,[]];rows.append(row)
        row[0]+=w;row[2].append((ob,w))
    height=sum(r[1] for r in rows)
    y=height/2
    for width,h,items in rows:
        x=0
        for ob,w in items:
            place(ob,x+w*.5,y-h*.5)
            x+=w
        y-=h
    def board(name,x,y,w,h,color):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,-.03))
        ob=bpy.context.object
        for c in tuple(ob.users_collection):c.objects.unlink(ob)
        stage.objects.link(ob)
        ob.name=name
        ob.dimensions=(w,h,.06)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=(*color,1)
        mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*color,1)
        ob.data.materials.append(mat)
        bevel=ob.modifiers.new('Fillet','BEVEL')
        bevel.width=.012;bevel.segments=5
        ob.select_set(False)
        ob.hide_select=True
    height=max(1.44,height+.04)
    board('器械底板',-.71,0,1.34,height,(.045,.19,.2))
    board('包装底板',.97,0,1.98,height,(.025,.078,.12))
    for loc,power,size in [((-.76,-.89,2.5),135,2.55),((1,1.5,2.3),98,2.3)]:
        light=bpy.data.lights.new('灯箱',type='AREA')
        light.energy=power
        light.shape='DISK';light.size=size
        ob=bpy.data.objects.new(light.name,light)
        ob.location=loc
        stage.objects.link(ob);ob.hide_set(True)
    cam=bpy.data.cameras.new('俯视')
    cam.type='ORTHO';cam.ortho_scale=max(3.51,(height+.095)*2200/1260)
    scene.camera=bpy.data.objects.new(cam.name,cam)
    scene.camera.location=(.29,0,4)
    stage.objects.link(scene.camera);scene.camera.hide_set(True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.clip_start=.00025
                view.region_3d.view_distance=max(2.18,height*1.55)
                view.region_3d.view_location=(.29,0,0)
                view.region_3d.view_rotation=Quaternion((1,0,0,0))
                view.region_3d.view_perspective='ORTHO'
                view.overlay.show_overlays=False
                view.shading.type='MATERIAL'
    bpy.context.view_layer.update()
    filename=ROOT/'Models/器械与封装.blend'
    filename.parent.mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(filename),compress=True)
    print("Library:",len(lib),"assets",len(objects),"instances",len(bpy.data.images),"images")
if __name__=="__main__":
    make_library()

