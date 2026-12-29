"""Small, optional storefront state icons, lit like Forma's category navigation."""
from math import sin, cos, pi, tau
import os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from categories import args, box, bpy, dot, finish, group, material, mesh, photograph, strand

def stamp(points, color, parent, pos, thick, bevel):
    shape=bpy.data.curves.new('Stamp','CURVE')
    shape.dimensions='2D'
    shape.fill_mode='BOTH'
    shape.extrude=thick
    shape.bevel_depth=bevel
    shape.bevel_resolution=12
    line=shape.splines.new(type='POLY')
    line.points.add(len(points)-1)
    for p,(x,y) in zip(line.points,points):
        p.co=(x,y,0,1)
    line.use_cyclic_u=True
    obj=bpy.data.objects.new('Stamp',shape)
    bpy.context.collection.objects.link(obj)
    finish(obj,color,parent,pos)

def satchel():
    g=group((-12,18,-7),(0,-.40,0))
    # Two cord handles, a satin lining and the two parts of the Forma monogram.
    box((3.17,2.73,1.11),.235,'3e56fc',g,(0,0,0))
    box((2.84,.075,.76),.035,'2832ba',g,(0,1.35,0))
    for z,color in [(-.31,'a2c0ff'),(.31,'f4f9ff')]:
        arch=[(.735*cos(j*pi/72),1.39+.88*sin(j*pi/72),z) for j in range(73)]
        strand(arch,.122,color,g)
    top=[(-.65,.21),(-.19,.72),(.78,.72),(.43,.32),(-.22,.32),(-.22,-.15),(-.65,-.65)]
    middle=[(-.045,.13),(.48,.13),(.18,-.21),(-.34,-.21)]
    stamp(top,'ffffff',g,(-.08,0,.56),.035,.043)
    stamp(middle,'a4c9ff',g,(-.08,0,.55),.027,.044)

def magnifier():
    g=group((-14,-19,5),(-.43,.37,0))
    strand([(.90,-.90,0),(1.95,-1.95,0)],.19,'838efc',g)
    strand([(1.28,-1.28,0),(2.1,-2.1,0)],.333,'4559f9',g)
    dot((1.32,1.32,.235),'b2e5ff',g,(0,0,0))
    strand([(1.27*cos(j*tau/124),1.27*sin(j*tau/124),0) for j in range(124)],.25,'6269ff',g,True)
    strand([(.86*cos(t),.86*sin(t),.19) for t in (pi*(.6+.32*j/31) for j in range(32))],.079,'f8ffff',g)

def heart():
    g=group((-10,18,-9),(0,.12,0))
    verts, faces = [], []
    n=144
    for i in range(67):
        v=(i/66-.5)*pi
        r=cos(v)
        for j in range(n):
            a=j*tau/n
            x=1.9*r*sin(a)
            y=1.29*r*cos(a) + 1.18*((x*x+.007)**.4-.15)-.32*x*x-.39
            verts.append((x,y,.79*sin(v)))
            if i:
                p=(i-1)*n+j
                q=(i-1)*n+(j+1)%n
                faces.append((q,p,p+n,q+n))
    obj=mesh('Heart',verts,faces,material('ff3471',.245,.08,.24))
    obj.parent=g

def tick():
    g=group((-15,-22,5))
    bpy.ops.mesh.primitive_cylinder_add(vertices=100,radius=1.84,depth=.74)
    o=bpy.context.object
    bpy.ops.object.shade_smooth()
    m=o.modifiers.new('Round','BEVEL')
    m.width=.24
    m.segments=10
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
    finish(o,'10c590',g,(0,0,0))
    strand([(-.9,-.03,.43),(-.31,-.59,.43),(.88,.59,.43)],.195,'ffffff',g)

if __name__=='__main__':
    for name, fn, scale in [('bag',satchel,4.7),('search',magnifier,4.8),('saved',heart,4.6),('success',tick,4.35)]:
        if not args[2:] or name in args[2:]:
            photograph(name,fn,scale)
