"""
FRUIT FRENZY — Blender 5.3.1 Headless Bosses, Launcher & Props Builder
Creates:
  - 3 Multi-Phase Boss Models: MegaWatermelon, RoyalPineapple, DragonSovereign
  - 3 Launcher Skins: Orchard (cedar+brass), Bamboo, Brass Turret
  - 7 Arena Obstacles & Props: MovingBarrier, SteelShield, BounceBumper, RotatingRing, OrchardCrate, FencePost, Pedestal
Saves BlenderAssets/blend/FruitFrenzy_Props.blend and exports Unity 6 FBX assets.
"""

import os
import math
import json
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

TEX_DIR = r"D:\Documents\projects\fuits\BlenderAssets\textures"
BLEND_OUT = r"D:\Documents\projects\fuits\BlenderAssets\blend\FruitFrenzy_Props.blend"
FBX_OUT = r"D:\Documents\projects\fuits\FruitFrenzyUnity\Assets\Art\Models\Props"
REPORT_OUT = r"D:\Documents\projects\fuits\BlenderAssets\reviews\props_build_report.json"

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


def mat(name, prefix, coat=0.15):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    ib = load_image(f"{prefix}_BaseMap.png", 'sRGB')
    if ib:
        tb = nt.nodes.new("ShaderNodeTexImage")
        tb.image = ib
        nt.links.new(tb.outputs["Color"], bsdf.inputs["Base Color"])
    inm = load_image(f"{prefix}_Normal.png", 'Non-Color')
    if inm:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = inm
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = 0.8
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    im = load_image(f"{prefix}_Mask.png", 'Non-Color')
    if im:
        tm = nt.nodes.new("ShaderNodeTexImage")
        tm.image = im
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(tm.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs["Red"], bsdf.inputs["Metallic"])
        inv = nt.nodes.new("ShaderNodeMath")
        inv.operation = 'SUBTRACT'
        inv.inputs[0].default_value = 1.0
        nt.links.new(tm.outputs["Alpha"], inv.inputs[1])
        nt.links.new(inv.outputs["Value"], bsdf.inputs["Roughness"])
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


def box_uv(bm, scale=1.0):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for l in f.loops:
            c = l.vert.co * scale
            if ax >= ay and ax >= az:
                l[uv_layer].uv = (c.y * 0.5 + 0.5, c.z * 0.5 + 0.5)
            elif ay >= ax and ay >= az:
                l[uv_layer].uv = (c.x * 0.5 + 0.5, c.z * 0.5 + 0.5)
            else:
                l[uv_layer].uv = (c.x * 0.5 + 0.5, c.y * 0.5 + 0.5)


def make_obj(name, bm, material, col):
    box_uv(bm)
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    col.objects.link(o)
    return o


def join_parts(objs, name):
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


