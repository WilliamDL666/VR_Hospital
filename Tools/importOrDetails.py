"""Blender 5.3. Import a selection from the original room or rebuild from the smaller .blend.

blender -b --factory-startup -P Tools/importOrDetails.py -- "path/to/达芬奇手术间.fbx"
blender -b "Models/手术间精选设备.blend" -P Tools/importOrDetails.py
The retained FBX geometry is editable at full resolution. Only the game copy uses decimation.
"""
import bpy
from mathutils import Matrix, Vector
import numpy as np
from pathlib import Path
import math
import io
import struct
import sys

PROJECT=Path(__file__).resolve().parents[1]
EDITABLE=PROJECT/'Models'/'手术间精选设备.blend'
DEST=PROJECT/'Assets'/'Resources'/'orDetails.bytes'
# Original group, front direction in the source XY plane, target ratio.
OPTIONS={
    'orUltrasound': (18,0,.198),
    'orMobile': (58,-65,.132),
    'orSupplyCart': (59,90,.191),
    'orTrayCart': (62,90,.193),
    'orStool': (-98,90,.50),
    'orCabinet': (6,90,.35),
}
# Group 6 is a wall cabinet, distinct from any window in the room envelope.
# The stool is a single unparented object.
STOOL='3d66-Editable_Poly-16697342-195'
# Stable source material slots. Most source materials are untextured greys.
SWATCHES={
    52:0x11273C,58:0x15283A,65:0x9EAFBB,120:0x172D43,
    128:0xE4F4F5,129:0x226879,130:0xEFF4F7,131:0x547287,132:0xA1BFCF,133:0xEDFBFD,
    134:0x874C33,135:0xB47244,136:0xFFFFED,137:0xEBF3F8,138:0x6DB9BB,139:0xB8DCE3,
    140:0x176889,141:0x41758A,142:0x227F91,143:0x487C8B,144:0xF0F6F8,145:0xE1EDF1,
    146:0x257C87,147:0x446078,148:0xB0C4D1,149:0x437D9B,150:0x234758,151:0xBDD2DC,
    155:0x0E7679,157:0xDDEAF0,180:0x93A9B5,181:0xABBEC9,182:0x3B555F,183:0xA7C3CB,
    184:0x5C90A2,185:0x36A699,186:0xECF1F1,187:0xE1EEE9,188:0xECF9FC,189:0x317DA6,
    190:0xB5C9D1,191:0xEBEEE3,192:0x357384,193:0x7EA2AD,194:0x77A8BA,195:0x497785,
    225:0x315565,226:0x829BA6,227:0x3A6877,229:0x273F50,230:0xE2EDF3,231:0xAFCEDB,
    232:0xBAC9D7,233:0x354B5D,234:0x19899C,235:0xB6CBD8,255:0x476474,256:0x112939,
    257:0x31879A,258:0x93BACC,259:0x405666,260:0x253C4B,261:0xDCEBF1,262:0x708EA0,
    263:0xDCE9EE,264:0x207185,265:0xD8E7EE,266:0xE6EEEA,276:0xC9DAE1
}
COLORS={}
def color_material(rgb):
    if rgb not in COLORS:
        mat=bpy.data.materials.new('OR %06X'%rgb)
        c=np.array([(rgb>>s)&255 for s in (16,8,0)])/255
        mat.diffuse_color=(*np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4),1.)
        mat.roughness=.43
        COLORS[rgb]=mat
    return COLORS[rgb]

def group(obj):
    if obj.name==STOOL:
        return -98
    p=obj.parent
    while p:
        if p.name.startswith('Group-16697342-'):
            g=int(p.name.split('-')[2])
            if g in {entry[0] for entry in OPTIONS.values()}:
                return g
        p=p.parent
    return None

def placement(angle):
    a=math.radians(angle)
    return Matrix(((-math.sin(a),math.cos(a),0,0),(-math.cos(a),-math.sin(a),0,0),
                   (0,0,1,0),(0,0,0,1)))

