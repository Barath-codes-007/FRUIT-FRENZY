"""
FRUIT FRENZY — Studio Preview Renderer (Blender 5.3.1 Headless)
Renders clean textured contact-sheet PNG previews of Fruits and Bosses/Props
using BLENDER_WORKBENCH (fast on Intel UHD) with full color textures and studio shading.
"""

import os
import sys
import math
import bpy
from mathutils import Vector

OUT_DIR = r"D:\Documents\projects\fuits\BlenderAssets\reviews"
os.makedirs(OUT_DIR, exist_ok=True)


def render_blend(blend_path, out_png, cam_loc, target, ortho_scale, res=(1280, 960)):
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'TEXTURE'
    scene.display.shading.show_specular_highlight = True
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = 'BOTH'
    scene.display.shading.show_object_outline = True
    scene.display.shading.object_outline_color = (0.08, 0.06, 0.05)

    # Set clean warm sky background
    scene.world = bpy.data.worlds.new("StudioWorld") if not scene.world else scene.world
    scene.world.color = (0.93, 0.90, 0.84)

    # Add orthographic overview camera
    cam_data = bpy.data.cameras.new("ReviewCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam = bpy.data.objects.new("ReviewCam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = Vector(cam_loc)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam

    scene.render.resolution_x = res[0]
    scene.render.resolution_y = res[1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {out_png}")


def main():
    render_blend(
        r"D:\Documents\projects\fuits\BlenderAssets\blend\FruitFrenzy_Fruits.blend",
        os.path.join(OUT_DIR, "fruits_lineup_front.png"),
        cam_loc=(0.0, -10.5, 4.8),
        target=(0.0, -1.2, 0.0),
        ortho_scale=11.0,
        res=(1440, 1080),
    )
    render_blend(
        r"D:\Documents\projects\fuits\BlenderAssets\blend\FruitFrenzy_Props.blend",
        os.path.join(OUT_DIR, "props_bosses_lineup.png"),
        cam_loc=(0.0, -11.0, 5.2),
        target=(0.0, -0.8, 0.4),
        ortho_scale=13.0,
        res=(1440, 960),
    )


if __name__ == "__main__":
    main()
