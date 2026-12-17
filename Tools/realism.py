# Blender 5.x: smooth-by-angle normals and baked ambient occlusion for the model libraries.
#
# Reads  ../Assets/Resources/<library>.bytes   (never modified)
# Writes ../Assets/Resources/<library>Shade.bytes
#
# Run from the Tools folder:
#     blender --background --factory-startup --python realism.py -- ward stock9
# or, inside a running Blender (for example through MCP for Blender):
#     LIBS=["ward"]; exec(open(r".../Tools/realism.py",encoding="utf-8").read())
#
# Sidecar layout, little endian:
#     int32 magic 0x39444853 ("SHD9"), int32 groups
#     per group: int32 nameBytes, name, int32 surfaces
#     per surface: int32 vertices, then per vertex: uint8 occlusion, int16 x2 octahedral normal
# Vertex order and counts match the source library, so the loader can zip them together.
import bpy, math, os, struct, sys, time
import numpy as np
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(globals().get("__file__", ""))) if "__file__" in globals() else globals().get("HERE", ".")
RES = globals().get("RES") or os.path.normpath(os.path.join(HERE, "..", "Assets", "Resources"))
ALL = ["ward", "installation", "daVinci", "orDetails", "people9", "scopes9", "vision9", "stock9"]
SMOOTH_ANGLE = math.radians(38)      # creases sharper than this stay sharp
AO_REACH = .7                        # metres
AO_RAYS = 20
KEEP = globals().get("KEEP", ())     # group names to leave in the scene for inspection
VERT = np.dtype([("p", "<f4", 3), ("n", "<f4", 3), ("uv", "<f4", 2), ("c", "<i4")])
# Skinned or posed pieces keep their authored normals; their occlusion changes as they move.
AUTHORED = ("rn9", "posture", "thigh", "shin", "hand", "glove")
# Room shells: big wall and floor quads cannot carry per-vertex occlusion.
SHELLS = ("wards", "stock", "entry", "roof", "deck", "sterile", "base", "changeShell", "intakeShell", "airCanopy", "st9Room")


def read_library(path):
    d = open(path, "rb").read()
    o = 0

    def i32():
        nonlocal o
        v = struct.unpack_from("<i", d, o)[0]
        o += 4
        return v
    for _ in range(i32()):
        size = i32()
        o += size
    groups = []
    for _ in range(i32()):
        n = i32()
        name = d[o:o + n].decode("utf-8")
        o += n
        surfaces = []
        for _ in range(i32()):
            tx, alpha, nv = i32(), i32(), i32()
            v = np.frombuffer(d, VERT, nv, o)
            o += nv * 36
            ni = i32()
            idx = np.frombuffer(d, "<i4", ni, o)
            o += ni * 4
            surfaces.append((tx, alpha, v, idx))
        groups.append((name, surfaces))
    return groups


def swap(a):  # Unity is left-handed Y-up, Blender right-handed Z-up: a mirror, so winding stays valid.
    return np.ascontiguousarray(a[:, [0, 2, 1]], dtype=np.float32)


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-12)


def build_mesh(name, co, tris):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(co))
    me.vertices.foreach_set("co", co.ravel())
    me.loops.add(tris.size)
    me.loops.foreach_set("vertex_index", tris.ravel())
    me.polygons.add(len(tris))
    me.polygons.foreach_set("loop_start", np.arange(0, tris.size, 3, dtype=np.int32))
    me.polygons.foreach_set("loop_total", np.full(len(tris), 3, dtype=np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(tris), dtype=bool))
    me.update(calc_edges=True)
    return me


def blender_normals(name, co, tris, keep):
    """Weld, let Blender split normals at creases, return one normal per triangle corner."""
    me = build_mesh(name, co, tris)
    me.set_sharp_from_angle(angle=SMOOTH_ANGLE)
    me.update()
    out = np.empty(tris.size * 3, dtype=np.float32)
    me.corner_normals.foreach_get("vector", out)
    if keep:
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
    else:
        bpy.data.meshes.remove(me)
    return out.reshape(-1, 3)


def hemisphere(count):
    k = np.arange(count) + .5
    r = np.sqrt(k / count)
    t = k * 2.399963
    return np.stack([r * np.cos(t), r * np.sin(t), np.sqrt(1 - r * r)], 1)


def occlusion(bvh, points, normals):
    """Cosine weighted, distance faded. One entry per distinct point and normal."""
    key = np.concatenate([np.round(points * 2000), np.round(normals * 24)], 1).astype(np.int64)
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    p, n = points[first].astype(np.float64), normals[first].astype(np.float64)
    up = np.where(np.abs(n[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]])
    t = unit(np.cross(up, n))
    b = np.cross(n, t)
    rays = hemisphere(AO_RAYS)
    origin = (p + n * .003).tolist()
    result = np.empty(len(p), dtype=np.float32)
    cast = bvh.ray_cast
    for i in range(len(p)):
        d = rays[:, 0:1] * t[i] + rays[:, 1:2] * b[i] + rays[:, 2:3] * n[i]
        s = 0.
        o = origin[i]
        for v in d.tolist():
            hit = cast(o, v, AO_REACH)
            if hit[3] is not None:
                s += 1 - hit[3] / AO_REACH
        result[i] = 1 - s / AO_RAYS
    return result[inverse.ravel()]


