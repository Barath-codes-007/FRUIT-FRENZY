"""
FRUIT FRENZY — Transparent 2.5D Studio Sprite Renderer (Blender 5.3.1 Headless)
Renders clean RGBA PNG sprites of every whole fruit, sliced L/R interior half,
special fruit, boss, launcher skin, and obstacle straight from the .blend libraries
for zero-latency 60/120 FPS live play in WebPreview!
"""

import os
import math
import bpy
from mathutils import Vector, Euler

OUT = r"D:\Documents\projects\fuits\WebPreview\assets\sprites"
os.makedirs(OUT, exist_ok=True)


def setup_studio(scene, res=256):
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'TEXTURE'
    scene.display.shading.show_specular_highlight = True
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = 'WORLD'
    scene.render.film_transparent = True
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'


def render_single(obj, out_path, cam, cam_loc, target_loc, ortho_pad=1.22):
    # Hide all other mesh objects
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = (o != obj)

    # Compute world bbox of isolated object
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs = [c.x for c in corners]
    ys = [c.y for c in corners]
    zs = [c.z for c in corners]
    center = Vector(((min(xs) + max(xs)) * 0.5, (min(ys) + max(ys)) * 0.5, (min(zs) + max(zs)) * 0.5))
    span = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs), 0.5)

    cam.data.ortho_scale = span * ortho_pad
    cam.location = center + Vector(cam_loc).normalized() * 6.0
    cam.rotation_euler = (center - cam.location).to_track_quat('-Z', 'Y').to_euler()

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_fruits():
    bpy.ops.wm.open_mainfile(filepath=r"D:\Documents\projects\fuits\BlenderAssets\blend\FruitFrenzy_Fruits.blend")
    scene = bpy.context.scene
    setup_studio(scene, 256)

    cam_data = bpy.data.cameras.new("SpriteCam")
    cam_data.type = 'ORTHO'
    cam = bpy.data.objects.new("SpriteCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    # Reset locations/rotations so every sprite centers cleanly
    for o in list(bpy.data.objects):
        if o.type != 'MESH':
            continue
        o.location = (0, 0, 0)
        if o.name.endswith("_Whole"):
            o.rotation_euler = Euler((0.18, 0.0, 0.42), 'XYZ')
            render_single(o, os.path.join(OUT, f"{o.name}.png"), cam, (0.35, -1.0, 0.25), (0, 0, 0), 1.24)
        elif o.name.endswith("_HalfL"):
            # Show juicy cut face slightly angled so depth & rind rim both read!
            o.rotation_euler = Euler((0.12, 0.0, -1.32), 'XYZ')
            render_single(o, os.path.join(OUT, f"{o.name}.png"), cam, (0.0, -1.0, 0.12), (0, 0, 0), 1.28)
        elif o.name.endswith("_HalfR"):
            o.rotation_euler = Euler((0.12, 0.0, 1.32), 'XYZ')
            render_single(o, os.path.join(OUT, f"{o.name}.png"), cam, (0.0, -1.0, 0.12), (0, 0, 0), 1.28)


def render_props():
    bpy.ops.wm.open_mainfile(filepath=r"D:\Documents\projects\fuits\BlenderAssets\blend\FruitFrenzy_Props.blend")
    scene = bpy.context.scene
    setup_studio(scene, 320)

    cam_data = bpy.data.cameras.new("SpriteCam")
    cam_data.type = 'ORTHO'
    cam = bpy.data.objects.new("SpriteCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    for o in list(bpy.data.objects):
        if o.type != 'MESH':
            continue
        o.location = (0, 0, 0)
        if o.name.startswith("Launcher_"):
            o.rotation_euler = Euler((0.0, 0.0, 0.0), 'XYZ')
            render_single(o, os.path.join(OUT, f"{o.name}.png"), cam, (0.0, -1.0, 0.18), (0, 0, 0), 1.18)
        elif o.name.startswith("Boss_"):
            o.rotation_euler = Euler((0.12, 0.0, 0.35), 'XYZ')
            render_single(o, os.path.join(OUT, f"{o.name}.png"), cam, (0.2, -1.0, 0.2), (0, 0, 0), 1.22)
        else:
            o.rotation_euler = Euler((0.0, 0.0, 0.0), 'XYZ')
            render_single(o, os.path.join(OUT, f"{o.name}.png"), cam, (0.0, -1.0, 0.12), (0, 0, 0), 1.18)


if __name__ == "__main__":
    render_fruits()
    render_props()
    count = len([f for f in os.listdir(OUT) if f.endswith(".png")])
    print(f"Rendered {count} transparent 2.5D sprites to {OUT}")