def add_torus_bm(major_r, minor_r, seg_maj=28, seg_min=8, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new()
    mt = Matrix.Translation(loc) @ Euler(rot, 'XYZ').to_matrix().to_4x4()
    rings = []
    for i in range(seg_maj):
        a = i * 2 * math.pi / seg_maj
        ring = []
        for j in range(seg_min):
            b = j * 2 * math.pi / seg_min
            rr = major_r + math.cos(b) * minor_r
            p = Vector((math.cos(a) * rr, math.sin(a) * rr, math.sin(b) * minor_r))
            ring.append(bm.verts.new(mt @ p))
        rings.append(ring)
    for i in range(seg_maj):
        i2 = (i + 1) % seg_maj
        for j in range(seg_min):
            j2 = (j + 1) % seg_min
            bm.faces.new([rings[i][j], rings[i2][j], rings[i2][j2], rings[i][j2]])
    return bm


def build_launcher(skin_name, body_mat, trim_mat, col):
    parts = []
    # Base plinth
    b = bmesh.new()
    bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=20, radius1=0.58, radius2=0.46, depth=0.22,
                          matrix=Matrix.Translation((0, 0, 0.11)))
    parts.append(make_obj(f"{skin_name}_Base", b, body_mat, col))
    # Side yoke arms
    for sx in (-0.34, 0.34):
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1.0, matrix=Matrix.Translation((sx, 0, 0.42)) @ Matrix.Diagonal((0.12, 0.24, 0.56, 1)))
        bmesh.ops.bevel(b, geom=b.edges, offset=0.025, segments=2, affect='EDGES')
        parts.append(make_obj(f"{skin_name}_Arm_{sx}", b, body_mat, col))
    # Barrel pointing +Z (aims upward in portrait game space)
    b = bmesh.new()
    bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=20, radius1=0.24, radius2=0.19, depth=0.88,
                          matrix=Matrix.Translation((0, 0, 0.68)))
    parts.append(make_obj(f"{skin_name}_Barrel", b, trim_mat, col))
    # Muzzle & breech collars
    for cz, rr in [(0.32, 0.255), (0.68, 0.225), (1.08, 0.225)]:
        parts.append(make_obj(f"{skin_name}_Ring_{cz}", add_torus_bm(rr, 0.04, 24, 8, (0, 0, cz)), body_mat if cz == 0.68 else trim_mat, col))
    # Pivot pins
    for sx in (-0.42, 0.42):
        b = bmesh.new()
        bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=12, radius1=0.075, radius2=0.075, depth=0.09,
                              matrix=Matrix.Translation((sx, 0, 0.48)) @ Euler((0, math.pi / 2, 0)).to_matrix().to_4x4())
        parts.append(make_obj(f"{skin_name}_Pin_{sx}", b, trim_mat, col))
    return join_parts(parts, f"Launcher_{skin_name}")


def build_boss_melon(col):
    m_wm = mat("M_Watermelon_Skin", "T_Watermelon_Skin", 0.35)
    m_steel = mat("M_Metal_Steel", "T_Metal_Steel", 0.3)
    m_gold = mat("M_Metal_Brass", "T_Metal_Brass", 0.4)
    parts = []
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=28, v_segments=20, radius=1.05)
    for v in b.verts:
        rib = 1.0 + 0.03 * math.cos(10 * math.atan2(v.co.y, v.co.x))
        v.co = Vector((v.co.x * 1.05 * rib, v.co.y * 1.05 * rib, v.co.z * 1.18))
    parts.append(make_obj("BossMelon_Body", b, m_wm, col))
    parts.append(make_obj("BossMelon_BandH", add_torus_bm(1.10, 0.08, 28, 8, (0, 0, 0.0)), m_steel, col))
    parts.append(make_obj("BossMelon_BandV", add_torus_bm(1.14, 0.06, 28, 8, (0, 0, 0.0), (math.pi / 2, 0, 0)), m_steel, col))
    for i in range(6):
        a = i * 2 * math.pi / 6
        b = bmesh.new()
        bmesh.ops.create_cone(b, cap_ends=True, cap_tris=True, segments=6, radius1=0.18, radius2=0.02, depth=0.48,
                              matrix=Matrix.Translation((math.cos(a) * 0.48, math.sin(a) * 0.48, 1.24)) @ Euler((0, 0.25, a)).to_matrix().to_4x4())
        parts.append(make_obj(f"BossMelon_Horn_{i}", b, m_gold, col))
    return join_parts(parts, "Boss_MegaWatermelon")


def build_boss_pineapple(col):
    m_pn = mat("M_Pineapple_Skin", "T_Pineapple_Skin", 0.2)
    m_leaf = mat("M_Leaf", "T_Leaf", 0.15)
    m_gold = mat("M_Metal_Brass", "T_Metal_Brass", 0.5)
    parts = []
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=26, v_segments=18, radius=1.0)
    for v in b.verts:
        t = v.co.z
        v.co = Vector((v.co.x * (0.98 - 0.12 * t), v.co.y * (0.98 - 0.12 * t), v.co.z * 1.28))
    parts.append(make_obj("BossPine_Body", b, m_pn, col))
    for tier, cnt, rad, zz in [(0, 10, 0.72, 1.24), (1, 8, 0.52, 1.42)]:
        for i in range(cnt):
            a = i * 2 * math.pi / cnt + tier * 0.3
            b = bmesh.new()
            bmesh.ops.create_cone(b, cap_ends=True, cap_tris=True, segments=5, radius1=0.22, radius2=0.02, depth=0.88,
                                  matrix=Matrix.Translation((math.cos(a) * rad * 0.5, math.sin(a) * rad * 0.5, zz)) @ Euler((0.0, 0.42 - tier * 0.18, a)).to_matrix().to_4x4())
            parts.append(make_obj(f"BossPine_Leaf_{tier}_{i}", b, m_leaf, col))
    parts.append(make_obj("BossPine_CrownBand", add_torus_bm(0.76, 0.09, 24, 8, (0, 0, 1.15)), m_gold, col))
    return join_parts(parts, "Boss_RoyalPineapple")


