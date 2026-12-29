"""High resolution original Forma covers, with a separate vector print.

Run as a plain Python script to export the projected, scalable SVG faces.
Run in Blender to render the unprinted original keycaps and backdrops.
"""
import ast
import math
import os
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
public = here.parent / "public"
# Read the original recipes without starting Blender when exporting the vectors.
scene = ast.parse((here / "covers.py").read_text())
recipes = ast.literal_eval(next(node.value for node in scene.body
                                if isinstance(node, ast.Assign) and node.targets[0].id == "products"))
del recipes["replit"]
recipes["music"] = ("applemusic", "tide", "ffc8d6", "fb8c9f", -11, -12, False, .94)


def export_vectors():
    target = public / "home" / "original"
    target.mkdir(exist_ok=True)
    # Covers are photographed by the same orthographic camera as in covers.py.
    # Each plane is unique. Scaling to a different viewport never resamples the logo.
    for key, (icon, _, _, _, angle, tilt, *mods) in recipes.items():
        xrot, yrot, zrot = map(math.radians, (-16, tilt, angle))
        size = 1.52 * (mods[1] if len(mods) == 2 else 1)
        def project(u, v):
            x, y, z = (u-12)*size/24, (12-v)*size/24, .415/2
            y, z = y*math.cos(xrot)-z*math.sin(xrot), y*math.sin(xrot)+z*math.cos(xrot)
            x = x*math.cos(yrot)+z*math.sin(yrot)
            return (625 + (x*math.cos(zrot)-y*math.sin(zrot)-.04)*1250/6,
                    457.5 - (x*math.sin(zrot)+y*math.cos(zrot))*1250/6)
        x, y = project(0, 0)
        a, b = project(1, 0)
        c, d = project(0, 1)
        transform = " ".join(f"{n:.6f}" for n in (a-x, b-y, c-x, d-y, x, y))
        svg = (public / "marks" / (icon + ".svg")).read_text()
        svg = svg.replace("<svg ", '<svg width="24" height="24" ', 1)
        (target / (key + ".svg")).write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" width="1250" height="915" viewBox="0 0 1250 915">'
            f'<g transform="matrix({transform})">{svg}</g></svg>\n'
        )


def render():
    sys.path.insert(0, str(here))
    from covers import args, folder, width, bpy, lamp, keycap, material, backdrop, radians
    Path(folder).mkdir(exist_ok=True, parents=True)
    for key in (args[2:] or recipes.keys()):
        _, shape, bright, shade, angle, tilt, *mods = recipes[key]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = bpy.context.scene
        s.world = bpy.data.worlds.new("Studio")
        s.world.color = (.27, .27, .27)
        s.render.engine = "CYCLES"
        s.cycles.samples = int(os.getenv("SAMPLES", "24"))
        s.cycles.use_denoising = False
        s.cycles.max_bounces = 4
        s.cycles.diffuse_bounces = 2
        s.view_settings.view_transform = "Khronos PBR Neutral"
        s.render.resolution_x = width
        s.render.resolution_y = round(width * .732)
        s.render.resolution_percentage = 100
        s.render.image_settings.file_format = "PNG"
        bpy.ops.object.camera_add(location=(0, 0, 12))
        s.camera = bpy.context.object
        s.camera.data.type = "ORTHO"
        s.camera.data.ortho_scale = 6
        lamp(-4, 4, 7, 665, 3.9)
        lamp(4, 2.3, 4, 160, 3.7)
        lamp(-2, -4.5, 2, 55, 3)
        backdrop(shape, bright, shade, 1 if angle > 0 else -1)
        if shape == "pillows":
            # Keep the hole at the centre of the coil out of the image.
            for ring in bpy.context.scene.objects:
                if ring.type == "MESH" and len(ring.data.polygons) > 1:
                    ring.location.y += .76
        face = "111117" if mods and mods[0] else "fffdf9"
        cap = keycap(2.42, .415, .125, .585, material(face, .36, .02, .09))
        cap.location = (-.04, 0, 1.05)
        cap.rotation_euler = (radians(-16), radians(tilt), radians(angle))
        s.render.filepath = os.path.join(folder, key + ".png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if "--" in sys.argv:
        render()
    else:
        export_vectors()
