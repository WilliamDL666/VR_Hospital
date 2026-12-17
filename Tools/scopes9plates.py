"""Additional real model render views. Run in a separate process:
blender -b Models/Scopes9.blend -P Tools/scopes9plates.py
The file itself is never saved by this preview script.
"""
import sys, bpy, math
from pathlib import Path
from mathutils import Euler,Vector,Matrix
if not bpy.app.background:raise RuntimeError("This script is for isolated background renders")
root=Path(__file__).resolve().parents[1]/'Models'/'InstrumentPlates'
if '--' in sys.argv:root=Path(sys.argv[sys.argv.index('--')+1])
root.mkdir(exist_ok=True,parents=True)
scene=bpy.context.scene
cam=scene.camera
scene.render.resolution_x=1600
scene.render.resolution_y=1000
scene.cycles.samples=18
scene.render.use_persistent_data=True
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.refresh_devices()
    for dev in prefs.devices:dev.use=dev.type=='OPTIX'
    if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
except Exception as e:print(e)
sheets={};orig={}
for g in bpy.data.collections:
    for o in g.objects:
        orig[o]=o.matrix_basis.copy()
        if g.name=='sc9Field' and not o.name.startswith('Woven'):o.hide_render=True
    if g.name=='sc9Field':continue
    sheets[g.name]=g
    g.hide_render=True
def at(k,x=0,y=0,z=0,rx=0,ry=0,rz=0,scale=1):
    key='sc9in%02d'%k if type(k)==int else 'sc9'+k
    g=sheets[key];g.hide_render=False
    shift=(0,0,0);factor=1
    if k==9:shift=(-.035,-.118,.025);factor=1.31
    elif k==15:shift=(-.023,.021,.0315)
    p=Matrix.Translation(Vector((x,y,z))*.001)@Euler(tuple(math.radians(r) for r in (rx,ry,rz)),'XYZ').to_matrix().to_4x4()@Matrix.Scale(scale/factor,4)@Matrix.Translation(-Vector(shift))
    for o in g.objects:o.matrix_world=p@orig[o]
def shot(name,width,x=0,y=0,z=0,angle=0):
    cam.data.ortho_scale=.001*width
    cam.rotation_euler=Euler((math.radians(angle),0,0),'XYZ')
    cam.location=cam.rotation_euler.to_matrix()@Vector((0,0,1.1))+Vector((x,y,z))*.001
    scene.render.filepath=str(root/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    for g in sheets.values():g.hide_render=True
for first in [1,5]:
    for i in range(4):at(first+i,0,136-100*i,25,0)
    shot('I%02d-I%02d_bodies'%(first,first+3),703)
    for i in range(4):at(first+i,258,31.5-i*21,11,[15,-19,28,-26][i])
    shot('I%02d-I%02d_tips'%(first,first+3),142,z=11,angle=8)
at(9,0,71,21,-14)
at('fitTube',-12,-1,19,8)
at('fitSeal',101,0,24,-20,-28)
at(10,0,-73,18,-10)
shot('B03_I09_I10',342,z=20,angle=8)
at(11,-135,0,16)
at(12,135,0,16)
shot('I11_I12',542,z=14,angle=7)
at(13,0,88,17)
at(14,0,-80,17)
shot('I13_I14',586,z=17,angle=12)
at("Camera",2,211,46,90,0,-90)
shot('A10_controls',238,z=40,angle=3)
at(15,0,0,32)
shot('I15',746,x=34,y=31,z=20,angle=9)


