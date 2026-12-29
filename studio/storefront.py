"""Still-life photography for the static storefront. Runs offline in Blender 4.3."""
import os
import sys
from math import sin, cos, pi, tau, radians
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from covers import bpy, width, args, folder, col, material, lamp, panel, keycap
from crystal import logo, glass
from categories import group, box, dot, strand
from feedback import stamp

# mark, set, highlight, midtone, accent, roll, yaw, mark width, face
covers = {
    'plus': ('openai','waves','b6ffef','55dcba','29c79f',11,-14,1.61,'ffffff'),
    'claude': ('claude','petals','ffdaaa','ffa367','f9894e',-11,14,1.70,'fffdfa'),
    'gemini': ('gemini','silk','a3caff','9779ff','ec9aff',9,-15,1.69,'fcfcff'),
    'spotify': ('spotify','vinyl','8bf69a','46d781','07975c',-10,16,1.64,'101c22'),
    'go': ('openai','halo','b2e2ff','6da5ff','4478f4',-11,12,1.60,'ffffff'),
    'firefly': ('firefly','fans','ffc59b','ff6862','fb4940',9,-13,1.84,'fffafb'),
    'copilot': ('copilot','sheets','eaccff','b798ff','7766ff',-9,16,1.67,'fffcff'),
    'music': ('applemusic','ripple','ffc1c9','ff8f9e','fd5981',12,-14,1.62,'fffafa'),
    'figma': ('figma','silk','ffd3de','ff9ebf','fc759f',-11,12,1.68,'23202b'),
    'cursor': ('cursor','sheets','dce9fe','a6b5d2','808fac',11,-14,1.63,'fbfcff'),
    'perplexity': ('perplexity','vinyl','acf9ff','61d6e4','0da8ba',10,14,1.72,'ffffff'),
    'notion': ('notion','waves','ffebac','ffcc58','ffad30',-10,-12,1.54,'fffffd'),
    'youtube': ('youtube','ripple','ffab94','ff7575','fa464e',11,13,1.76,'fffafa'),
    'pro': ('openai','sheets','cbcdff','8c93d7','5c63af',-10,-13,1.60,'ffffff'),
    'dropbox': ('dropbox','petals','bde5ff','78a5ff','4992ff',-9,13,1.72,'ffffff'),
    'max': ('claude','halo','ffe2aa','ffb361','fb974e',11,-15,1.71,'fffdfb'),
}
def setup(span, ratio, transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.world=bpy.data.worlds.new('Soft daylight')
    sc.world.color=(.295,.307,.345)
    sc.render.engine='CYCLES'
    sc.cycles.samples=int(os.environ.get('SAMPLES', '8' if width<500 else '18'))
    sc.cycles.use_denoising=False
    sc.cycles.max_bounces=6
    sc.cycles.transmission_bounces=5
    sc.cycles.diffuse_bounces=2
    sc.cycles.caustics_reflective=False
    sc.cycles.caustics_refractive=False
    sc.view_settings.view_transform='Khronos PBR Neutral'
    sc.render.resolution_x=width
    sc.render.resolution_y=round(width/ratio)
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.film_transparent=transparent
    bpy.ops.object.camera_add(location=(0,0,18))
    sc.camera=bpy.context.object
    sc.camera.data.type='ORTHO'
    sc.camera.data.ortho_scale=span
    lamp(-4.5,4.9,7,617,4.1,'fffdf8')
    lamp(4.2,1.8,4.1,170,2.9,'f6faff')
    lamp(-1,-4,3.2,53,3.8)
    lamp(-4,-1,1.9,52,2.95)
    lamp(2,3.7,1.4,72,2.45)
    return sc

def shoot(sc, name):
    sc.render.filepath=os.path.join(os.environ.get('OUTPUT',folder),name+'.png')
    bpy.ops.render.render(write_still=True)

def porcelain(mark, tint, angle, yaw, scale, face):
    # A satin ceramic key floating on a transparent dyed glass foot.
    g=group((-17,yaw,angle),(-.085,.02,1.26))
    def solid(side,depth,radius,edge,finish,z):
        k=keycap(side,depth,edge,radius,finish)
        k.parent=g
        k.location=(0,0,z)
    deep=mark in ('figma','spotify')
    solid(2.75,.69,.762,.201,glass(tint,.82,.057),-.068)
    solid(2.57,.4,.665,.13,material('263044' if deep else tint,.2,.26,.27),-.011)
    solid(2.48,.29,.622,.138,material(face,.3,.06,.13),.138)
    logo(mark,scale,g,.330)
    glyph=bpy.context.object
    tree=glyph.data.materials[0].node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Coat Weight'].default_value=.03
    bs.inputs['Metallic'].default_value=.01
    bs.inputs['Specular IOR Level'].default_value=.08
    colors={'openai':'101320','claude':'d66339','spotify':'08c95f','firefly':'f93221','applemusic':'ff2a55','copilot':'1b1b37'}
    if mark in colors:
        for link in list(bs.inputs['Base Color'].links): tree.links.remove(link)
        bs.inputs['Base Color'].default_value=col(colors[mark])
    if mark=='firefly':
        glyph.scale.z=.25
        glyph.location.z=.296
    if mark in ('gemini','figma'):
        glyph.scale.z=.67
        glyph.location.z=.316
        if mark=='figma':
            # Don't wrap the red upper edge of the decal onto the green foot.
            texture=bs.inputs['Base Color'].links[0].from_node
            texture.extension='EXTEND'
        bs.inputs['Emission Strength'].default_value=.23
        tree.links.new(bs.inputs['Base Color'].links[0].from_socket,bs.inputs['Emission Color'])

def set_design(shape, sun, mid, deep):
    frost=material(sun,.27,.09,.21)
    pigment=material(mid,.26,.08,.26)
    shade=material(deep,.32,.075,.21)
    gel=glass(sun,.48,.15)
    bpy.ops.mesh.primitive_plane_add(size=25,location=(0,0,-1.27))
    bpy.context.object.data.materials.append(pigment)
    if shape=='waves':
        # Following the spine of each mold, the crest widens closer to camera.
        for i in range(-8,9):
            def wave(u,v):
                x=11*u-5.5
                d=i*.655
                t=(v-.5)*pi*.93
                y=d+.37*x+.52*sin(x*.99+.32*d+.54)
                return x,y+.405*sin(t),-.67+.605*cos(t)+.19*cos(d*.89-x*.72)-.07*v
            panel(wave,145,28,[pigment,pigment,gel,frost,pigment,shade,gel][(i+3)%7])
    elif shape in ('petals','fans'):
        count=23 if shape=='petals' else 34
        for i in range(count):
            def blade(u,v):
                r=.04+u*8
                a=tau*(i+1.09*v)/count + (-.26 if shape=='petals' else .17)*r
                return r*cos(a)-.32,r*sin(a)-.42,-.4+.08*r*sin(pi*v)+v*.32+.15*sin(a*2.72+r*.55)
            panel(blade,100,27,[pigment,pigment,frost,pigment,pigment,gel][i%6] if shape=='petals' else [pigment,gel,shade,pigment][i%4])
    elif shape=='silk':
        for i in range(-6,7):
            def satin(u,v):
                x=11*u-5.5
                d=i*.90
                t=(v-.5)*pi
                y=d+.5*x+.68*cos(x*1.24+.5*d+2.8)
                return x,y+.56*sin(t),-.61+.55*cos(t)+.28*sin(d*.75+x*1.3)-.1*v
            panel(satin,144,32,[pigment,pigment,shade,frost,frost,pigment,gel,frost,shade,pigment][(i+5)%10])
    elif shape=='ripple':
        def fabric(u,v):
            x,y=12*u-6,12*v-6
            p=y+.53*sin(1.25*x+.68*y)-.35*x
            return x,y,-.24+.33*cos(2.6*p)+.16*cos(4.8*p+.68*x)
        panel(fabric,252,202,pigment)
    elif shape in ('vinyl','halo'):
        for i in range(16):
            def ring(u,v):
                a=u*tau
                t=(v-.5)*pi
                r=.23+.535*i+.32*sin(t)
                if shape=='vinyl':
                    return .62+r*cos(a),.89+r*sin(a),-.29+.33*cos(t)+.25*cos(2*a+.69*i)
                r*=1.45
                # Keep the center of the radial mold just outside the crop.
                return -2.93+r*cos(a),2.51+.89*r*sin(a),-.36+.46*cos(t)+.15*cos(3*a-i*.58)
            panel(ring,164,27,[pigment,pigment,frost,gel,shade,pigment][i%6])
    elif shape=='sheets':
        for i in range(-10,11):
            def fold(u,v):
                x=11*u-5.5
                d=.585*i
                y=d+.72*v+.31*sin(1.24*x+.42*d)
                return .79*x+.61*y,-.61*x+.79*y,-.44+.6*v+.21*cos(x-.77*d)+.095*sin(pi*v)
            panel(fold,112,16,[pigment,gel,frost,pigment,shade,pigment][i%6])

def product(key):
    mark,form,bright,pigment,dark,angle,tilt,size,face=covers[key]
    sc=setup(6.71,1.60)
    set_design(form,bright,pigment,dark)
    porcelain(mark,bright,angle,tilt,size,face)
    shoot(sc,key)

if __name__=='__main__':
    for key in args[2:] or covers.keys():
        product(key)