def build_boss_dragon(col):
    m_df = mat("M_DragonFruit_Skin", "T_DragonFruit_Skin", 0.3)
    m_leaf = mat("M_Leaf", "T_Leaf", 0.25)
    m_mys = mat("M_Special_Mystery", "T_Special_Mystery", 0.5)
    parts = []
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=26, v_segments=18, radius=1.02)
    for v in b.verts:
        v.co = Vector((v.co.x * 0.96, v.co.y * 0.96, v.co.z * 1.24))
    parts.append(make_obj("BossDrag_Body", b, m_df, col))
    for zz, cnt, tilt in [(-0.45, 6, 1.1), (0.08, 7, 0.8), (0.62, 6, 0.45)]:
        for i in range(cnt):
            a = i * 2 * math.pi / cnt + zz
            b = bmesh.new()
            bmesh.ops.create_cone(b, cap_ends=True, cap_tris=True, segments=5, radius1=0.22, radius2=0.02, depth=0.72,
                                  matrix=Matrix.Translation((math.cos(a) * 0.92, math.sin(a) * 0.92, zz)) @ Euler((0, tilt, a)).to_matrix().to_4x4())
            parts.append(make_obj(f"BossDrag_Fin_{zz:.1f}_{i}", b, m_leaf, col))
    parts.append(make_obj("BossDrag_Halo", add_torus_bm(1.36, 0.075, 30, 8, (0, 0, 0.15), (0.55, 0.15, 0.0)), m_mys, col))
    return join_parts(parts, "Boss_DragonSovereign")