def status_marks(name,folder,center,horiz,up,w,h):
    # Abstract status strips only, no patient data or diagnostic interpretation.
    c=Vector(center);u=Vector(horiz).normalized()*w;v=Vector(up).normalized()*h
    points=[];faces=[];slots=[]
    def field(x,y,l,t,material):
        base=len(points)
        for a,b in ((x,y),(x+l,y),(x+l,y+t),(x,y+t)):
            points.append(c+u*a+v*b)
        faces.append((base,base+1,base+2,base+3))
        slots.append(material)
    field(-.438,.376,.265,.035,0)
    field(.242,.38,.147,.026,2)
    field(-.445,.306,.89,.009,1)
    for i in range(9):
        field(-.415+.061*i,-.177,.034,.084+.23*math.sin(.11+i*.38)**2,0 if i<6 else 1)
    for j in range(3):
        field(.222,.105-j*.121,.16,.025,0 if j==0 else 2)
        field(.17,.105-j*.121,.021,.026,1)
    field(-.45,-.28,.898,.012,1)
    for i in range(4):
        field(-.422+i*.22,-.393,.136,.028,1 if i!=0 else 0)
    mesh=bpy.data.meshes.new(name+' · status indicators')
    mesh.from_pydata(points,[],faces)
    for col in (0x5ADED9,0x2B6B83,0xBDEAEF):
        mesh.materials.append(color_material(col))
    for p,i in zip(mesh.polygons,slots):
        p.material_index=i
    ob=bpy.data.objects.new(mesh.name,mesh)
    ob['game_part']=name
    folder.objects.link(ob)

def import_room(src):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if 'FINISHED' not in bpy.ops.wm.fbx_import(filepath=str(src)):
        raise RuntimeError('FBX import failed')
    bpy.context.view_layer.update()
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    originals=list(scene.objects)
    materials={mat.name:i for i,mat in enumerate(bpy.data.materials)}
    for index,(name,(key,angle,ratio)) in enumerate(OPTIONS.items()):
        selected=[ob for ob in originals if ob.type=='MESH' and group(ob)==key]
        if not selected:
            raise RuntimeError('No meshes for '+name)
        folder=bpy.data.collections.new(name)
        scene.collection.children.link(folder)
        pos=Vector(((index%3-1)*1.8,(index//3)*1.9,0))
        folder['display_offset']=list(pos)
        meshes=[]
        for obj in selected:
            clone=obj.data.copy()
            transform=placement(angle)@obj.matrix_world
            clone.transform(transform)
            if transform.to_3x3().determinant()<0:
                clone.flip_normals()
            missing=0x7DABC3 if name=='orUltrasound' else 0x78A2B6
            for n,slot in enumerate(obj.material_slots):
                idx=materials[slot.material.name] if slot.material else -1
                rgb=SWATCHES.get(idx,missing)
                if name=='orStool' and idx in (147,148):
                    rgb=0x283F50 if idx==147 else 0x658192
                clone.materials[n]=color_material(rgb)
            if not clone.materials:
                clone.materials.append(color_material(missing))
            p=attr(clone.vertices,'co',3)
            meshes.append((obj.name,clone,p.min(0),p.max(0)))
        lo=np.min([row[2]for row in meshes],axis=0)
        hi=np.max([row[3]for row in meshes],axis=0)
        origin=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
        for label,mesh,_,_ in meshes:
            mesh.transform(Matrix.Translation(-origin))
            ob=bpy.data.objects.new(name+' '+label.split('-')[-1],mesh)
            ob['game_part']=name
            ob['source_object']=label
            folder.objects.link(ob)
            ob.location=pos
            mesh.calc_loop_triangles()
            n=len(mesh.loop_triangles)
            if n>180:
                mod=ob.modifiers.new('游戏版减面','DECIMATE')
                mod.ratio=max(85/n,ratio)
                mod.use_collapse_triangulate=True
        if name=='orUltrasound':
            status_marks(name,folder,pos+Vector((.0776,.3216,1.6258)),(1,-.0738,0),(0,0,1),.301,.222)
        if name=='orMobile':
            for cen in ((-.0757,-.1645,1.0564),(-.0757,-.1302,1.2611)):
                status_marks(name,folder,pos+Vector(cen),(1,0,0),(0,.1644,.9864),.13,.09)
    for ob in originals:
        bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)
    scene['source_file']=src.name
    scene['notes']='原始网格保留。编辑后使用 importOrDetails.py 导出游戏网格。集合的 display_offset 仅用于分开展示。'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='MATERIAL'
                view=space.region_3d
                view.view_location=(0,.915,.64)
                view.view_distance=5.9
                view.view_rotation=Vector((.46,-1,.47)).to_track_quat('Z','Y')
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(EDITABLE),compress=True)


def color_value(mat):
    if not mat:
        return 0x7C919C
    channels = np.clip(np.array(mat.diffuse_color[:3], dtype=float), 0, 1)
    rgb = np.rint(255*np.where(channels <= .0031308, channels*12.92,
                               1.055*channels**(1/2.4)-.055)).astype(int)
    return (int(rgb[0]) << 16) | (int(rgb[1]) << 8) | int(rgb[2])


def attr(seq, name, width, dtype=np.float32):
    a = np.empty(len(seq)*width, dtype=dtype)
    seq.foreach_get(name, a)
    return a.reshape((-1, width))


def batch(mesh,world):
    mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons), dtype=bool))
    mesh.set_sharp_from_angle(angle=math.radians(43))
    mesh.update()
    mesh.calc_loop_triangles()
    loops = attr(mesh.loop_triangles, 'loops', 3, np.int32)
    if not loops.size:
        raise ValueError('Empty mesh ' + mesh.name)
    # Retain the authored UV and normal at every corner, including sharp edges.
    ROTATION = np.array(((1.,0.,0.),(0.,0.,1.),(0.,1.,0.)))
    base = anchor = np.zeros(3)
    m = ROTATION @ world[:3, :3]
    p = attr(mesh.vertices, 'co', 3) @ m.T + ROTATION @ (world[:3, 3]-base) + anchor
    idx = attr(mesh.loops, 'vertex_index', 1, np.int32)[:, 0]
    normals = attr(mesh.corner_normals, 'vector', 3) @ np.linalg.inv(m)
    # The supplied FBX has a few collapsed corners around wheel assemblies.
    # Retain every authored split normal; synthesize a normal only where missing.
    missing = np.linalg.norm(normals, axis=1) < 1.e-16
    if np.any(missing):
        tri = p[idx[loops]]
        facen = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        if np.linalg.det(m) < 0:
            facen *= -1
        averages = np.zeros_like(p)
        for col in range(3):
            np.add.at(averages, idx[loops[:, col]], facen)
        normals[missing] = averages[idx[missing]]
        normals[np.linalg.norm(normals, axis=1) < 1.e-16] = (0., 1., 0.)
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1.e-16)
    corners = np.zeros((len(idx), 9), dtype='<f4')
    corners[:, :3] = p[idx]
    corners[:, 3:6] = normals
    if mesh.uv_layers.active:
        corners[:, 6:8] = attr(mesh.uv_layers.active.uv, 'vector', 2)
    colors = np.array([color_value(mat) for mat in mesh.materials] + [0x7C919C], dtype='<u4')
    mats = attr(mesh.loop_triangles, 'material_index', 1, np.int32).ravel()
    corners.view('<u4')[loops, 8] = colors[np.minimum(mats, len(colors)-1), None]
    if not np.isfinite(corners).all():
        raise ValueError('Non-finite mesh data for '+mesh.name)
    if np.linalg.det(m) < 0:
        loops = loops[:, [0, 2, 1]]
    # Merge only byte-identical corner records. Never weld adjacent parts.
    _, keep, inv = np.unique(corners.view('V36').ravel(), return_index=True, return_inverse=True)
    return corners[keep], inv.ravel()[loops]


