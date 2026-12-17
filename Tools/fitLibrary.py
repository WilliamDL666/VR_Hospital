from pathlib import Path
import bpy,sys
from mathutils import Quaternion
tool=Path(__file__).resolve().parent
sys.path.insert(0,str(tool))
from collection import load_ward
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
parts=load_ward(tool.parent/"Assets/Resources/installation.bytes")
for i,(key,x,y) in enumerate([("fitTube",-.14,.136),("fitCore",-.14,0),("fitScope",-.14,-.136),("fitSeal",.135,.136),("fitBridge",.135,0),("fitCover",.135,-.136)]):
    item=parts[key]
    item.location=(x,y,.061)
    item.name=['01  套管','02  闭孔器','03  模拟内窥镜','04  密封组件','05  臂连接环','06  尖端保护器'][i]
    item['说明']='游戏示意模型，不对应厂商工程图'
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='MILLIMETERS'
for space in bpy.context.screen.areas:
    if space.type=='VIEW_3D':
        view=space.spaces.active
        view.clip_start=.0002
        view.region_3d.view_distance=.72
        view.region_3d.view_location=(-.04,0,.04)
        view.region_3d.view_rotation=Quaternion((.934,.35,0,0))
        view.region_3d.view_perspective='ORTHO'
        view.overlay.show_overlays=False
        view.shading.type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(tool.parent/'Models/安装部件.blend'),compress=True)