def build_props(col):
    m_wood = mat("M_Wood_Cedar", "T_Wood_Cedar")
    m_steel = mat("M_Metal_Steel", "T_Metal_Steel", 0.35)
    m_brass = mat("M_Metal_Brass", "T_Metal_Brass", 0.45)
    m_terra = mat("M_Bounce_Terracotta", "T_Bounce_Terracotta", 0.3)

    props = []
    # 1. Moving Barrier
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1.0, matrix=Matrix.Diagonal((1.8, 0.28, 0.32, 1)))
    bmesh.ops.bevel(b, geom=b.edges, offset=0.03, segments=2, affect='EDGES')
    p1 = make_obj("Bar_Wood", b, m_wood, col)
    caps = []
    for sx in (-0.92, 0.92):
        bc = bmesh.new()
        bmesh.ops.create_cube(bc, size=1.0, matrix=Matrix.Translation((sx, 0, 0)) @ Matrix.Diagonal((0.14, 0.33, 0.37, 1)))
        bmesh.ops.bevel(bc, geom=bc.edges, offset=0.02, segments=2, affect='EDGES')
        caps.append(make_obj(f"Bar_Cap_{sx}", bc, m_steel, col))
    props.append(join_parts([p1] + caps, "Prop_MovingBarrier"))

    # 2. Steel Shield
    b = bmesh.new()
    bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=16, radius1=0.72, radius2=0.66, depth=0.14,
                          matrix=Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
    sh_body = make_obj("Sh_Body", b, m_steel, col)
    sh_rim = make_obj("Sh_Rim", add_torus_bm(0.69, 0.06, 20, 8, (0, 0, 0), (math.pi / 2, 0, 0)), m_brass, col)
    props.append(join_parts([sh_body, sh_rim], "Prop_SteelShield"))

    # 3. Bounce Bumper
    b = bmesh.new()
    bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=24, radius1=0.55, radius2=0.50, depth=0.28,
                          matrix=Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
    bm_body = make_obj("Bmp_Body", b, m_terra, col)
    bm_ring = make_obj("Bmp_Ring", add_torus_bm(0.55, 0.08, 24, 8, (0, 0, 0), (math.pi / 2, 0, 0)), m_brass, col)
    props.append(join_parts([bm_body, bm_ring], "Prop_BounceBumper"))

    # 4. Rotating Ring
    r1 = make_obj("Ring_Outer", add_torus_bm(1.15, 0.075, 32, 10, (0, 0, 0), (math.pi / 2, 0, 0)), m_brass, col)
    r_nubs = []
    for i in range(4):
        a = i * math.pi / 2
        bn = bmesh.new()
        bmesh.ops.create_cube(bn, size=1.0, matrix=Matrix.Translation((math.cos(a) * 1.15, 0, math.sin(a) * 1.15)) @ Matrix.Diagonal((0.18, 0.22, 0.18, 1)))
        r_nubs.append(make_obj(f"Ring_Nub_{i}", bn, m_steel, col))
    props.append(join_parts([r1] + r_nubs, "Prop_RotatingRing"))

    # 5. Orchard Crate
    bc = bmesh.new()
    bmesh.ops.create_cube(bc, size=0.85)
    bmesh.ops.bevel(bc, geom=bc.edges, offset=0.04, segments=2, affect='EDGES')
    props.append(make_obj("Prop_OrchardCrate", bc, m_wood, col))

    # 6. Fence Post
    bf = bmesh.new()
    bmesh.ops.create_cube(bf, size=1.0, matrix=Matrix.Diagonal((0.22, 0.22, 1.35, 1)))
    bmesh.ops.bevel(bf, geom=bf.edges, offset=0.025, segments=2, affect='EDGES')
    props.append(make_obj("Prop_FencePost", bf, m_wood, col))

    # 7. Arcade Pedestal
    bp = bmesh.new()
    bmesh.ops.create_cone(bp, cap_ends=True, cap_tris=False, segments=20, radius1=0.72, radius2=0.58, depth=0.36)
    props.append(make_obj("Prop_Pedestal", bp, m_steel, col))

    return props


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
    col_boss = bpy.data.collections.new("Bosses")
    col_launch = bpy.data.collections.new("Launchers")
    col_props = bpy.data.collections.new("Props")
    for c in (col_boss, col_launch, col_props):
        bpy.context.scene.collection.children.link(c)

    m_wood = mat("M_Wood_Cedar", "T_Wood_Cedar")
    m_brass = mat("M_Metal_Brass", "T_Metal_Brass", 0.45)
    m_steel = mat("M_Metal_Steel", "T_Metal_Steel", 0.35)
    m_bamboo = mat("M_Bamboo", "T_Bamboo", 0.25)

    all_objs = []
    all_objs.append(build_boss_melon(col_boss))
    all_objs.append(build_boss_pineapple(col_boss))
    all_objs.append(build_boss_dragon(col_boss))

    all_objs.append(build_launcher("Orchard", m_wood, m_brass, col_launch))
    all_objs.append(build_launcher("Bamboo", m_bamboo, m_wood, col_launch))
    all_objs.append(build_launcher("Brass", m_steel, m_brass, col_launch))

    all_objs.extend(build_props(col_props))

    report = {}
    for i, obj in enumerate(all_objs):
        export_unity_fbx(obj, os.path.join(FBX_OUT, f"{obj.name}.fbx"))
        report[obj.name] = {"tris": count_tris(obj), "materials": [m.name for m in obj.data.materials if m]}
        row = i // 4
        col_i = i % 4
        obj.location = ((col_i - 1.5) * 3.0, (1 - row) * 3.0, 0.0)

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    with open(REPORT_OUT, "w", encoding="utf-8") as fp:
        json.dump(report, fp, indent=2)
    print(f"Saved {BLEND_OUT} and exported {len(all_objs)} boss/launcher/prop FBX files.")


if __name__ == "__main__":
    main()
