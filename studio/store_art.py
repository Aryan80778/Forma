"""Offline art for the Forma masthead, editorial price shelf and delivery key."""
import os,sys
from math import tau,cos,sin,pi,radians
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from storefront import (setup,shoot,args,group,bpy,stamp,box,dot,material,glass,
                        lamp,panel,strand,folder,logo,col)
from categories import finish

def header():
    sc=setup(12,2.57)
    # Broad molded sheets. The navigation sits over the quiet side of the mold.
    mats=[material('edf7ff',.32,.05,.1),material('bcd8ff',.3,.09,.23),
          material('d1d8ff',.32,.1,.18),material('d9eeff',.24,.16,.27)]
    bpy.ops.mesh.primitive_plane_add(size=28,location=(0,0,-1.2))
    bpy.context.object.data.materials.append(mats[1])
    for i in range(-10,11):
        def curve(u,v):
            x=22*u-11
            y=i*1.1-.26+.54*x+1.04*sin(.56*x+.18*i+.38)
            t=(v-.5)*2.44
            return x,y+.8*sin(t),-.53+.54*cos(t)+.25*sin(.73*i-.41*x)-.13*v
        panel(curve,205,46,mats[[1,3,0,0,2,2,1,3][(i+3)%8]])
    shoot(sc,'satin')

def brand(g,z,scale=1):
    top=[(-.65,.21),(-.19,.72),(.78,.72),(.43,.32),(-.22,.32),(-.22,-.15),(-.65,-.65)]
    mid=[(-.045,.13),(.48,.13),(.18,-.21),(-.34,-.21)]
    stamp([(a*scale,b*scale) for a,b in top],'ffffff',g,(-.14,.02,z),.023,.032)
    stamp([(a*scale,b*scale) for a,b in mid],'c2efff',g,(-.14,.02,z),.017,.033)

def tag(par, color, inner, front=True):
    # Sideways paper tag, rounded die cut and a real brass eyelet.
    corners=[(-1.63,.91),(.85,.91),(1.68,.21),(1.68,-.21),(.85,-.91),(-1.63,-.91)]
    stamp(corners,color,par,(0,0,0),.052,.12)
    stamp(corners,inner,par,(0,0,.130),.015,.058)
    stamp(corners,color,par,(0,0,-.126),.018,.071)
    if front: brand(par,.202,.84)
    for z in [-.20,.20]:
        strand([(1.155+.169*cos(j*tau/64),.169*sin(j*tau/64),z) for j in range(64)],.06,'e8eaff',par,True)
        dot((.129,.129,.037),'2a2f86',par,(1.155,0,z))
    if not front:
        for i in range(9):
            x=-1.31+.18*i
            box((.054 if i%3 else .103,1.22,.068),.026,'e5e8ff',par,(x,0,.193))
    else:
        for i in range(5):box((.045,.177,.049),.022,'abb9ff',par,(-1.20,.60-.30*i,.211))

def spline(points,radius,color,par):
    g=bpy.data.curves.new('Loop','CURVE')
    g.dimensions='3D'
    g.resolution_u=26
    g.bevel_depth=radius
    g.bevel_resolution=8
    shape=g.splines.new('BEZIER')
    shape.bezier_points.add(len(points)-1)
    for p,xyz in zip(shape.bezier_points,points):
        p.co=xyz
        p.handle_right_type=p.handle_left_type='AUTO'
    q=bpy.data.objects.new('Cord',g)
    bpy.context.collection.objects.link(q)
    finish(q,color,par,(0,0,0))

def tags():
    sc=setup(6.85,1.60,True)
    # Pale rear tag, bright front. The raised cord is tied to the front eyelet.
    g=group((-7,5,0),(-.70,-.03,.44))
    rear=group((-7,-14,-19),(-.14,.38,-.47),g)
    tag(rear,'929bfa','afaaff',False)
    p=group((-9,13,18),(.11,-.37,.31),g)
    tag(p,'2a40c7','344df6',True)
    spline([(1.155,0,.225),(1.42,.105,.538),(2.35,.465,.29),(3.13,.257,.011),
            (3.46,-.21,-.15),(3.13,-.65,-.24),(2.35,-.55,-.33),(1.51,-.13,-.46),(1.155,0,-.2)],
            .066,'a081ff',p)
    shoot(sc,'tags')

def link():
    sc=setup(4.8,1,True)
    p=group((-10,15,39),(0,0,0))
    for i,c in enumerate(['3765fb','85bbff']):
        q=group((24 if i else -35,0,0),((i-.5)*1.73,0,0),p)
        pts=[]
        for s in (-1,1):
            for j in range(72):
                t=pi*(j/71-.5)
                pts.append((s*(.54+.59*cos(t)),s*.59*sin(t),0))
        strand(pts,.23,c,q,True)
    shoot(sc,'link')

def code():
    sc=setup(4.6,1,True)
    g=group((-12,-17,11))
    p=[(-1.75,-1.14),(-1.75,-.39)]+[(-1.75+.355*cos(t),.355*sin(t)) for t in (pi*(j/31-.5) for j in range(32))]
    p.extend([(-1.75,1.14),(1.75,1.14),(1.75,.39)])
    p.extend([(1.75-.355*cos(t),-.355*sin(t)) for t in (pi*(j/31-.5) for j in range(32))])
    p.append((1.75,-1.14))
    stamp(p,'9362ff',g,(0,0,0),.19,.068)
    for i in range(4):
        box((.124,.34,.092),.042,'e4d5ff',g,(.765,-.84+.56*i,.276))
    for i in range(3):dot((.179,.179,.095),'fff9ff',g,(-1+i*.54,0,.282))
    shoot(sc,'code')

def invite():
    sc=setup(4.88,1,True)
    g=group((-8,17,-8),(0,-.30,0))
    box((3.87,2.65,.46),.22,'ffac36',g,(0,0,-.34))
    def flap(points,color,z):
        round_edge=[]
        for i,(x,y) in enumerate(points):
            lx,ly=points[i-1]
            rx,ry=points[(i+1)%len(points)]
            for j in range(15):
                t=j/14
                round_edge.append((x+.105*((1-t)**2*(lx-x)+t**2*(rx-x)),y+.105*((1-t)**2*(ly-y)+t**2*(ry-y))))
        stamp(round_edge,color,g,(0,0,z),.069,.05)
    flap([(-1.84,1.09),(0,2.29),(1.84,1.09)],'ffb039',-.31)
    box((3,2.16,.21),.104,'fffaf1',g,(0,.63,.014),-5)
    box((1.79,.165,.081),.039,'fbb663',g,(-.08,1.22,.146),-5)
    box((1.27,.165,.081),.039,'fbb663',g,(-.29,.82,.146),-5)
    flap([(-1.89,1.24),(0,-.19),(1.89,1.24),(1.89,-1.26),(-1.89,-1.26)],
          'ffb531',.315)
    flap([(-1.91,-1.25),(0,.10),(1.91,-1.25)],'ffca54',.49)
    shoot(sc,'invite')

if __name__=='__main__':
    for fn in (header,tags,link,code,invite):
        if not args[2:] or fn.__name__ in args[2:]: fn()

