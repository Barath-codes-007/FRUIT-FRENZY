"""
FRUIT FRENZY — Blender 5.3.1 Headless Fruit Library Builder
Creates 14 sculpted original botanical fruits (whole + cleanly sliced Left/Right halves
with UV-mapped interior cross-sections) + 5 special fruit variants.
Saves BlenderAssets/blend/FruitFrenzy_Fruits.blend and exports Unity 6 FBX assets.
"""

import os
import math
import json
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

TEX_DIR = r"D:\Documents\projects\fuits\BlenderAssets\textures"
BLEND_OUT = r"D:\Documents\projects\fuits\BlenderAssets\blend\FruitFrenzy_Fruits.blend"
FBX_OUT = r"D:\Documents\projects\fuits\FruitFrenzyUnity\Assets\Art\Models\Fruits"
REPORT_OUT = r"D:\Documents\projects\fuits\BlenderAssets\reviews\fruits_build_report.json"

os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
os.makedirs(FBX_OUT, exist_ok=True)
os.makedirs(os.path.dirname(REPORT_OUT), exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0


def load_image(filename, colorspace='sRGB'):
    path = os.path.join(TEX_DIR, filename)
    if not os.path.exists(path):
        return None
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = colorspace
    return img


def make_pbr_mat(name, base_tex, normal_tex=None, mask_tex=None, tint=(1, 1, 1, 1), roughness=0.45, metallic=0.0, coat=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if base_tex:
        img = load_image(base_tex, 'sRGB')
        if img:
            t = nt.nodes.new("ShaderNodeTexImage")
            t.image = img
            nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            bsdf.inputs["Base Color"].default_value = tint
    else:
        bsdf.inputs["Base Color"].default_value = tint

    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat

    if normal_tex:
        img_n = load_image(normal_tex, 'Non-Color')
        if img_n:
            tn = nt.nodes.new("ShaderNodeTexImage")
            tn.image = img_n
            nm = nt.nodes.new("ShaderNodeNormalMap")
            nm.inputs["Strength"].default_value = 0.75
            nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
            nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])

    if mask_tex:
        img_m = load_image(mask_tex, 'Non-Color')
        if img_m:
            tm = nt.nodes.new("ShaderNodeTexImage")
            tm.image = img_m
            sep = nt.nodes.new("ShaderNodeSeparateColor")
            nt.links.new(tm.outputs["Color"], sep.inputs["Color"])
            nt.links.new(sep.outputs["Red"], bsdf.inputs["Metallic"])
            inv = nt.nodes.new("ShaderNodeMath")
            inv.operation = 'SUBTRACT'
            inv.inputs[0].default_value = 1.0
            nt.links.new(tm.outputs["Alpha"], inv.inputs[1])
            nt.links.new(inv.outputs["Value"], bsdf.inputs["Roughness"])

    return mat


def mat_fruit_skin(fruit):
    return make_pbr_mat(f"M_{fruit}_Skin", f"T_{fruit}_Skin_BaseMap.png", f"T_{fruit}_Skin_Normal.png", f"T_{fruit}_Skin_Mask.png", coat=0.25)


def mat_fruit_inside(fruit):
    return make_pbr_mat(f"M_{fruit}_Inside", f"T_{fruit}_Inside_BaseMap.png", f"T_{fruit}_Inside_Normal.png", f"T_{fruit}_Inside_Mask.png", coat=0.55)


def mat_leaf():
    return make_pbr_mat("M_Leaf", "T_Leaf_BaseMap.png", "T_Leaf_Normal.png", "T_Leaf_Mask.png")


def mat_stem():
    return make_pbr_mat("M_Wood_Cedar", "T_Wood_Cedar_BaseMap.png", "T_Wood_Cedar_Normal.png", "T_Wood_Cedar_Mask.png")


