"""Small sculpted objects for Forma, rendered with alpha at 4x icon size."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from covers import *
from math import tau
def group(angles,xyz=(0,0,0),par=None):
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    obj=bpy.context.object
    if par:obj.parent=par
    obj.rotation_euler=[radians(deg) for deg in angles];obj.location=xyz
    return obj
def finish(obj,color,par,xyz):
    obj.data.materials.append(material(color,.285,.105,.18));obj.parent=par;obj.location=xyz
    return obj
def box(dims,bevel,color,par,xyz,rotate=0):
    bpy.ops.mesh.primitive_cube_add()
    o=bpy.context.object;o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bpy.ops.object.shade_smooth()
    m=o.modifiers.new('Radius','BEVEL');m.width=bevel;m.segments=9
    n=o.modifiers.new('Normals','WEIGHTED_NORMAL');n.keep_sharp=True
    o.rotation_euler.z=radians(rotate)
    return finish(o,color,par,xyz)
def dot(dims,color,par,xyz):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32)
    o=bpy.context.object;o.scale=dims;bpy.ops.object.shade_smooth()
    return finish(o,color,par,xyz)
def strand(coords,r,color,par,loop=False):
    c=bpy.data.curves.new('Wire','CURVE');c.dimensions='3D'
    c.bevel_depth=r;c.bevel_resolution=10
    s=c.splines.new(type='POLY');s.points.add(len(coords)-1)
    for p,pt in zip(s.points,coords):p.co=(*pt,1)
    s.use_cyclic_u=loop
    o=bpy.data.objects.new('Wire',c);bpy.context.collection.objects.link(o)
    finish(o,color,par,(0,0,0))
    if not loop:
        for i in [0,-1]:dot((r,r,r),color,par,coords[i])
def all_tiles(colors=('596cff','3f5afb','5779ff','89bcff')):
    g=group((-12,-17,6))
    for (x,y),c in zip([(-1,1),(-1,-1),(1,-1),(1,1)], colors):
        q=keycap(1.74,.53,.14,.474,material(c,.24,.08,.25))
        q.parent=g;q.location=(x*.97,y*.97,.27 if x==y==1 else 0)
        if x==y==1:q.rotation_euler.z=-.25
def ai():
    g=group((-4,13,7),(0,-.13,0))
    pts=[]
    for j in range(320):
        t=j*tau/320
        pts.append((.55*(sin(t)+2*sin(2*t)),.55*(-cos(t)+2*cos(2*t)),.51*sin(3*t)))
    strand(pts,.39,'9760ff',g,True)
def design():
    g=group((-9,-11,-9),(-.32,-1.04,0))
    for i,(angle,tone,tip) in enumerate([(59,'a44194','ac6cf8'),(27,'ee5869','ff7b98'),(-6,'ff6527','ffaf29'),(-37,'fc507d','ff8fba')]):
        f=group((0,0,-angle),(0,0,i*.34-.4),g)
        box((1.19,3.15,.34),.169,tone,f,(0,.98,0))
        box((1.19,1.03,.34),.169,tip,f,(0,2.28,.005))
        box((1.19,.92,.34),.169,'fff1da',f,(0,-.13,.008))
        dot((.17,.17,.09),'994a41',f,(0,-.09,.17))
def work():
    g=group((-13,18,-7),(0,-.08,0))
    box((4,2.9,.44),.2,'fd9c08',g,(0,0,-.45))
    box((1.94,.89,.39),.18,'ffac13',g,(-1.018,1.38,-.45))
    for j in range(2):box((3.52,2.42,.16),.078,['c5e2fe','fffaff'][j],g,(0,.195-j*.08,-.13+.25*j),(-1)**j*4)
    flap=group((13,0,0),(0,-.275,.57),g)
    box((4.02,2.46,.50),.247,'ffbf1e',flap,(0,0,0))
    box((1.14,.26,.15),.073,'fff0b2',flap,(-.97,.48,.26))
def code():
    g=group((-13,-17,8))
    box((4.16,3.18,.82),.41,'04aaad',g,(0,0,0))
    strand([(-.99,.59,.47),(-.38,-.03,.47),(-.99,-.61,.47)],.18,'ffffff',g)
    strand([(.10,-.61,.47),(1.05,-.61,.47)],.18,'efffff',g)
def music():
    g=group((-8,22,-12),(0,-.04,0))
    strand([(1.67*cos(t),1.67*sin(t),0) for t in [j*pi/72 for j in range(73)]],.25,'fb3988',g)
    for sign in [-1,1]:
        f=group((0,0,-sign*8),(sign*1.62,-.79,0),g)
        dot((.54,1,.91),'fa347e',f,(0,0,0))
        dot((.4,1.04,1),'ff91be',f,(-sign*.41,0,0))
        dot((.27,.65,.74),'c7195a',f,(-sign*.58,0,0))
        dot((.46,.73,.80),'ff5297',f,(sign*.08,0,0))
def photograph(name, create, scale):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Sky');scene.world.color=(.45,.44,.50)
    scene.render.engine='CYCLES';scene.cycles.samples=18;scene.cycles.use_denoising=False
    scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.render.resolution_x=width;scene.render.resolution_y=width;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
    bpy.ops.object.camera_add(location=(0,0,12));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=scale
    scene.camera=camera
    lamp(-4,4,7,635,4.1)
    lamp(3.7,3.1,2.8,142,3.6)
    lamp(-2,-4,2,46,3.8)
    lamp(-1,4,-3,236,4.2)
    create()
    scene.render.filepath=os.path.join(folder,name+'.png')
    bpy.ops.render.render(write_still=True)

def coral_tiles():
    all_tiles(('f48b89', 'b43957', 'e45961', 'ffc995'))

if __name__ == '__main__':
    signature = args[2:] == ['signature']
    names = ['all', 'ai', 'design', 'work', 'code', 'media']
    first = coral_tiles if signature else all_tiles
    for i,create in enumerate([first,ai,design,work,code,music]):
        name = names[i] if signature else 'cat-'+str(i)
        photograph(name,create,[4.65,4.62,5.21,4.96,4.98,4.97][i])
