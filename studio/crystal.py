"""Prism. Studio-lit glass blocks with relief logos in front of molded acrylic sets."""
import sys, os, json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from covers import *

blank = os.environ.get('FORMA_BASE') == '1'
frame = 6.42 if blank else 6.05

def glass(color,weight=.87,rough=.086):
    m=material(color,rough,.032,.35)
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Transmission Weight"].default_value=weight
    bs.inputs["IOR"].default_value=1.47
    bs.inputs['Coat Roughness'].default_value=.058
    ray=m.node_tree.nodes.new('ShaderNodeLightPath')
    shadow=m.node_tree.nodes.new('ShaderNodeBsdfTransparent')
    shadow.inputs['Color'].default_value=(.7,.7,.7,1)
    mix=m.node_tree.nodes.new('ShaderNodeMixShader')
    l=m.node_tree.links.new
    l(ray.outputs['Is Shadow Ray'],mix.inputs[0])
    l(bs.outputs[0],mix.inputs[1]);l(shadow.outputs[0],mix.inputs[2])
    l(mix.outputs[0],m.node_tree.nodes.get('Material Output').inputs[0])
    return m

def logo(icon,size,par,z):
    c=bpy.data.curves.new('Emblem outline','CURVE')
    c.dimensions='2D';c.fill_mode='BOTH';c.extrude=.046
    c.bevel_depth=.006 if icon not in ('firefly','perplexity') else .003
    c.bevel_resolution=3
    for path in json.load(open(os.path.join(folder,icon+'.json'))):
        spline=c.splines.new('POLY');spline.points.add(len(path)-1)
        for p,(x,y) in zip(spline.points,path):p.co=(x*size,y*size,0,1)
        spline.use_cyclic_u=True
    obj=bpy.data.objects.new('Inlaid logo',c);bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj=bpy.context.object
    mesh=obj.data
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='UVMap');uv.active_render=True
    for v in mesh.loops:
        co=mesh.vertices[v.vertex_index].co
        uv.data[v.index].uv=(co.x/size+.5,co.y/size+.5)
    dark={'openai':'101522','cursor':'181928','notion':'181928','copilot':'14152a','perplexity':'092735'}
    simple={**dark,'claude':'d95412','spotify':'09ad49','youtube':'ff122b','dropbox':'195cf6','replit':'ff6c22'}
    if icon in simple:
        logo=material(simple[icon],.36,.08,.105)
    else:
        logo=material('ffffff',.34,.08,.115)
        tex=logo.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image=bpy.data.images.load(os.path.join(folder,icon+'.png'))
        logo.node_tree.links.new(tex.outputs['Color'],logo.node_tree.nodes.get("Principled BSDF").inputs['Base Color'])
    mesh.materials.append(logo)
    obj.parent=par;obj.location=(0,0,z)
    obj.select_set(False)

def cube(name,face,base,bright,angle,tilt):
    icon,_,_,_,_,_,*mods=products[name]
    size=mods[1] if len(mods)>1 else 1
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    g=bpy.context.object
    g.location=(0,.1,1.4)
    g.rotation_euler=(radians(-19),radians(tilt),radians(angle))
    def cap(w,t,b,r,m,z):
        q=keycap(w,t,b,r,m);q.parent=g;q.location=(0,0,z)
        return q
    cap(2.83,.79,.234,.75,glass(bright,.95,.047),-.11)
    cap(2.61,.37,.115,.66,material(base,.15,.24,.35),-.05)
    cap(2.50,.25,.123,.637,material(face,.36,.08,.15),.197)
    if blank:
        # Store the orthographic projection of the actual face and its normal.
        # Canvas can now place any mark on this plane at the same perspective.
        bpy.context.view_layer.update()
        def project(x,y,z):
            co = g.matrix_world @ Vector((x,y,z))
            return [round(.5+co.x/frame,8),round(.5*round(width*.82)/width-co.y/frame,8)]
        points=[project(0,0,.324),project(1,0,.324),project(0,-1,.324),project(0,0,.434)]
        with open(os.path.join(folder,name+'.json'),'w') as f:
            json.dump(points,f)
    else:
        logo(icon,1.69*size,g,.378)