def smooth_shade(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def assign_spherical_uv(bm, scale_x=1.0, scale_y=1.0):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            v = loop.vert.co.normalized()
            u = 0.5 + math.atan2(v.y, v.x) / (2.0 * math.pi)
            vv = 0.5 + math.asin(max(-1.0, min(1.0, v.z))) / math.pi
            loop[uv_layer].uv = (u * scale_x, vv * scale_y)


def create_mesh_obj(name, bm, mat, col):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    smooth_shade(obj)
    col.objects.link(obj)
    return obj


def make_uv_sphere_bm(segs=24, rings=16, radius=0.45):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    return bm


def make_stem_bm(height=0.20, rad_b=0.032, rad_t=0.022, bend=0.07, z_start=0.35):
    bm = bmesh.new()
    rings = 5
    segs = 8
    verts_rings = []
    for i in range(rings + 1):
        t = i / rings
        r = rad_b * (1 - t) + rad_t * t
        x = bend * (t * t)
        z = z_start + height * t
        ring = []
        for s in range(segs):
            a = s * 2.0 * math.pi / segs
            ring.append(bm.verts.new((x + math.cos(a) * r, math.sin(a) * r, z)))
        verts_rings.append(ring)
    for i in range(rings):
        for s in range(segs):
            s2 = (s + 1) % segs
            bm.faces.new([verts_rings[i][s], verts_rings[i][s2], verts_rings[i + 1][s2], verts_rings[i + 1][s]])
    bm.faces.new(verts_rings[0][::-1])
    bm.faces.new(verts_rings[-1])
    assign_spherical_uv(bm)
    return bm


def make_leaf_bm(length=0.24, width=0.11, arch=0.05, origin=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new()
    pts = [
        (0.0, 0.0, 0.0),
        (length * 0.35, -width * 0.48, arch * 0.6),
        (length * 0.35, width * 0.48, arch * 0.6),
        (length * 0.72, -width * 0.36, arch * 0.4),
        (length * 0.72, width * 0.36, arch * 0.4),
        (length, 0.0, -arch * 0.5),
    ]
    mat_t = Matrix.Translation(Vector(origin)) @ Euler(rot, 'XYZ').to_matrix().to_4x4()
    vs = [bm.verts.new(mat_t @ Vector(p)) for p in pts]
    bm.faces.new([vs[0], vs[1], vs[2]])
    bm.faces.new([vs[1], vs[3], vs[4], vs[2]])
    bm.faces.new([vs[3], vs[5], vs[4]])
    # Give slight thickness via solidify-like extrusion so no paper-thin backfaces
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.014)
    assign_spherical_uv(bm)
    return bm


def join_objects(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    res = bpy.context.view_layer.objects.active
    res.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return res


def build_body_deformed(fn, segs=24, rings=16, radius=0.45):
    bm = make_uv_sphere_bm(segs, rings, radius)
    for v in bm.verts:
        v.co = fn(v.co)
    assign_spherical_uv(bm)
    return bm


def build_fruit_whole(fruit, col):
    extras = []
    if fruit == "Apple":
        def deform(p):
            r_xy = math.hypot(p.x, p.y)
            t = p.z / 0.45
            dimple_top = -0.14 * math.exp(-((r_xy / 0.19) ** 2)) if t > 0.35 else 0.0
            dimple_bot = 0.08 * math.exp(-((r_xy / 0.17) ** 2)) if t < -0.35 else 0.0
            taper = 1.0 + 0.12 * t - 0.06 * (t * t)
            lobe = 1.0 + 0.025 * math.cos(5.0 * math.atan2(p.y, p.x))
            return Vector((p.x * taper * lobe * 1.04, p.y * taper * lobe * 1.04, p.z * 0.96 + dimple_top + dimple_bot))
        body_bm = build_body_deformed(deform, 24, 16)
        extras.append(create_mesh_obj(f"{fruit}_Stem", make_stem_bm(0.22, 0.028, 0.02, 0.08, 0.30), mat_stem(), col))
        extras.append(create_mesh_obj(f"{fruit}_Leaf", make_leaf_bm(0.25, 0.12, 0.05, (0.02, 0.0, 0.42), (0.25, -0.35, 0.35)), mat_leaf(), col))

    elif fruit == "Watermelon":
        def deform(p):
            rib = 1.0 + 0.018 * math.cos(10.0 * math.atan2(p.y, p.x))
            return Vector((p.x * 1.06 * rib, p.y * 1.06 * rib, p.z * 1.30))
        body_bm = build_body_deformed(deform, 26, 18, 0.48)
        extras.append(create_mesh_obj(f"{fruit}_Stem", make_stem_bm(0.12, 0.032, 0.022, 0.06, 0.59), mat_stem(), col))

    elif fruit == "Orange":
        def deform(p):
            dimple = 1.0 + 0.012 * math.cos(10.0 * math.atan2(p.y, p.x))
            return Vector((p.x * 1.04 * dimple, p.y * 1.04 * dimple, p.z * 0.95))
        body_bm = build_body_deformed(deform, 24, 16, 0.43)
        extras.append(create_mesh_obj(f"{fruit}_Leaf", make_leaf_bm(0.20, 0.10, 0.04, (0.0, 0.0, 0.40), (0.2, -0.25, 0.5)), mat_leaf(), col))

    elif fruit == "Pineapple":
        def deform(p):
            t = p.z / 0.45
            bulge = 1.0 + 0.08 * (1.0 - t * t) - 0.14 * max(0.0, t)
            return Vector((p.x * bulge * 0.92, p.y * bulge * 0.92, p.z * 1.24))
        body_bm = build_body_deformed(deform, 24, 16, 0.45)
        for tier, count, length, tilt in [(0, 8, 0.36, 0.55), (1, 6, 0.42, 0.25)]:
            for i in range(count):
                a = i * (2 * math.pi / count) + tier * 0.35
                lf = make_leaf_bm(length, 0.11, 0.09, (0, 0, 0.50 + tier * 0.04), (0.0, -1.15 + tilt, a))
                extras.append(create_mesh_obj(f"{fruit}_Crown_{tier}_{i}", lf, mat_leaf(), col))

    elif fruit == "Banana":
        bm = bmesh.new()
        steps = 16
        segs = 10
        rings = []
        for i in range(steps + 1):
            t = i / steps
            ang = (t - 0.5) * 1.55
            cx = (t - 0.5) * 0.96
            cz = (math.cos(ang) - 0.82) * 0.95
            r_scale = math.sin(t * math.pi) ** 0.55 * 0.145 + 0.032
            ring = []
            for s in range(segs):
                a = s * 2 * math.pi / segs
                ridge = 1.0 + 0.09 * math.cos(5 * a)
                py = math.sin(a) * r_scale * ridge
                pz = cz + math.cos(a) * r_scale * ridge
                px = cx
                ring.append(bm.verts.new((px, py, pz)))
            rings.append(ring)
        for i in range(steps):
            for s in range(segs):
                s2 = (s + 1) % segs
                bm.faces.new([rings[i][s], rings[i][s2], rings[i + 1][s2], rings[i + 1][s]])
        bm.faces.new(rings[0][::-1])
        bm.faces.new(rings[-1])
        assign_spherical_uv(bm)
        body_bm = bm

    elif fruit == "Strawberry":
        def deform(p):
            t = (p.z + 0.42) / 0.84
            rad = 0.25 + 0.85 * (t ** 0.65) * (1.0 - 0.18 * max(0.0, t - 0.72) / 0.28)
            return Vector((p.x * rad * 1.02, p.y * rad * 1.02, p.z * 1.08))
        body_bm = build_body_deformed(deform, 22, 14, 0.42)
        for i in range(6):
            a = i * (2 * math.pi / 6)
            extras.append(create_mesh_obj(f"{fruit}_Calyx_{i}", make_leaf_bm(0.22, 0.09, 0.03, (0, 0, 0.41), (0.0, 0.22, a)), mat_leaf(), col))

    elif fruit == "Coconut":
        def deform(p):
            lobe = 1.0 + 0.035 * math.cos(3.0 * math.atan2(p.y, p.x))
            return Vector((p.x * lobe, p.y * lobe, p.z * 1.08))
        body_bm = build_body_deformed(deform, 22, 16, 0.46)

    elif fruit == "Mango":
        def deform(p):
            t = p.z / 0.44
            curve = 0.09 * math.sin(t * math.pi * 0.85)
            beak = -0.08 * max(0.0, -t)
            return Vector((p.x * 0.96 + curve + beak, p.y * 0.80, p.z * 1.18))
        body_bm = build_body_deformed(deform, 24, 16, 0.44)
        extras.append(create_mesh_obj(f"{fruit}_Stem", make_stem_bm(0.14, 0.025, 0.018, 0.04, 0.46), mat_stem(), col))

    elif fruit == "Grapes":
        bm = bmesh.new()
        berry_pos = [
            (0, 0, 0.24), (-0.16, 0.08, 0.22), (0.16, 0.08, 0.22), (0, -0.17, 0.22), (-0.12, -0.12, 0.20), (0.12, -0.12, 0.20),
            (-0.11, 0.06, 0.03), (0.11, 0.06, 0.03), (0.0, -0.14, 0.03), (-0.16, -0.05, 0.0), (0.16, -0.05, 0.0), (0, 0.14, 0.02),
            (-0.09, 0.0, -0.16), (0.09, 0.0, -0.16), (0.0, 0.09, -0.18), (0.0, 0.0, -0.34),
        ]
        for bp in berry_pos:
            bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=0.145, matrix=Matrix.Translation(Vector(bp)))
        assign_spherical_uv(bm)
        body_bm = bm
        extras.append(create_mesh_obj(f"{fruit}_Stem", make_stem_bm(0.24, 0.028, 0.02, 0.06, 0.30), mat_stem(), col))
        extras.append(create_mesh_obj(f"{fruit}_Leaf", make_leaf_bm(0.28, 0.14, 0.05, (0.02, 0.0, 0.42), (0.18, -0.3, 0.2)), mat_leaf(), col))

    elif fruit == "Kiwi":
        def deform(p):
            return Vector((p.x * 0.90, p.y * 0.90, p.z * 1.16))
        body_bm = build_body_deformed(deform, 22, 14, 0.39)

    elif fruit == "Lemon":
        def deform(p):
            t = abs(p.z) / 0.42
            tip = 1.0 - 0.35 * (t ** 3)
            stretch = 1.0 + 0.24 * (t ** 4)
            return Vector((p.x * 0.86 * tip, p.y * 0.86 * tip, p.z * 1.24 * stretch))
        body_bm = build_body_deformed(deform, 22, 16, 0.42)

    elif fruit == "DragonFruit":
        def deform(p):
            return Vector((p.x * 0.92, p.y * 0.92, p.z * 1.22))
        body_bm = build_body_deformed(deform, 24, 16, 0.46)
        for ring_z, count, tilt in [(-0.22, 4, 0.8), (0.05, 5, 0.55), (0.34, 4, 0.2)]:
            for i in range(count):
                a = i * (2 * math.pi / count) + ring_z * 1.2
                ox = math.cos(a) * 0.36
                oy = math.sin(a) * 0.36
                lf = make_leaf_bm(0.28, 0.10, 0.06, (ox, oy, ring_z), (0.0, -tilt - 0.3, a))
                extras.append(create_mesh_obj(f"{fruit}_Bract_{ring_z:.2f}_{i}", lf, mat_leaf(), col))

    elif fruit == "Peach":
        def deform(p):
            ang = math.atan2(p.y, p.x)
            crease = -0.055 * math.exp(-((ang / 0.24) ** 2))
            return Vector((p.x * (1.03 + crease), p.y * (1.0 + crease), p.z * 0.98))
        body_bm = build_body_deformed(deform, 24, 16, 0.43)
        extras.append(create_mesh_obj(f"{fruit}_Leaf", make_leaf_bm(0.24, 0.11, 0.04, (0.0, 0.0, 0.40), (0.15, -0.35, 0.3)), mat_leaf(), col))

    elif fruit == "Cherry":
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=0.23, matrix=Matrix.Translation(Vector((-0.20, 0.0, -0.14))))
        bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=0.23, matrix=Matrix.Translation(Vector((0.20, 0.0, -0.14))))
        assign_spherical_uv(bm)
        body_bm = bm
        extras.append(create_mesh_obj(f"{fruit}_StemL", make_stem_bm(0.56, 0.022, 0.018, 0.19, 0.02), mat_leaf(), col))
        st_r = create_mesh_obj(f"{fruit}_StemR", make_stem_bm(0.56, 0.022, 0.018, -0.19, 0.02), mat_leaf(), col)
        st_r.location.x = 0.0
        st_r.rotation_euler.z = math.pi
        extras.append(st_r)
        extras.append(create_mesh_obj(f"{fruit}_Leaf", make_leaf_bm(0.24, 0.11, 0.04, (0.0, 0.0, 0.56), (0.2, -0.25, 0.4)), mat_leaf(), col))
    else:
        body_bm = make_uv_sphere_bm(20, 14, 0.42)
        assign_spherical_uv(body_bm)

    body_obj = create_mesh_obj(f"Fruit_{fruit}_Body", body_bm, mat_fruit_skin(fruit), col)
    whole_obj = join_objects([body_obj] + extras, f"Fruit_{fruit}_Whole")
    return whole_obj


