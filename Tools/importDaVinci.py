"""Blender 5.3 | Build the patient cart, surgeon console and imaging tower.

Run from the project with blender --background --factory-startup --python Tools/importDaVinci.py.
Source mesh names, object parenting and transforms are retained in the .blend.
Re-export an edited .blend with blender --background "Models/达芬奇机器人.blend"
--python Tools/importDaVinci.py -- --edited. The game uses 15 named draw meshes.
"""
import io
import struct
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

PROJECT = Path(__file__).resolve().parents[1]
SOURCE = PROJECT / 'Models' / '达芬奇机器人1.fbx'
EDITABLE = SOURCE.with_name('达芬奇机器人.blend')
DEST = PROJECT / 'Assets' / 'Resources' / 'daVinci.bytes'
# Unity front is -Z. The imported models face Blender -X.
ROTATION = np.array(((0, -1, 0), (0, 0, 1), (1, 0, 0)), dtype=float)
PIVOTS = {
    'davBase': (-.905398, 3.354, -.0016210675),
    'dvConsole': (-1.99429488, 1.52835, -.00230531208),
    'dvTower': (-1.97711790, 5.21670985, -.00280129910),
}
# Mechanical roots, coupling links and distal slides, ordered by Unity X.
ARMS = ((26, 27, 30), (31, 33, 32), (16, 18, 17), (21, 23, 22))
PARTS = ['davBase'] + [part+str(i) for i in range(4)
                       for part in ('dvUpper', 'dvLower', 'dvRail')] + ['dvConsole', 'dvTower']
# Shell, dark polymer, steel, control accents. The source has diffuse
# grey materials without textures. Each mapping preserves the original slots.
PALETTE = {
    '1': 0x334555, '2': 0xDDE8EF, '19 - Default': 0xCEDCE4,
    'Hrom': 0x94A8B6, 'Plastik': 0x304353, 'Metall.001': 0x8798A7,
    'Provod_belii': 0xC6D7E3, 'Rez': 0x223344,
    'Mat3d66-595163-23-119': 0x90ADBE,
    1: 0x9FB8C5, 3: 0x102939, 4: 0x263847, 7: 0xE2EDF4, 8: 0x21384A,
    10: 0x708A9C, 11: 0x118CD3, 12: 0xCCDBE3, 13: 0x243949, 14: 0xCA933A,
    15: 0x1A2C3C, 17: 0xE7EFF5, 18: 0xC9D9E4, 19: 0x475F74, 20: 0x0D2337,
    22: 0xDFEAF1, 23: 0x384E61, 24: 0x88AFAF, 25: 0x819BAC,
    26: 0x809CA9, 27: 0x314B62, 28: 0x97B2C0, 29: 0x122E42,
}
# Distinguish adjacent mechanical pieces which shared a single white material.
DETAIL = {149: 0x496576, 150: 0x9DB7C5, 151: 0x263A48, 152: 0x465F72,
          153: 0xE1ECF4, 154: 0xA7BECC, 155: 0xAEC4CF, 158: 0xBDCFDB,
          159: 0x375465, 161: 0x819CAC, 165: 0x16B4BC, 168: 0xABBFCB}
for group in ((169, 187, 222, 223), (171, 189, 220, 225)):
    DETAIL.update({i: 0xE5EFF5 for i in group})
for i in (172, 190, 205, 226):
    DETAIL[i] = 0xCFDFE9
for i in (181, 199, 212, 235, 180, 198, 208, 234):
    DETAIL[i] = 0x8DA8BB
for i in (185, 186, 203, 204, 206, 207, 239, 240):
    DETAIL[i] = 0xABBFCB
for i in (179, 197, 219, 233):
    DETAIL[i] = 0x27B9C1
for i in (175, 193, 215, 229):
    DETAIL[i] = 0xBDD0DC


def serial(name):
    return int(name.split('-')[2]) if '-4780639-' in name else -1


def part_for(obj):
    chain = []
    parent = obj.parent
    while parent:
        chain.append(serial(parent.name))
        parent = parent.parent
    if 1 in chain:
        return 'dvTower'
    if 2 in chain:
        return 'dvConsole'
    if 13 not in chain:
        raise ValueError('Unexpected FBX mesh ' + obj.name)
    for i, (root, joint, slide) in enumerate(ARMS):
        if root in chain:
            return ('dvRail' if slide in chain else 'dvLower' if joint in chain else 'dvUpper')+str(i)
    return 'davBase'


def linear(c):
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055)**2.4