def number(out, *args):
    out.write(struct.pack('<'+'i'*len(args), *args))



def export():
    output=io.BytesIO()
    number(output,0,len(OPTIONS))
    deps=bpy.context.evaluated_depsgraph_get()
    faces_total=0
    for name in OPTIONS:
        offsets=0
        verts=[]
        triangles=[]
        collection=bpy.data.collections[name]
        for ob in list(collection.objects):
            if ob.type!='MESH':
                continue
            active=ob.evaluated_get(deps)
            mesh=active.to_mesh()
            frame=np.array(active.matrix_world,dtype=float)
            frame[:3,3]-=np.array(collection['display_offset'])
            try:
                data,idx=batch(mesh,frame)
                verts.append(data)
                triangles.append(idx+offsets)
                offsets+=len(data)
            finally:
                active.to_mesh_clear()
        points=np.concatenate(verts).astype('<f4',copy=False)
        indices=np.concatenate(triangles).astype('<i4',copy=False)
        faces_total+=len(indices)
        print(name, len(points), 'verts',len(indices),'tris',
              points[:,:3].min(0).round(4),points[:,:3].max(0).round(4),flush=True)
        number(output,len(name))
        output.write(name.encode('ascii'))
        number(output,1,-1,0,len(points))
        output.write(points.tobytes())
        number(output,indices.size)
        output.write(indices.tobytes())
    print('Total triangles',faces_total,'Bytes',output.tell())
    DEST.write_bytes(output.getbuffer())


if __name__=='__main__':
    arguments=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if arguments:
        import_room(Path(arguments[0]).resolve())
    elif not bpy.data.filepath:
        raise RuntimeError('Provide the supplied operating room FBX or open the selected .blend')
    export()

