"""Create the editable level from exactly the same floor manifest used by the Windows player.
Run in a fresh Blender background session with --factory-startup."""
from pathlib import Path
import json,sys,math
import bpy
from mathutils import Vector, Euler, Quaternion
sys.path.insert(0,str(Path(__file__).resolve().parent))
from collection import load_ward,ROOT
bpy.ops.wm.read_factory_settings(use_empty=True)
r=ROOT/'Assets/Resources'
plan=json.loads((r/'floorplan.json').read_text('utf8'))
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
lib=load_ward(r/'ward.bytes',{t['key'] for t in plan['parts']})
def group(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c
rooms={i:group(('%02d  '%(i+1))+room['name']) for i,room in enumerate(plan['rooms'])}
rooms[-1]=group('00  墙体与通道')
roof=group('09  吊顶与灯盘')
cams=group('10  机位与照明')
for p in plan['parts']:
    key=p['key']
    obj=lib[key].copy()
    coll=roof if key in ('roof','airCanopy') else rooms[p['i']]
    coll.objects.link(obj)
    obj.name=coll.name[:2]+'  '+key
    obj.location=(p['x'],p['z'],p['y'])
    obj.scale=(p['sx'],p['sz'],1)
    obj.rotation_euler=Euler((-math.radians(p['rx']),0,-math.radians(p['ry'])),'XYZ')
for obj in lib.values():bpy.data.objects.remove(obj,do_unlink=True)
roof.hide_viewport=roof.hide_render=True
def aim(obj,pos,target):
    obj.location=pos
    obj.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
center=(15.285,10.0975,.45)
def camera(name,pos,target,scale,lens=23):
    data=bpy.data.cameras.new(name)
    data.lens=lens
    cam=bpy.data.objects.new(name,data)
    cams.objects.link(cam)
    aim(cam,pos,target)
    if scale:
        data.type='ORTHO'
        data.ortho_scale=scale
    return cam
scene.camera=camera('01  楼层全景',(13.65,-4.5,41.65),center,36.4)
camera('02  平面布局',(15.285,10.0975,31),center,35.4)
camera('03  领取消毒衣',(12.98,3.75,1.71),(10.53,7.83,1.11),None)
camera('04  无菌室',(20.05,13.56,1.6),(17.94,18.5,1.17),None)
camera('05  手术室',(24.85,8.8,1.65),(26.38,5.5,1.51),None)
for j,r in enumerate(plan['rooms']):
    data=bpy.data.lights.new('面光','AREA');data.shape='DISK';data.energy=165;data.size=4.6
    obj=bpy.data.objects.new('Area %02d'%j,data);cams.objects.link(obj);obj.location=(r['x'],r['z'],3.31)
data=bpy.data.lights.new('柔光','SUN');data.energy=1.25;data.angle=.43
sun=bpy.data.objects.new('柔光',data);cams.objects.link(sun);sun.rotation_euler=(.27,-.31,-.21)
world=bpy.data.worlds.new('Ambient')
world.use_nodes=True
world.node_tree.nodes.get("Background").inputs[0].default_value=(.57,.657,.747,1)
scene.world=world
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.resolution_x=1960
scene.render.resolution_y=1280
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type!='VIEW_3D':continue
        view=a.spaces.active
        view.overlay.show_overlays=False
        view.region_3d.view_distance=30
        view.region_3d.view_location=center
        view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        view.region_3d.view_perspective='ORTHO'
        view.shading.type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
out=ROOT/'Models'
out.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'手术中心楼层.blend'),compress=True)
print('LEVEL',len(scene.objects),'OBJECTS',len(bpy.data.meshes),'MESHES',len(bpy.data.images),'IMAGES')
if '--preview' in sys.argv:
    scene.render.filepath=str(out/'楼层全景.png')
    bpy.ops.render.render(write_still=True)