def paint(material, packed):
    rgba = tuple(linear(((packed >> i) & 255)/255) for i in (16, 8, 0)) + (1.,)
    material.diffuse_color = rgba
    if material.node_tree:
        bsdf = next((n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf:
            bsdf.inputs['Base Color'].default_value = rgba
            bsdf.inputs['Roughness'].default_value = .36


def init_model():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if 'FINISHED' not in bpy.ops.wm.fbx_import(filepath=str(SOURCE)):
        raise RuntimeError('Could not read the supplied FBX')
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    for mat in list(bpy.data.materials):
        key = serial(mat.name) if '-4780639-' in mat.name else mat.name
        if key in PALETTE:
            paint(mat, PALETTE[key])
    folders = {}
    for name in PARTS:
        folder = bpy.data.collections.new(name)
        scene.collection.children.link(folder)
        folders[name] = folder
    special = {}
    for obj in list(scene.objects):
        if obj.type != 'MESH':
            continue
        ident = serial(obj.name)
        name = part_for(obj)
        obj['game_part'] = name
        obj['original_fbx'] = obj.name
        for parent in list(obj.users_collection):
            parent.objects.unlink(obj)
        folders[name].objects.link(obj)
        if ident in DETAIL and len(obj.material_slots) == 1:
            value = DETAIL[ident]
            if value not in special:
                mat = obj.material_slots[0].material.copy()
                mat.name = 'DV %06X' % value
                paint(mat, value)
                special[value] = mat
            slot = obj.material_slots[0]
            slot.link = 'OBJECT'
            slot.material = special[value]
    scene['game_coordinate_mapping'] = 'Unity X=-Blender Y, Y=Z, Z=X. Patient column at (0, 0, 1.315).'
    scene['source_fbx'] = SOURCE.name
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.overlay.show_extras = False
                space.overlay.show_relationship_lines = False
                space.shading.color_type = 'MATERIAL'
                view = space.region_3d
                view.view_location = (-1.48, 3.29, 1.05)
                view.view_distance = 5.8
                view.view_rotation = Vector((-.97, -.44, .48)).to_track_quat('Z', 'Y')
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(EDITABLE), compress=True)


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


def batch(obj, name):
    mesh = obj.data
    mesh.calc_loop_triangles()
    loops = attr(mesh.loop_triangles, 'loops', 3, np.int32)
    if not loops.size:
        raise ValueError('Empty mesh ' + obj.name)
    # Retain the authored UV and normal at every corner, including sharp edges.
    base = PIVOTS.get(name, PIVOTS['davBase'])
    anchor = np.zeros(3) if name in ('dvConsole', 'dvTower') else np.array([0., 0., 1.315])
    world = np.array(obj.matrix_world, dtype=float)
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
    colors = np.array([color_value(slot.material) for slot in obj.material_slots] + [0x7C919C], dtype='<u4')
    mats = attr(mesh.loop_triangles, 'material_index', 1, np.int32).ravel()
    corners.view('<u4')[loops, 8] = colors[np.minimum(mats, len(colors)-1), None]
    if not np.isfinite(corners).all():
        raise ValueError('Non-finite mesh data for '+obj.name)
    if np.linalg.det(m) < 0:
        loops = loops[:, [0, 2, 1]]
    # Merge only byte-identical corner records. Never weld adjacent parts.
    _, keep, inv = np.unique(corners.view('V36').ravel(), return_index=True, return_inverse=True)
    return corners[keep], inv.ravel()[loops]


def number(out, *args):
    out.write(struct.pack('<'+'i'*len(args), *args))


def export_game():
    pieces = {name: [] for name in PARTS}
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and obj.get('game_part') in pieces:
            pieces[obj['game_part']].append(obj)
    out = io.BytesIO()
    number(out, 0, len(pieces))
    for name, parts in pieces.items():
        if not parts:
            raise RuntimeError('Missing game mesh '+name)
        verts, faces, offset = [], [], 0
        for obj in sorted(parts, key=lambda ob: ob.name):
            v, f = batch(obj, name)
            faces.append(f+offset)
            verts.append(v)
            offset += len(v)
        data = np.concatenate(verts).astype('<f4', copy=False)
        index = np.concatenate(faces).astype('<i4', copy=False)
        print(name, len(parts), 'meshes', len(data), 'vertices', len(index), 'triangles',
              data[:, :3].min(0).round(5), data[:, :3].max(0).round(5), flush=True)
        key = name.encode()
        number(out, len(key))
        out.write(key)
        number(out, 1, -1, 0, len(data))
        out.write(data.tobytes())
        number(out, index.size)
        out.write(index.tobytes())
    DEST.write_bytes(out.getbuffer())
    print('Wrote', DEST, 'bytes', out.tell())


if __name__ == '__main__':
    if '--edited' not in sys.argv:
        init_model()
    export_game()