def octahedral(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-12)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    low = n[:, 2] < 0
    fx = (1 - np.abs(y)) * np.where(x >= 0, 1, -1)
    fy = (1 - np.abs(x)) * np.where(y >= 0, 1, -1)
    x[low], y[low] = fx[low], fy[low]
    return np.round(np.stack([x, y], 1) * 32767).astype("<i2")


def process_group(name, surfaces, stats):
    authored = name.startswith(AUTHORED)
    shell = name in SHELLS
    weld = []
    offset = 0
    co_all, tri_all = [], []
    for s, (tx, alpha, v, idx) in enumerate(surfaces):
        p = swap(v["p"])
        uniq, inverse = np.unique(np.round(p * 20000).astype(np.int64), axis=0, return_inverse=True)
        inverse = inverse.ravel()
        tri = inverse[idx].reshape(-1, 3)
        good = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
        co = (uniq / 20000).astype(np.float32)
        weld.append((p, swap(v["n"]), idx.reshape(-1, 3), tri, good, co, alpha))
        if alpha == 0:  # transparent sheets (glass, labels with cut-outs) do not occlude
            co_all.append(co)
            tri_all.append(tri[good] + offset)
            offset += len(co)
    bvh = None
    if co_all and not authored:
        verts = np.concatenate(co_all)
        tris = np.concatenate(tri_all)
        low = verts[:, 2].min()
        if not shell and abs(low) < .06:  # stands on the floor: let the floor shade its underside
            lo, hi = verts.min(0) - 1.5, verts.max(0) + 1.5
            base = len(verts)
            verts = np.concatenate([verts, [[lo[0], lo[1], 0], [hi[0], lo[1], 0], [hi[0], hi[1], 0], [lo[0], hi[1], 0]]])
            tris = np.concatenate([tris, [[base, base + 1, base + 2], [base, base + 2, base + 3]]])
        bvh = BVHTree.FromPolygons(verts.tolist(), tris.tolist(), all_triangles=True)
    out = []
    for s, (p, n0, tri_orig, tri, good, co, alpha) in enumerate(weld):
        n0 = unit(n0)
        normal = n0.copy()
        if not authored and good.any():
            corner = blender_normals("%s.%d" % (name, s), co, tri[good], name in KEEP).reshape(-1, 3, 3)
            a, b, c = (p[tri_orig[good][:, k]] for k in range(3))
            face = unit(np.cross(b - a, c - a))
            acc = np.zeros_like(n0)
            flat = np.ones(len(n0), dtype=bool)
            for k in range(3):
                vi = tri_orig[good][:, k]
                np.add.at(acc, vi, corner[:, k])
                # A vertex whose authored normal leaves its face plane was already smoothed by hand.
                np.logical_and.at(flat, vi, np.abs((n0[vi] * face).sum(1)) > .9995)
            length = np.linalg.norm(acc, axis=1)
            # Blender uses the winding, the file may be double sided: follow the authored side.
            acc *= np.where((acc * n0).sum(1) < 0, -1, 1)[:, None]
            use = flat & (length > 1e-6)
            normal[use] = unit(acc[use])
            stats[0] += int((use & ((normal * n0).sum(1) < .9999)).sum())
        ao = np.ones(len(p), dtype=np.float32)
        if bvh is not None:
            ao = occlusion(bvh, p, normal)
            # Fade occlusion out on vertices that only belong to large faces.
            edge = np.zeros(len(p), dtype=np.float32)
            a, b, c = (p[tri_orig[:, k]] for k in range(3))
            longest = np.maximum(np.maximum(np.linalg.norm(a - b, axis=1), np.linalg.norm(b - c, axis=1)), np.linalg.norm(c - a, axis=1))
            for k in range(3):
                np.maximum.at(edge, tri_orig[:, k], longest)
            ao = 1 - (1 - ao) * (1 - np.clip((edge - .35) / .65, 0, 1))
        stats[1] += len(p)
        unity = normal[:, [0, 2, 1]]
        out.append((np.round(np.clip(ao, 0, 1) * 255).astype(np.uint8), octahedral(unity)))
    return out


def process_library(lib):
    start = time.time()
    groups = read_library(os.path.join(RES, lib + ".bytes"))
    stats = [0, 0]
    blob = [struct.pack("<ii", 0x39444853, len(groups))]
    for name, surfaces in groups:
        raw = name.encode("utf-8")
        blob.append(struct.pack("<i", len(raw)) + raw + struct.pack("<i", len(surfaces)))
        for ao, oct16 in process_group(name, surfaces, stats):
            rec = np.empty(len(ao), dtype=np.dtype([("a", "u1"), ("n", "<i2", 2)]))
            rec["a"], rec["n"] = ao, oct16
            blob.append(struct.pack("<i", len(ao)) + rec.tobytes())
    data = b"".join(blob)
    open(os.path.join(RES, lib + "Shade.bytes"), "wb").write(data)
    print("SHADE %s groups=%d vertices=%d smoothed=%d bytes=%d seconds=%.0f" % (lib, len(groups), stats[1], stats[0], len(data), time.time() - start))


if "LIBS" in globals():
    todo = LIBS
elif "--" in sys.argv:
    todo = sys.argv[sys.argv.index("--") + 1:] or ALL
else:
    todo = ALL
for lib in todo:
    process_library(lib)