def make_sliced_half(whole_obj, fruit, side, col):
    """Bisects whole fruit mesh along X=0 plane and caps with planar-UV interior material."""
    copy_mesh = whole_obj.data.copy()
    obj = bpy.data.objects.new(f"Fruit_{fruit}_Half{side}", copy_mesh)
    col.objects.link(obj)
    # Ensure inside material is slot 1
    inside_mat = mat_fruit_inside(fruit)
    if inside_mat.name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(inside_mat)
    inside_slot = [i for i, m in enumerate(obj.data.materials) if m and m.name == inside_mat.name][0]

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    clear_outer = (side == "L")
    clear_inner = (side == "R")
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    res = bmesh.ops.bisect_plane(
        bm,
        geom=geom,
        plane_co=(0.0, 0.0, 0.0),
        plane_no=(1.0, 0.0, 0.0),
        clear_outer=clear_outer,
        clear_inner=clear_inner,
        dist=1e-4,
    )
    cut_edges = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    if cut_edges:
        filled = bmesh.ops.holes_fill(bm, edges=cut_edges, sides=0)
        cap_faces = [f for f in filled.get("faces", [])]
        if cap_faces:
            # Compute bounding box of cut face for crisp planar UV mapping
            ys = [v.co.y for f in cap_faces for v in f.verts]
            zs = [v.co.z for f in cap_faces for v in f.verts]
            ymin, ymax = min(ys), max(ys)
            zmin, zmax = min(zs), max(zs)
            span = max(ymax - ymin, zmax - zmin, 1e-4)
            cy = (ymin + ymax) * 0.5
            cz = (zmin + zmax) * 0.5
            uv_layer = bm.loops.layers.uv.verify()
            for f in cap_faces:
                f.material_index = inside_slot
                f.smooth = False
                for loop in f.loops:
                    u = 0.5 + (loop.vert.co.y - cy) / span
                    v = 0.5 + (loop.vert.co.z - cz) / span
                    loop[uv_layer].uv = (u, v)

    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    # Clean origin & slight visual offset? Keep centered at origin for exact Unity spawn alignment!
    return obj


