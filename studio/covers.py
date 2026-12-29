"""Blender 4.3 / Cycles. See studio/README.md. Units are relative to the 6-unit frame."""
import bpy,sys,os
from math import pi, cos,sin,sqrt,radians
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
folder=os.path.abspath(args[0])
width=int(args[1])
PI=pi
def col(s):
    return [((int(s[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1]
def material(c,rough=.38,metal=.0,coat=0):
    mat=bpy.data.materials.new(c);mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    for name,value in [('Base Color',col(c)),('Metallic',metal),('Roughness',rough),('Coat Weight',coat),('Coat Roughness',.18)]:shader.inputs[name].default_value=value
    return mat
def mesh(name,vs,fs,mat,smooth=True):
    geo=bpy.data.meshes.new(name);geo.from_pydata(vs,[],fs);geo.update()
    obj=bpy.data.objects.new(name,geo)
    bpy.context.collection.objects.link(obj);obj.data.materials.append(mat)
    if smooth:
        for face in geo.polygons:face.use_smooth=True
    return obj
def keycap(w,t,b,rad,m):
    loops=[]
    for i in range(13):
        a=i*pi/24; loops.append((w/2-b+b*sin(a),-t/2+b*(1-cos(a))))
    loops.extend([(w/2-b+b*cos(a),t/2-b+b*sin(a)) for a in [i*pi/24 for i in range(13)]])
    vs=[];fs=[];n=100
    for j,(r,z) in enumerate(loops):
        for i in range(n):
            a=(i//25+i%25/24)*pi/2
            theta=(.5+i//25)*pi/2
            u=w/2-rad
            vs.append((sqrt(2)*u*cos(theta)+(r-u)*cos(a),sqrt(2)*u*sin(theta)+(r-u)*sin(a),z))
        if j:
            for i in range(n):
                k=(j-1)*n+i; l=(j-1)*n+(i+1)%n
                fs.append((k,l,l+n,k+n))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    key=mesh("Enamel",vs,fs,m)
    return key
def tile(icon,ink,angle,size,tilt):
    white='fffdf9'
    t=.415
    m=material(white if not ink else '111117',.36,.02,.09)
    key=keycap(2.42,t,.125,.585,m)
    key.location=(-.04,0,1.05)
    key.rotation_euler=(radians(-16),radians(tilt),radians(angle))
    bpy.ops.mesh.primitive_plane_add(size=1.52*size)
    decal=bpy.context.object;decal.parent=key;decal.location=(0,0,t/2+.001)
    mat=material('ffffff')
    nt=mat.node_tree
    nt.nodes.clear(); node=nt.nodes.new
    img=node('ShaderNodeTexImage');img.image=bpy.data.images.load(os.path.join(folder,icon+'.png'))
    emit=node('ShaderNodeEmission'); emit.inputs['Strength'].default_value=.96
    nt.links.new(img.outputs['Color'],emit.inputs['Color'])
    transp=node('ShaderNodeBsdfTransparent')
    mix=node('ShaderNodeMixShader')
    nt.links.new(img.outputs['Alpha'],mix.inputs[0]);nt.links.new(transp.outputs[0],mix.inputs[1]);nt.links.new(emit.outputs[0],mix.inputs[2])
    out=node('ShaderNodeOutputMaterial'); nt.links.new(mix.outputs[0],out.inputs[0])
    decal.data.materials.append(mat)
def panel(fn,nu,nv,m,smooth=True):
    vs=[];fs=[]
    for i in range(nu+1):
        for j in range(nv+1):
            vs.append(fn(i/nu,j/nv))
            if i and j:
                k=i*(nv+1)+j;fs.append((k-nv-2,k-1,k,k-nv-1))
    return mesh("Fold",vs,fs,m,smooth)
def backdrop(shape,c,d,flip=1):
    m=material(c,.32,.08,.1); m2=material(d,.31,.11,.17)
    def ground(u,v):
        return ((u-.5)*16,(v-.5)*16,-.48)
    panel(ground,1,1,m)
    if shape=='tide':
        for i in range(24):
            def ribbon(u,v):
                x=u*11-5.5
                offset=i*.46-5.5
                slope=.25*x*flip+.6*sin(.93*x+.22*offset)
                a=v*1.15*pi
                return (x,slope+offset-.25*cos(a),-.08+.26*sin(a)+.45*cos(i*.43+1.4+x*.4))
            panel(ribbon,105,20,m2 if i<15 else m)
    if shape=='fan':
        for i in range(30):
            def leaf(u,v):
                a=(u+i)/30*2*pi; r=.03+v*8
                return (-.5+r*sin(a+.16*r),-.6+r*cos(a+.16*r),-.2+.12*r*(1-u)+.019*cos(a*3)*r)
            panel(leaf,4,64,m2)
    if shape=="folds":
        for i in range(20):
            def slat(u,v):
                x=12*u-6; y=.59*i-5.9+.65*v
                return (.87*x+.5*y, -.5*x+.87*y, -.15+.45*v+.2*sin(x*.75+2.5*v+.6*i))
            panel(slat,72,14,m if i%3==0 else m2)
    if shape=="dune":
        def cloth(u,v):
            x=u*10-5; y=v*10-5; t=y+.68*sin(1.13*x+.63*y)+.3*x
            return (x,y,-.05+.39*cos(2.5*t)+.19*sin(4.8*t+.75*x))
        panel(cloth,200,240,m2)
    if shape in ('groove','pillows'):
        for i in range(18):
            def ring(u,v):
                a=u*2*pi
                if shape=='groove':
                    b=v*1.25*pi-.32;r=.35+i*.31+.175*cos(b)
                    return (-.15+r*cos(a),.95+r*sin(a),-.05+.2*sin(b)+.35*sin(r*1.65+a))
                b=v*pi; r=1.0+i*1.16+.698*cos(b)
                return (-1.65+r*cos(a),1.94+r*sin(a)*.87,-.4+.85*sin(b)+.2*sin(4*a+r))
            panel(ring,144,24,m if i%4<2 else m2)
def lamp(x,y,z,power,size,color='ffffff'):
    bpy.ops.object.light_add(type='AREA', location=(x,y,z))
    o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size
    o.data.color=col(color)[:3];o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
def render(name,icon,shape,bright,shade,angle,tilt,ink=False,size=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.27,.27,.27)
    scene.render.engine='CYCLES';scene.cycles.samples=6 if width<700 else 36;scene.cycles.use_denoising=False
    scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.render.resolution_x=width;scene.render.resolution_y=round(width*.732);scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    bpy.ops.object.camera_add(location=(0,0,12));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=6
    scene.camera=camera
    lamp(-4,4,7,665,3.9)
    lamp(4,2.3,4,160,3.7)
    lamp(-2,-4.5,2,55,3)
    backdrop(shape,bright,shade,1 if angle>0 else -1)
    tile(icon,ink,angle,size,tilt)
    scene.render.filepath=os.path.join(folder,'out-'+name+'.png')
    bpy.ops.render.render(write_still=True)
products={
    'plus':('openai','tide','b5efdb','82d7bb',12,-12),
    'claude':('claude','fan','ffc7a4','ffb98d',-10,12,False,1.06),
    'gemini':('gemini','pillows','88aeff','c395fb',9,-14,False,1.09),
    'spotify':('spotify','groove','51c77c','89dd8a',-10,14,True,1.04),
    "figma":("figma","dune","fec3ce","eeaacc",-10,-12,True,1),
    "cursor":("cursor","folds","8e91a3","bac0cd",10,12),
    "perplexity":("perplexity","tide","8ae9f2","5bc2ce",-10,10),
    "notion":("notion","pillows","ffcb6d","ffe08f",11,-12),
    "go":("openai","fan","b3ccff","90c6ff",-9,-11),
    "firefly":("firefly","groove","ff9a67","f98175",11,13,False,1.12),
    "copilot":("copilot","folds","9584e3","c9baf9",-12,11),
    "youtube":("youtube","dune","f18c7e","fe7270",10,-10,False,1.08),
    "replit":("replit","pillows","edbd97","ff975e",-11,12,False,1.06),
    "pro":("openai","groove","9d9eac","b3bdcf",12,-11),
    "dropbox":("dropbox","folds","4776f7","8bbdff",-10,12,False,1.05),
    "max":("claude","dune","f6d4a4","ffbd88",9,12,False,1.04),
}
if __name__=='__main__':
    for key in (args[2:] or products.keys()):render(key,*products[key])
