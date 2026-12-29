"""Forma product photography. Blender/Cycles, using the original sculpted sets."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from math import pi, cos, sin
from covers import bpy, folder, args, width, material, lamp, keycap, backdrop, products, radians, panel, col
from crystal import logo, glass

def tile(icon, bright, angle, tilt, dark=False, scale=1):
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    parent = bpy.context.object
    parent.location = (-.045, -.01, 1.21)
    parent.rotation_euler = (radians(-17), radians(tilt*1.24), radians(angle))
    def layer(w, thick, bevel, rad, mat, z):
        cap = keycap(w, thick, bevel, rad, mat)
        cap.parent = parent
        cap.location = (0, 0, z)
    rim = '212538' if dark else 'eeeef2'
    face = '181a24' if dark else 'fffdfe'
    layer(2.65, .56, .193, .691, glass(bright, .8, .075), -.082)
    layer(2.50, .40, .125, .627, material(rim, .19, .37, .25), .013)
    layer(2.44, .28, .127, .60, material(face, .33, .04, .155), .127)
    logo(icon, 1.59*scale, parent, .32)
    emblem = bpy.context.object
    bs = emblem.data.materials[0].node_tree.nodes.get('Principled BSDF')
    bs.inputs['Coat Weight'].default_value=.012
    bs.inputs['Specular IOR Level'].default_value=.08
    bs.inputs['Metallic'].default_value=.05
    if icon == 'claude':
        bs.inputs['Base Color'].default_value=col('c65b34')
    if icon == 'firefly':
        # The tiny halftone dots need a shallow, red sidewall. Sampling the
        # transparent edge of the decal gives each dot a black fringe.
        tree=emblem.data.materials[0].node_tree
        for link in list(bs.inputs['Base Color'].links):
            tree.links.remove(link)
        bs.inputs['Base Color'].default_value=col('f82d21')
        emblem.scale.z=.31
        emblem.location.z=.282

def cushions(light, deep):
    """Broad satin arcs with a continuous outer edge and a clear central field."""
    colors = [material(light,.28,.065,.24),material(deep,.34,.1,.16)]
    bpy.ops.mesh.primitive_plane_add(size=18, location=(0,0,-.95))
    bpy.context.object.data.materials.append(colors[0])
    for n in range(9):
        def arc(u,v):
            a = 2*pi*u
            r = .98 + n*1.04 + .6*cos(pi*v) + .16*sin(3*a+.6*n)
            return (-2.3+r*cos(a),3.06+.85*r*sin(a),-.5+.82*sin(v*pi)+.17*cos(a*4+n))
        panel(arc,170,30,colors[n%2])

def render(key):
    icon, shape, bright, shade, angle, tilt, *mods = products[key]
    if key == 'cursor':
        bright,shade='8a96b7','c3cde3'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Softbox')
    scene.world.color=(.26,.28,.31)
    scene.render.engine='CYCLES'
    scene.cycles.samples = 7 if width < 600 else 14
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=5
    scene.cycles.diffuse_bounces=2
    scene.cycles.caustics_reflective=False
    scene.cycles.caustics_refractive=False
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.render.resolution_x=width
    scene.render.resolution_y=round(width*.735)
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    bpy.ops.object.camera_add(location=(0,0,12))
    scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=6.18
    lamp(-4,4.5,7,535,3.9)
    lamp(4,1.8,3.5,122,3)
    lamp(-1.5,-4,3.4,56,3.9)
    lamp(-4,-1,2,40,2.5)
    lamp(2.3,3.1,1.2,55,2.4)
    if shape == 'pillows':
        cushions(bright,shade)
    else:
        backdrop(shape,bright,shade,1 if angle>0 else -1)
    tile(icon,bright,angle,tilt,*mods)
    scene.render.filepath=os.path.join(folder,'enamel-'+key+'.png')
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    for key in (args[2:] or products.keys()):
        render(key)