def build_special_fruits(col):
    objs = []
    specs = [
        ("Golden", "T_Special_Golden", 0.44, "crown"),
        ("Frozen", "T_Special_Frozen", 0.43, "crystals"),
        ("Rainbow", "T_Special_Rainbow", 0.44, "star_ring"),
        ("Giant", "T_Watermelon_Skin", 0.68, "armor_band"),
        ("Mystery", "T_Special_Mystery", 0.44, "halo"),
    ]
    for name, tex, rad, accent in specs:
        bm = make_uv_sphere_bm(24, 16, rad)
        assign_spherical_uv(bm)
        mat = make_pbr_mat(f"M_Special_{name}", f"{tex}_BaseMap.png", f"{tex}_Normal.png", f"{tex}_Mask.png", coat=0.75)
        body = create_mesh_obj(f"Special_{name}_Body", bm, mat, col)
        parts = [body]
        gold_mat = make_pbr_mat("M_Metal_Brass", "T_Metal_Brass_BaseMap.png", "T_Metal_Brass_Normal.png", "T_Metal_Brass_Mask.png")
        ice_mat = make_pbr_mat("M_Special_Frozen", "T_Special_Frozen_BaseMap.png", "T_Special_Frozen_Normal.png", "T_Special_Frozen_Mask.png")
        if accent == "crown":
            for i in range(6):
                a = i * 2 * math.pi / 6
                b = bmesh.new()
                bmesh.ops.create_cone(b, cap_ends=True, cap_tris=True, segments=6, radius1=0.09, radius2=0.01, depth=0.22,
                                      matrix=Matrix.Translation((math.cos(a) * 0.22, math.sin(a) * 0.22, rad + 0.04)))
                assign_spherical_uv(b)
                parts.append(create_mesh_obj(f"Crown_{i}", b, gold_mat, col))
        elif accent == "crystals":
            for i in range(8):
                a = i * 2 * math.pi / 8
                b = bmesh.new()
                rot = Euler((0.65, 0, a), 'XYZ').to_matrix().to_4x4()
                bmesh.ops.create_cone(b, cap_ends=True, cap_tris=True, segments=5, radius1=0.075, radius2=0.008, depth=0.26,
                                      matrix=Matrix.Translation((math.cos(a) * rad * 0.85, math.sin(a) * rad * 0.85, 0.0)) @ rot)
                assign_spherical_uv(b)
                parts.append(create_mesh_obj(f"IceSpike_{i}", b, ice_mat, col))
        elif accent in ("star_ring", "armor_band", "halo"):
            b = bmesh.new()
            ring_r = rad * (1.22 if accent != "armor_band" else 1.03)
            segs = 28
            tube = 0.038 if accent != "armor_band" else 0.055
            for i in range(segs):
                a0 = i * 2 * math.pi / segs
                a1 = (i + 1) * 2 * math.pi / segs
                for s in range(6):
                    sa0 = s * 2 * math.pi / 6
                    sa1 = (s + 1) * 2 * math.pi / 6
                    def pt(aa, ss):
                        rr = ring_r + math.cos(ss) * tube
                        return Vector((math.cos(aa) * rr, math.sin(aa) * rr, math.sin(ss) * tube))
                    b.faces.new([b.verts.new(pt(a0, sa0)), b.verts.new(pt(a1, sa0)), b.verts.new(pt(a1, sa1)), b.verts.new(pt(a0, sa1))])
            bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4)
            assign_spherical_uv(b)
            ring_obj = create_mesh_obj(f"Special_{name}_Ring", b, gold_mat, col)
            if accent == "halo":
                ring_obj.location.z = rad + 0.14
            elif accent == "star_ring":
                ring_obj.rotation_euler.x = 0.65
            parts.append(ring_obj)

        objs.append(join_objects(parts, f"Special_{name}_Whole"))
    return objs


