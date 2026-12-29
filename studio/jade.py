"""Offline Blender scenes for Forma's mark, buttons, and product sheets."""
import os
import sys
from math import sin, cos, tau, pi, radians
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storefront import (bpy, args, covers, material, lamp, panel, setup, shoot, porcelain,
                        group, keycap, box, dot, strand, stamp)

def tile(name):
    # The same physical product as in the catalog, brought forward and seen
    # more directly. Leave the edges clear so the shadow can fall on the set.
    mark, form, bright, pigment, dark, angle, tilt, size, face = covers[name]
    sc = setup(3.67, 1, True)
    bpy.ops.mesh.primitive_plane_add(size=18, location=(0, 0, -.82))
    bounce = bpy.context.object
    bounce.data.materials.append(material(bright, .35, .025))
    bounce.visible_camera = False
    bounce.visible_transmission = False
    lamp(2.65, -.3, .72, 74, 1.7, bright)
    porcelain(mark, bright, angle * .82, tilt * .64, size, face)
    mount = next(item for item in sc.objects if item.type == 'EMPTY')
    mount.location = (0, 0, 1.2)
    mount.rotation_euler.x = radians(-14)
    shoot(sc, name)

def pearl_set(pattern):
    # A small family of pearl backdrops. The product supplies the colour in CSS.
    sc = setup(11.65, 1.32)
    pearl = material('e9e9e9', .3, .079, .22)
    edge = material('f7f7f7', .215, .18, .24)
    frost = material('e5e5e5', .21, .08, .16)
    bpy.ops.mesh.primitive_plane_add(size=25, location=(0, 0, -.93))
    bpy.context.object.data.materials.append(pearl)
    if pattern == 'nacre':
        # The lathe has a slightly irregular rim to avoid a flat bullseye.
        for i in range(14):
            def crest(u, v):
                a = u * tau
                t = (v - .5) * pi * .969
                bias = .12 * sin(a * 3 + .4 * i) + .148 * sin(a * 2 - .09 * i)
                r = 1.26 + i * .623 + .38 * sin(t) + bias
                z = -.34 + .37 * cos(t) - .179 * v + .159 * sin(a * 2 - i * .42)
                return r * cos(a), .866 * r * sin(a) + .2, z
            panel(crest, 152, 29, (pearl, pearl, edge, frost, pearl)[i % 5])
    elif pattern == 'bloom':
        for i in range(21):
            def petal(u, v):
                r = .38 + 8.4*u
                a = tau * (i + v * 1.065) / 21 - .24*r
                z = -.46 + .21 * v + .059 * r * sin(pi * v) + .135 * sin(3*a+r*.35)
                return r*cos(a), r*sin(a), z
            panel(petal, 124, 27, (pearl, edge, pearl, frost, pearl, pearl, edge)[i % 7])
    elif pattern == 'swell':
        for i in range(-10, 11):
            def billow(u, v):
                x, d = u*16-8, i*.92
                t = (v - .5) * pi * .962
                y = d + .42*x + 1.1*sin(.75*x-.23*d+.1) + .708*sin(t)
                z = -.39 + .503*cos(t) + .247*cos(.815*x+.36*d) - .16*v
                return x, y, z
            panel(billow, 170, 33, (pearl, edge, frost, pearl, pearl)[i % 5])
    shoot(sc, pattern)

def fabric(label):
    # Pale satin in the masthead. A smaller, more reflective teal weave on the bag.
    dark = label == 'jade'
    sc = setup(11.8, 3.3 if dark else 2.74)
    yarn = ('005b54', '007b70', '006a60', '017c6d') if dark else (
        'cef3e7', '99d9c8', 'fbfbec', 'dfeee4')
    mats = [material(c, .34 if dark else .28, .19 if dark else .045, .2) for c in yarn]
    bpy.ops.mesh.primitive_plane_add(size=27,location=(0,0,-1.6))
    bpy.context.object.data.materials.append(mats[0])
    step = .8 if dark else 1.12
    for i in range(-11, 12):
        def fold(u,v):
            x = 21 * u - 10.5
            s = i * step
            t = (v - .5) * 2.85
            spine = -.18 + s + .52*x + 1.12*sin(.57*x + .16*i + .15)
            y = spine + (.615 if dark else .746) * sin(t)
            z = -.62 + (.33 if dark else .46) * cos(t) + .28 * sin(.45*i - .36*x) - .09*v
            return x, y, z
        panel(fold, 195, 42, mats[[0, 0, 1, 0, 2, 2, 3, 0][(i+2)%8]])
    shoot(sc, label)

def assortment():
    p = group((-13, -17, 7))
    for x, y, c in [(-1, 1, '9465ff'), (-1, -1, 'ff5768'), (1, -1, '23c8af'), (1, 1, 'ffb432')]:
        tile = keycap(1.74, .53, .14, .474, material(c, .23, .08, .28))
        tile.parent = p
        tile.location = (x * .97, y * .97, .27 if x == y == 1 else 0)
        if x == y == 1: tile.rotation_euler.z = -.25

def calendar():
    g = group((-14, -13, 9), (0, -.13, 0))
    box((3.82, 3.50, .63), .312, '1ba798', g, (0, 0, -.22))
    box((3.74, 3.3, .4), .195, 'd8ebe9', g, (0, -.12, .13))
    box((3.71, 3.17, .27), .132, 'f8fbff', g, (0, -.14, .32))
    box((3.83, .99, .54), .254, '0ca594', g, (0, 1.165, .217))
    for x in [-.97, .97]:
        strand([(x, 1.398 + .582*cos(t), -.05 + .634*sin(t)) for t in
                [j*pi/49 for j in range(50)]], .182, '6c8393', g)
        dot((.24,.21,.072), '096c61', g, (x,1.398,.506))
    for i in range(2):
        for j in range(3):
            box((.53,.436,.137), .065, '00a993' if (i,j)==(0,2) else '80a6a3', g,
                (.929*(j-1), .057-i*.876, .494))

def lightning():
    g = group((-7, 14, -7))
    pts = [(-.34,1.99), (1.28,1.99), (.21,.39), (1.46,.39), (-.66,-2.02),
           (-.24,-.313), (-1.435,-.313)]
    stamp(pts, 'ff9310', g, (0,0,-.163), .18, .11)
    stamp(pts, 'ffbd21', g, (0,0,.11), .19, .108)

def clock():
    g = group((-11, 14, -9))
    dot((1.95,1.95,.77), 'faac21', g, (0,0,0))
    dot((1.78,1.78,.58), 'fff4db', g, (0,0,.226))
    strand([(1.79*cos(t),1.79*sin(t),.45) for t in [tau*j/80 for j in range(80)]],
           .17, 'ffb92a', g, True)
    strand([(0,.993,.85),(0,0,.93),(.733,-.55,.91)],.144,'a85422',g)

if __name__ == '__main__':
    miniatures = {'all': assortment, 'calendar': calendar, 'instant': lightning, 'clock': clock}
    for name in args[2:]:
        if name in covers:
            tile(name)
        elif name in ('nacre', 'bloom', 'swell'):
            pearl_set(name)
        elif name in miniatures:
            sc = setup(4.64 if name != 'instant' else 4.81, 1, True)
            miniatures[name]()
            shoot(sc, name)
        else:
            assert name in ('jade','silk')
            fabric(name)
