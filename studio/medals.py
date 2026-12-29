"""Render the fluted medallions and enamel for the Sola collection."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from covers import *

def ring(r,z,t,m,parent):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=160,minor_segments=12)
    o=bpy.context.object;o.parent=parent;o.location.z=z;o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o

def rounded(r,h,bevel,mat,par,z=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=192,radius=r,depth=h)
    o=bpy.context.object;o.parent=par;o.location.z=z
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    edge=o.modifiers.new('Shoulder','BEVEL');edge.width=bevel;edge.segments=10
    n=o.modifiers.new('Polish','WEIGHTED_NORMAL');n.keep_sharp=True
    return o

def medallion(icon,c,angle,size,tilt):
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    center=bpy.context.object
    center.location=(.19,.04,.80)
    center.rotation_euler=(radians(-13),radians(tilt),radians(angle*.52))
    ivory=material('fffaf1',.29,.05,.25)
    enamel=material(c,.27,.24,.26)
    rim=material('ffebc8',.23,.75,.14)
    rounded(1.315,.35,.115,enamel,center)
    rounded(1.276,.29,.119,ivory,center,.095)
    ring(1.291,.082,.019,rim,center)
    ring(1.133,.231,.014,rim,center)
    bpy.ops.mesh.primitive_plane_add(size=1.53*size)
    decal=bpy.context.object;decal.parent=center;decal.location=(0,0,.241)
    mat=material('ffffff')
    nt=mat.node_tree;nt.nodes.clear();node=nt.nodes.new
    img=node('ShaderNodeTexImage');img.image=bpy.data.images.load(os.path.join(folder,icon+'.png'))
    emission=node('ShaderNodeEmission');emission.inputs['Strength'].default_value=.90
    nt.links.new(img.outputs['Color'],emission.inputs['Color'])
    mix=node('ShaderNodeMixShader')
    nt.links.new(img.outputs['Alpha'],mix.inputs[0])
    nt.links.new(node('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
    nt.links.new(emission.outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],node('ShaderNodeOutputMaterial').inputs[0])
    decal.data.materials.append(mat)

def petals(n,twist,length,ripple,shade,bright,angle):
    metal=material(shade,.40,.06,.06)
    light=material(bright,.31,.14,.12)
    for i in range(n):
        def blade(u,v):
            r=.51+v*length
            r+=v**4*(ripple*sin(pi*u)+.13*cos(i*6*pi/n+1))
            a=(i+1.03*u)*2*pi/n+.36*angle+twist*v
            h=0.32*v**.45*(1-u)+.085*sin(pi*u)+.06*sin(pi*v)-.21*(v-.6)**2
            return (.32+r*cos(a),r*sin(a),h)
        petal=panel(blade,13,42,light if i%2==1 and n>39 else metal)
        th=petal.modifiers.new("Paper edge","SOLIDIFY"); th.thickness=.045
        edge=petal.modifiers.new("Soft edges","BEVEL");edge.width=.014;edge.segments=3

recipes={
    'plus':(36,.84,1.88,.12,'4ec5a7','8cddc9','c1eddf'),
    'claude':(27,-.12,1.78,.37,'ff9059','ffab78','ffe1cc'),
    'gemini':(44,-1.36,1.93,.1,'8f8cea','a6b6ff','e1deff'),
    'spotify':(51,.53,1.87,.05,'65bd6b','8cd897','dbf2d7'),
    'figma':(25,1.12,1.85,.28,'f38aa6','fabecc','ffdae4'),
    'cursor':(39,-.4,1.94,.16,'919fbb','abb8d0','dae7f3'),
    'perplexity':(25,.25,1.87,.33,'48becc','83dce1','cbf2f5'),
    'notion':(47,.94,1.96,.09,'edb849','ffcf6c','fff0c1'),
    'go':(53,-.85,1.84,.22,'6ea6f1','8abcff','d5eaff'),
    'firefly':(34,-.15,1.78,.31,'f57e76','fcb19c','ffddd2'),
    'copilot':(35,1.05,1.83,.25,'ac90e3','dfaeff','ecddff'),
    'youtube':(46,-.33,1.89,.11,'f27780','ff9e8b','ffdbd4'),
    'replit':(39,1.38,1.84,.18,'f18c51','ffb373','ffe3c1'),
    'pro':(49,-.21,1.82,.32,'77b7a5','a3cfbf','d3ebe6'),
    'dropbox':(32,.42,2.03,.12,'5b9fef','6da5fd','d1e2ff'),
    'max':(48,-1.24,1.91,.17,'e99c45','feae77','ffe2bb'),
}

def render_medal(name, wide=False):
    icon,_,_,_,angle,tilt,*rest=products[name]
    n,twist,length,ripple,shade,bright,paper=recipes[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Light box');scene.world.color=(.33,.33,.33)
    scene.render.engine='CYCLES';scene.cycles.samples=6 if width<540 else 21;scene.cycles.use_denoising=False
    scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.render.resolution_x=width;scene.render.resolution_y=round(width * (.5 if wide else .756));scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    bpy.ops.object.camera_add(location=(.30 if wide else -.47,0,12));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=12.65 if wide else 6.78
    scene.camera=camera
    lamp(-4,4,7,610,3.4)
    lamp(4,1.4,3.3,103,3.6)
    lamp(-1,-4,2,49,4.6)
    bpy.ops.mesh.primitive_plane_add(size=18,location=(0,0,-.14))
    bpy.context.object.data.materials.append(material(paper,.76))
    petals(n,twist,length,ripple,shade,bright,angle)
    medallion(icon,bright,angle,rest[1] if len(rest)>1 else 1,tilt*1.38)
    scene.render.filepath=os.path.join(folder,('detail-' if wide else 'medal-')+name+'.png')
    bpy.ops.render.render(write_still=True)
for item in (args[2:] or recipes.keys()):render_medal(item,wide=os.getenv('WIDE')=='1')