def export_unity_fbx(obj, out_path):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.fbx(
        filepath=out_path,
        use_selection=True,
        global_scale=1.0,
        apply_unit_scale=True,
        apply_scale_options='FBX_SCALE_ALL',
        axis_forward='-Z',
        axis_up='Y',
        bake_space_transform=True,
        object_types={'MESH'},
        use_mesh_modifiers=True,
        mesh_smooth_type='FACE',
        use_triangles=True,
        add_leaf_bones=False,
        bake_anim=False,
        path_mode='STRIP',
    )


def count_tris(obj):
    deps = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(deps)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    ev.to_mesh_clear()
    return n


def main():
    reset_scene()
    col_whole = bpy.data.collections.new("Fruits_Whole")
    col_halves = bpy.data.collections.new("Fruits_Halves")
    col_special = bpy.data.collections.new("Fruits_Special")
    bpy.context.scene.collection.children.link(col_whole)
    bpy.context.scene.collection.children.link(col_halves)
    bpy.context.scene.collection.children.link(col_special)

    fruits = [
        "Apple", "Watermelon", "Orange", "Pineapple", "Banana", "Strawberry", "Coconut",
        "Mango", "Grapes", "Kiwi", "Lemon", "DragonFruit", "Peach", "Cherry"
    ]

    report = {"fruits": {}, "specials": {}, "errors": []}

    for idx, f in enumerate(fruits):
        whole = build_fruit_whole(f, col_whole)
        # Keep origin at (0,0,0) for export, export first, then position for studio preview
        half_l = make_sliced_half(whole, f, "L", col_halves)
        half_r = make_sliced_half(whole, f, "R", col_halves)

        export_unity_fbx(whole, os.path.join(FBX_OUT, f"Fruit_{f}_Whole.fbx"))
        export_unity_fbx(half_l, os.path.join(FBX_OUT, f"Fruit_{f}_HalfL.fbx"))
        export_unity_fbx(half_r, os.path.join(FBX_OUT, f"Fruit_{f}_HalfR.fbx"))

        w_tris = count_tris(whole)
        l_tris = count_tris(half_l)
        r_tris = count_tris(half_r)
        report["fruits"][f] = {
            "whole_tris": w_tris,
            "halfL_tris": l_tris,
            "halfR_tris": r_tris,
            "materials": [m.name for m in half_l.data.materials if m],
        }
        # Arrange nicely in grid for .blend inspection and render sheet
        row = idx // 5
        col_i = idx % 5
        x_pos = (col_i - 2) * 1.45
        y_pos = (1 - row) * 2.2
        whole.location = (x_pos, y_pos, 0.0)
        half_l.location = (x_pos - 0.14, y_pos - 0.85, 0.0)
        half_r.location = (x_pos + 0.14, y_pos - 0.85, 0.0)
        half_l.rotation_euler = (0.0, 0.0, 0.9)
        half_r.rotation_euler = (0.0, 0.0, -0.9)

    specials = build_special_fruits(col_special)
    for i, sp in enumerate(specials):
        name = sp.name.replace("Special_", "").replace("_Whole", "")
        export_unity_fbx(sp, os.path.join(FBX_OUT, f"{sp.name}.fbx"))
        report["specials"][name] = {"tris": count_tris(sp)}
        sp.location = ((i - 2) * 1.5, -4.6, 0.0)

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    with open(REPORT_OUT, "w", encoding="utf-8") as fp:
        json.dump(report, fp, indent=2)
    print(f"Saved {BLEND_OUT} and exported {len(fruits)*3 + len(specials)} FBX files.")


if __name__ == "__main__":
    main()
