"""Hospital lobby photograph. Reads the static review scene. No blend is saved.
From Project: blender -b Models/手术间_审阅.blend -P Tools/cover11.py
"""
import bpy
import math
import sys
from pathlib import Path
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError('Use a dedicated background Blender process')
root = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
proof = '--proof' in sys.argv
if Path(bpy.data.filepath).name != '手术间_审阅.blend':
    raise RuntimeError('Open Models/手术间_审阅.blend first')

# The camera sees the original imported geometry in the original assembled pose.
for ob in scene.objects:
    if ob.type == 'LIGHT' or any(c.name.startswith('02 •') for c in ob.users_collection):
        ob.hide_render = True

cam = scene.camera
cam.location = (-.58, -3.5, 1.30)
target = Vector((0,-.15,1.81))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.sensor_fit = 'HORIZONTAL'
cam.data.sensor_width = 36
cam.data.lens = 30
cam.data.shift_x = -.214
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = (Vector((0,-.32,1.93))-cam.location).length
cam.data.dof.aperture_fstop = .55
cam.data.dof.aperture_blades = 9
scene.world.color = (.015,.024,.045)

# Dim overhead general illumination, preserving the surgical lamps and readouts.
for material in bpy.data.materials:
    if not material.node_tree:continue
    for shader in material.node_tree.nodes:
        if shader.type != 'BSDF_PRINCIPLED': continue
        for prefix, power in (('天花灯',.08),('LED',4.3),('显示器',.61)):
            if material.name.startswith(prefix):
                shader.inputs['Emission Strength'].default_value=power

def box(name, location, aim, watts, w, h, color, spread):
    light=bpy.data.lights.new(name,'AREA')
    light.shape='RECTANGLE'
    light.size=w
    light.size_y=h
    light.energy=watts
    light.color=color
    light.spread=math.radians(spread)
    ob=bpy.data.objects.new(name,light)
    scene.collection.objects.link(ob)
    ob.location=location
    ob.rotation_euler=(Vector(aim)-Vector(location)).to_track_quat('-Z','Y').to_euler()

box('Key',(-1.65,-1.58,3.16),(0,-.1,2),61,1.28,.67,(1,.85,.71),57)
box('Rim',(1.44,.61,2.93),(.07,-.21,1.98),70,1.35,.23,(.37,.77,1),59)
box('Strip',(-1.44,.72,2.05),(-.38,-.26,1.97),30,.26,1.63,(.3,.80,1),58)
box('Diffuser',(1.22,-2.17,1.62),(0,-.3,2.06),22,1.38,1.07,(.68,.84,1),71)
box('Bed',(.19,-.71,2.96),(-.19,-1.04,1.12),27,.70,.62,(.49,.81,1),32)
box('Window',(-3.89,1.34,3.2),(-3.65,.12,1.51),21,1.7,.4,(.25,.56,1),55)

# Graduated neutral density filter in front of the camera. It affects only
# primary camera rays and is never saved to the source scene or game meshes.
filter_mesh = bpy.data.meshes.new('Lens filter')
filter_mesh.from_pydata([(-1,-1,-.17),(1,-1,-.17),(1,1,-.17),(-1,1,-.17)],[],[(0,1,2,3)])
filter_ob = bpy.data.objects.new('Camera • graduated ND', filter_mesh)
scene.collection.objects.link(filter_ob)
filter_ob.parent = cam
filter_ob.visible_shadow = filter_ob.visible_diffuse = filter_ob.visible_glossy = False
filter_mat = bpy.data.materials.new('Graduated neutral density')
filter_mat.use_nodes = True
filter_mesh.materials.append(filter_mat)
nt = filter_mat.node_tree
nt.nodes.clear()
coords = nt.nodes.new('ShaderNodeTexCoord')
split = nt.nodes.new('ShaderNodeSeparateXYZ')
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.interpolation = 'EASE'
stops = ramp.color_ramp.elements
stops[0].position = .02
stops[0].color = (.11,.21,.32,1)
stops[1].position = .60
stops[1].color = (1,1,1,1)
stops.new(.31).color = (.27,.39,.50,1)
transmission = nt.nodes.new('ShaderNodeBsdfTransparent')
output = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(coords.outputs['Window'],split.inputs[0])
nt.links.new(split.outputs[0],ramp.inputs[0])
nt.links.new(ramp.outputs[0],transmission.inputs[0])
nt.links.new(transmission.outputs[0],output.inputs[0])

scene.render.engine='CYCLES'
scene.cycles.samples=3 if proof else 28
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=3
scene.cycles.sample_clamp_indirect=3.0
scene.cycles.use_denoising=True
scene.cycles.adaptive_threshold=.018
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.render.resolution_percentage=50 if proof else 100
scene.view_settings.exposure=-1.48
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.filepath=str(root / 'Assets' / 'Resources' / 'cover.png')
if '--gpu' in sys.argv:
    try:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='OPTIX'
        prefs.refresh_devices()
        for dev in prefs.devices:
            dev.use=dev.type=='OPTIX'
        if any(dev.use and dev.type=='OPTIX' for dev in prefs.devices):
            scene.cycles.device='GPU'
    except Exception as exc: print(exc,flush=True)
bpy.ops.render.render(write_still=True)