def setpiece(materials,shape):
    a,b,c=materials
    bpy.ops.mesh.primitive_plane_add(size=24,location=(0,0,-1.25))
    bpy.context.object.data.materials.append(b)
    if shape=='sweep':
        for i in range(16):
            def blade(u,v):
                x=(u-.5)*11
                d=(i-7)*.53
                t=(v-.5)*2.7
                y=d+.42*x+.65*sin(.8*x+.24*d)
                return (x,y+.43*sin(t),-.64+.56*cos(t)+.30*cos(.38*d+.95*x)-.17*v)
            panel(blade,128,28,c if i%5==3 else (b if i%5==4 else a))
    if shape=='arch':
        for i in range(16):
            def blade(u,v):
                a=2*pi*u
                r=.17+i*.62+.345*sin((v-.5)*pi)
                return (.74+r*cos(a),.92+r*sin(a),-.29+.43*sin(v*pi)+.23*cos(2*a+.58*i))
            panel(blade,160,28,c if i%4==3 else (a if i%4==2 else b))
    if shape=='bloom':
        for i in range(26):
            def blade(u,v):
                r=.05+7*u
                a=(i+v*1.12)/26*2*pi-.27*r
                return (r*cos(a)-.24,r*sin(a)-.21,-.27+r*.055*sin(v*pi)+v*.30+.17*sin(3.2*a+.73*r))
            panel(blade,80,27,c if i%6==1 else (a if i%6==2 else b))
    if shape=='silk':
        def silk(u,v):
            x=10*u-5;y=10*v-5
            phase=y+1.15*cos(.78*x+.45*y)-.39*x
            return x,y,-.24+.26*sin(1.8*phase)+.29*cos(3.1*phase)+.08*sin(6.4*phase)
        panel(silk,205,220,b)
    if shape=='shell':
        for i in range(18):
            def blade(u,v):
                x=10*u-5;d=(i-9)*.45
                y=d+.68*v+.32*sin(1.25*x+d*.51)
                return (.77*x-.64*y,.64*x+.77*y,-.51+.61*v+.16*cos(x-.7*d)+.09*sin(pi*v))
            panel(blade,96,18,c if i%4==1 else (a if i%4==2 else b))

palette={
    'plus':('sweep','b2fff1','6edccd','e7fff9',-12,18),
    'claude':('bloom','ffd2a0','ff9350','fff4de',13,-17),
    'gemini':('silk','b6e4ff','bbabff','f8f5ff',-12,20),
    'spotify':('arch','c2ff8e','4ee29b','15382f',11,-18),
    'figma':('shell','ffd2e3','ff9bba','29213a',-13,19),
    'cursor':('sweep','d8e2ff','858db5','f4f6ff',14,-18),
    'perplexity':('bloom','a6f7ff','5cc6ef','dcf9ff',13,-17),
    'notion':('silk','ffe29c','ffcd65','ffffef',-10,18),
    'go':('shell','abdfff','698fff','f0faff',-12,18),
    'firefly':('arch','ffaf98','ff7c75','fff2ed',10,-18),
    'copilot':('bloom','e0cfff','ae8bff','faf5ff',12,-18),
    'youtube':('sweep','ffbcae','ff7466','fff4f2',-13,19),
    'replit':('silk','ffe0ac','ffad65','fff9eb',12,-18),
    'pro':('arch','bfc9ff','8c9eef','eef1ff',-12,17),
    'dropbox':('shell','a9edff','69a4ff','fcffff',13,-16),
    'max':('sweep','ffe097','f2aa51','fff8e3',-11,17),
}

def render_crystal(name):
    shape,bright,shade,face,angle,tilt=palette[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Frost')
    scene.world.color=(.33,.36,.43)
    scene.render.engine='CYCLES';scene.cycles.samples=6 if width<500 or blank else 10
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=7;scene.cycles.diffuse_bounces=2;scene.cycles.transmission_bounces=6
    scene.cycles.caustics_reflective=False;scene.cycles.caustics_refractive=False
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.render.resolution_x=width;scene.render.resolution_y=round(width*.82);scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    bpy.ops.object.camera_add(location=(0,0,12))
    cam=bpy.context.object
    cam.data.type='ORTHO';cam.data.ortho_scale=frame
    scene.camera=cam
    lamp(-4,4,7,528,4.3)
    lamp(4,1.8,3,122,2.9)
    lamp(-1,-4,3,64,3.7)
    lamp(-4,-1,1.8,65,2.5)
    lamp(1.6,3,.5,72,2.2)
    setpiece([material(bright,.27,.10,.24),material(shade,.28,.04,.22),glass(bright,.59,.12)],shape)
    cube(name,face,shade,bright,angle,tilt)
    scene.render.filepath=os.path.join(folder,'gem-'+name+'.png')
    bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    for item in (args[2:] or palette.keys()):render_crystal(item)
