"""Render the Forma categories and order details offline with Blender 4.3."""

import os
import sys
from math import cos, pi, radians, sin, tau

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from categories import group
from covers import col, material, mesh

dest, side, *subset = sys.argv[sys.argv.index("--") + 1 :]
size = int(side)


def finish(name):
    # Soft enamel versions for the product sheet and activation guide.
    inks = {
        "calendar": ("f06d80", "ffbc98", "be4663", "635972", "9c8da9"),
        "link": ("8146e0", "c2a7fe", "532c85", "b998f3", "a685d6"),
        "ticket": ("ffe5b3", "ffe678", "f69c25", "f69629", "e27620"),
        "invite": ("20b496", "59dfbe", "138771", "138674", "0f9475"),
        "instant": ("ffb634", "ffdd5d", "ec8316", "885224", "efa61a"),
        "clock": ("df5879", "fedec8", "b62549", "7755bb", "ac86e7"),
    }
    color, light, shadow, ink, edge = inks[name]
    swatches = {
        "color": color, "light": light, "shadow": shadow, "carbon": ink,
        "steel": edge, "ceramic": "fffcfb", "snow": "fffdfa",
    }
    return {role: material(hexcode, .31, .036, .14) for role, hexcode in swatches.items()}


def model(o, group, p, rot=(0, 0, 0)):
    o.parent = group
    o.location = p
    o.rotation_euler = [radians(a) for a in rot]
    return o


def softbox(x, y, z, sx, sy, w, tint="ffffff"):
    bpy.ops.object.light_add(type="AREA", location=(x, y, z))
    lamp = bpy.context.object
    lamp.data.energy = w
    lamp.data.color = col(tint)[:3]
    lamp.data.shape = "RECTANGLE"
    lamp.data.size = sx
    lamp.data.size_y = sy
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()


def studio(name):
    global mats
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("Soft grey")
    sc.world.color = (0.29, 0.29, 0.29)
    sc.render.engine = "CYCLES"
    sc.cycles.samples = int(os.environ.get("SAMPLES", "160"))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 5
    sc.cycles.diffuse_bounces = 2
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.render.resolution_x = size
    sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.film_transparent = True
    bpy.ops.object.camera_add(location=(0, 0, 14))
    cam = bpy.context.object
    sc.camera = cam
    cam.data.type = "ORTHO"
    if name in topics:
        softbox(-4.6, 5.8, 5.1, 5.6, 4.8, 472, "fffdf9")
        softbox(4.2, 2.4, 3.9, 2.65, 5.2, 139, "f6f9ff")
        softbox(0.5, 4.8, -1.6, 6.3, 1.33, 288, "fffaf1")
        softbox(-4.2, -2.5, 1.4, 1.47, 5, 73, "ffffff")
        softbox(2.7, -4.4, 2.8, 3.6, 2.6, 74, "fffaf2")
        softbox(0.3, 0.42, 7.3, 3.6, 4.0, 93)
        mats = satin()
    else:
        softbox(-4.6, 5.8, 5.1, 5.1, 3.8, 620, "fffdf9")
        softbox(4.2, 2.4, 3.9, 1.69, 4.6, 185, "f6f9ff")
        softbox(0.5, 4.8, -1.6, 6.3, 0.84, 330, "fffaf1")
        softbox(-4.2, -2.5, 1.4, 0.48, 5, 72, "ffffff")
        softbox(2.7, -4.4, 2.8, 3.6, 2.6, 91, "fffaf2")
        softbox(0.3, 0.42, 7.3, 3.6, 4.0, 129)
        mats = finish(name)
    return sc


# A rounded plan and a separate radius for the machined edge.
def tile(g, p, w, h, d, r, b, mat, rot=(0, 0, 0)):
    assert b <= min(d / 2, r)
    vs, fs = [], []
    rings = []
    segments = 16
    n = 4 * (segments + 1)
    for j in range(10):
        a = j * pi / 18
        rings.append((b * (1 - sin(a)), -d / 2 + b * (1 - cos(a))))
    for j in range(10):
        a = j * pi / 18
        rings.append((b * (1 - cos(a)), d / 2 - b + b * sin(a)))
    for j, (offset, z) in enumerate(rings):
        for quadrant in range(4):
            ox = (w / 2 - r) * (1 if quadrant in (0, 3) else -1)
            oy = (h / 2 - r) * (1 if quadrant in (0, 1) else -1)
            for k in range(segments + 1):
                a = (quadrant + k / segments) * pi / 2
                vs.append((ox + (r - offset) * cos(a), oy + (r - offset) * sin(a), z))
        if j:
            for i in range(n):
                a = (j - 1) * n + i
                t = (j - 1) * n + (i + 1) % n
                fs.append((a, t, t + n, a + n))
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    return model(mesh("Contour", vs, fs, mats[mat]), g, p, rot)


def dot(g, p, r, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24)
    obj = bpy.context.object
    obj.scale = r
    obj.data.materials.append(mats[mat])
    bpy.ops.object.shade_smooth()
    return model(obj, g, p)


def pipe(g, coords, r, mat, loop=False):
    c = bpy.data.curves.new("Band", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 10
    s = c.splines.new(type="POLY")
    s.points.add(len(coords) - 1)
    for pt, pos in zip(s.points, coords):
        pt.co = (*pos, 1)
    s.use_cyclic_u = loop
    o = bpy.data.objects.new("Band", c)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mats[mat])
    model(o, g, (0, 0, 0))
    if not loop:
        for i in [0, -1]:
            dot(g, coords[i], (r, r, r), mat)


def satin():
    # Local colour falloff from the upper left keeps the folded surfaces clear
    # on a small screen without chrome, glitter or a painted-on outline.
    colors = {
        "orange": ("f05311", "ff9951"),
        "apricot": ("fa8524", "ffd378"),
        "orangeBase": ("e54510", "ff7126"),
        "pink": ("f05872", "ffa3b2"),
        "cherry": ("c72c58", "f35678"),
        "petal": ("ff8eab", "ffe4d5"),
        "paper": ("ffede2", "fffbf6"),
        "paper2": ("eda672", "ffdeba"),
        "lilac": ("7647da", "c8a2ff"),
        "lavender": ("9152db", "efafff"),
        "iris": ("5927c1", "9953f7"),
        "mint": ("039682", "68e4c4"),
        "leaf": ("068470", "2fc0a5"),
        "berry": ("e23763", "ff8fa2"),
        "rose": ("b12350", "e92c62"),
        "honey": ("ff9821", "ffdb6e"),
        "toffee": ("e6670b", "ffb729"),
        "snow": ("fffaf9", "ffffff"),
    }
    mats = {}
    for k, (a, b) in colors.items():
        m = material(a, 0.334, 0, 0.194)
        tree = m.node_tree
        sh = tree.nodes["Principled BSDF"]
        sh.inputs["Specular IOR Level"].default_value = 0.32
        sh.inputs["Subsurface Weight"].default_value = 0.019
        sh.inputs["Subsurface Scale"].default_value = 0.13
        sh.inputs["Coat Roughness"].default_value = 0.245
        sh.inputs["Sheen Weight"].default_value = 0.041
        tex = tree.nodes.new("ShaderNodeTexCoord")
        weight = tree.nodes.new("ShaderNodeVectorMath")
        weight.operation = "DOT_PRODUCT"
        weight.inputs[1].default_value = (-0.32, 0.66, 0.22)
        tree.links.new(tex.outputs["Generated"], weight.inputs[0])
        mix = tree.nodes.new("ShaderNodeMapRange")
        mix.inputs[1].default_value = -0.13
        mix.inputs[2].default_value = 0.93
        mix.interpolation_type = "SMOOTHSTEP"
        tree.links.new(weight.outputs[1], mix.inputs[0])
        tint = tree.nodes.new("ShaderNodeMixRGB")
        tint.inputs[1].default_value = col(a)
        tint.inputs[2].default_value = col(b)
        tree.links.new(mix.outputs[0], tint.inputs[0])
        tree.links.new(tint.outputs[0], sh.inputs["Base Color"])
        mats[k] = m
    return mats


# A smooth padded volume, with independent corner and profile curves.
def cushion(g, p, w, h, d, mat, s=0.48, q=0.56, rot=(0, 0, 0)):
    vs, fs = [], []
    n = 96

    def power(v, k):
        return (1 if v >= 0 else -1) * abs(v) ** k

    for j in range(49):
        a = (j / 48 - 0.5) * pi
        radius = power(cos(a), q)
        z = d * 0.5 * power(sin(a), q)
        for i in range(n):
            b = i * tau / n
            vs.append((w * 0.5 * radius * power(cos(b), s), h * 0.5 * radius * power(sin(b), s), z))
            if j:
                u = (j - 1) * n + i
                v = (j - 1) * n + (i + 1) % n
                fs.append((u, v, v + n, u + n))
    return model(mesh("Soft square", vs, fs, mats[mat]), g, p, rot)


def all_tiles():
    g = group((-13, -13, 7))
    for (x, y), color in zip(
        [(-1, 1), (1, 1), (-1, -1), (1, -1)], ["orange", "apricot", "orangeBase", "orange"]
    ):
        lift = x == y == 1
        p = group(
            (0, 0, -16 if lift else 0),
            (x * 1.007 + (0.151 if lift else 0), y * 1.006, 0.33 if lift else 0),
            g,
        )
        tile(p, (0, 0, 0), 1.813, 1.813, 0.704, 0.536, 0.326, color)
        tile(p, (0, 0, 0.284), 1.704, 1.704, 0.202, 0.514, 0.10, color)


def knot():
    # Sweep a shallow five-lobed section around one closed trefoil.
    g = group((-9, 10, 4))
    pts = []
    n = 300
    m = 68
    for i in range(n):
        t = tau * i / n
        pts.append(
            Vector(
                (
                    0.58 * (sin(t) + 2 * sin(2 * t)),
                    0.58 * (-cos(t) + 2 * cos(2 * t)),
                    0.512 * sin(3 * t),
                )
            )
        )
    vs = []
    fs = []
    for i in range(n):
        tangent = (pts[(i + 1) % n] - pts[i - 1]).normalized()
        wide = tangent.cross(Vector((0, 0, 1))).normalized()
        out = tangent.cross(wide).normalized()
        for j in range(m):
            t = j * tau / m
            r = 0.392 * (1 + 0.087 * cos(5 * t - 2 * tau * i / n))
            vs.append(tuple(pts[i] + r * (cos(t) * wide + sin(t) * out)))
            a = i * m + j
            b = i * m + (j + 1) % m
            c = ((i + 1) % n) * m + (j + 1) % m
            d = ((i + 1) % n) * m + j
            fs.append((a, b, c, d))
    model(mesh("Fluted ribbon", vs, fs, mats["lilac"]), g, (0, 0, 0))


def design():
    g = group((-11, -14, -7))
    colors = [("iris", "lavender"), ("orange", "apricot"), ("berry", "pink")]
    for i, ((tone, pale), angle) in enumerate(zip(colors, [46, 7, -32])):
        p = group((0, 0, -angle), (0, 0, i * 0.365 - 0.38), g)
        # The back leaves stop under the pivot. The top leaf has a cream clasp.
        front = i == 2
        tile(
            p,
            (0, 1.132 if front else 1.31, 0),
            1.38,
            3.66 if front else 3.3,
            0.335,
            0.29,
            0.153,
            tone,
        )
        tile(p, (0, 2.406, 0.075), 1.381, 1.087, 0.204, 0.244, 0.101, pale)
        tile(p, (0, 1.531, 0.13), 1.38, 0.666, 0.12, 0.068, 0.059, ("lilac", "honey", "petal")[i])
        if front:
            tile(p, (0, 0, 0.091), 1.383, 1.37, 0.218, 0.265, 0.109, "paper")
            dot(p, (0, 0.005, 0.198), (0.205, 0.205, 0.116), "cherry")


def work():
    g = group((-14, 17, -8))
    tile(g, (0, 0, -0.47), 3.95, 2.84, 0.451, 0.39, 0.219, "toffee")
    tile(g, (-1.018, 1.30, -0.47), 1.915, 0.96, 0.45, 0.32, 0.201, "toffee")
    for i, (r, m) in enumerate([(-7, "paper2"), (5, "paper")]):
        tile(
            g,
            (-0.012, 0.143 + i * 0.029, -0.15 + i * 0.167),
            3.472,
            2.53,
            0.165,
            0.238,
            0.082,
            m,
            (0, 0, r),
        )
    p = group((14, 0, 1), (0, -0.292, 0.475), g)
    tile(p, (0, 0, 0), 4.03, 2.57, 0.49, 0.44, 0.24, "honey")
    tile(p, (-0.93, 0.607, 0.231), 1.25, 0.333, 0.147, 0.167, 0.073, "paper")


def code():

    g = group((-11, -15, 6))
    tile(g, (0, 0, -0.094), 4.23, 3.387, 0.765, 0.731, 0.321, "leaf")
    tile(g, (0, 0, 0.144), 4.126, 3.28, 0.502, 0.683, 0.242, "mint")
    for side in [-1, 1]:
        coords = [
            (0.985 * side, 0.478, 0.407),
            (1.469 * side, 0, 0.407),
            (0.985 * side, -0.478, 0.407),
        ]
        pipe(g, coords, 0.16, "snow")
        dot(g, coords[1], (0.16, 0.16, 0.16), "snow")
    pipe(g, [(0.266, 0.92, 0.407), (-0.266, -0.92, 0.407)], 0.163, "snow")


def media():

    g = group((-10, 28, -12))
    band = [(1.62 * cos(t), 1.73 * sin(t), 0) for t in [j * pi / 96 for j in range(97)]]
    pipe(g, band, 0.268, "berry")
    for sign in [-1, 1]:
        p = group((0, 0, -sign * 10), (sign * 1.63, -0.734, 0), g)
        tile(p, (0.119 * sign, 0.70, 0), 0.381, 0.96, 0.394, 0.185, 0.166, "rose")
        cushion(p, (-0.32 * sign, 0, 0), 0.946, 2.177, 1.79, "pink", 0.71, 0.792)
        dot(p, (-0.75 * sign, 0, 0), (0.074, 0.61, 0.471), "rose")
        cushion(p, (0.104 * sign, 0, 0), 0.469, 2.04, 1.74, "cherry", 0.75, 0.79)
        cushion(p, (0.341 * sign, 0, 0), 0.792, 2.03, 1.779, "berry", 0.739, 0.753)


# Smaller companions used for the three activation methods and timing.
def plate(g, points, pos, mat, depth, rim):
    c = bpy.data.curves.new("Plate", "CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    c.extrude = depth
    c.bevel_depth = rim
    c.bevel_resolution = 10
    path = c.splines.new("POLY")
    path.points.add(len(points) - 1)
    for pt, (x, y) in zip(path.points, points):
        pt.co = (x, y, 0, 1)
    path.use_cyclic_u = True
    o = bpy.data.objects.new("Plate", c)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mats[mat])
    model(o, g, pos)


def calendar():
    g = group((-14, -20, 7))
    tile(g, (0, 0, -0.1), 3.6, 3.38, 0.61, 0.42, 0.18, "carbon")
    tile(g, (0, 0, 0.214), 3.56, 3.34, 0.247, 0.4, 0.11, "color")
    tile(g, (0, -0.42, 0.325), 3.48, 2.45, 0.246, 0.31, 0.111, "ceramic")
    for x in [-0.96, 0.96]:
        tile(g, (x, 1.533, 0.36), 0.335, 1.03, 0.38, 0.16, 0.144, "steel")
        tile(g, (x, 1.533, 0.364), 0.234, 0.953, 0.404, 0.115, 0.114, "carbon")
    for x in [-0.92, 0, 0.92]:
        for y in [-0.882, 0.003]:
            tile(
                g,
                (x, y, 0.481),
                0.525,
                0.485,
                0.125,
                0.145,
                0.061,
                "color" if y > 0 and x == 0 else "carbon",
            )


def link():
    g = group((-8, 9, 41))
    for i, tone in enumerate(["carbon", "color"]):
        p = group((39 if i else -39, 0, 0), ((i - 0.5) * 1.78, 0, 0), g)
        pts = []
        for s in (-1, 1):
            for j in range(72):
                t = pi * (j / 71 - 0.5)
                pts.append((s * (0.53 + 0.636 * cos(t)), s * 0.636 * sin(t), 0))
        pipe(p, pts, 0.257, tone, True)


def ticket():
    g = group((-11, -13, 9))
    # A punched edge on either side of the ticket.
    outline = [(-1.75, -1.14), (-1.75, -0.39)]
    outline += [
        (-1.75 + 0.347 * cos(t), 0.347 * sin(t)) for t in (pi * (j / 39 - 0.5) for j in range(40))
    ]
    outline.extend([(-1.75, 1.14), (1.75, 1.14), (1.75, 0.39)])
    outline += [
        (1.75 - 0.347 * cos(t), -0.347 * sin(t)) for t in (pi * (j / 39 - 0.5) for j in range(40))
    ]
    outline.append((1.75, -1.14))
    plate(g, outline, (0, 0, -0.09), "steel", 0.157, 0.09)
    plate(g, outline, (0, 0, 0.14), "carbon", 0.057, 0.089)
    for i in range(4):
        tile(g, (0.77, -0.842 + 0.56 * i, 0.298), 0.16, 0.38, 0.104, 0.055, 0.047, "color")
    for i in range(3):
        dot(g, (-1.061 + i * 0.59, 0, 0.285), (0.179, 0.179, 0.102), "snow")


def invite():
    g = group((-13, 18, -8))
    tile(g, (0, 0, -0.38), 3.9, 2.61, 0.37, 0.242, 0.16, "carbon")

    def flap(points, tone, z):
        curve = []
        for i, (x, y) in enumerate(points):
            lx, ly = points[i - 1]
            rx, ry = points[(i + 1) % len(points)]
            for j in range(15):
                t = j / 14
                curve.append(
                    (
                        x + 0.105 * ((1 - t) ** 2 * (lx - x) + t**2 * (rx - x)),
                        y + 0.105 * ((1 - t) ** 2 * (ly - y) + t**2 * (ry - y)),
                    )
                )
        plate(g, curve, (0, 0, z), tone, 0.095, 0.082)

    flap([(-1.84, 1.06), (0, 2.32), (1.84, 1.06)], "carbon", -0.345)
    tile(g, (0, 0.64, 0), 2.91, 2.33, 0.25, 0.181, 0.101, "ceramic", (0, 0, -6))
    tile(g, (-0.14, 1.245, 0.143), 1.75, 0.182, 0.089, 0.087, 0.04, "carbon", (0, 0, -6))
    tile(g, (-0.47, 0.807, 0.143), 1.13, 0.182, 0.089, 0.087, 0.04, "carbon", (0, 0, -6))
    flap([(-1.87, 1.23), (0, -0.16), (1.87, 1.23), (1.87, -1.25), (-1.87, -1.25)], "color", 0.334)
    flap([(-1.895, -1.21), (0, 0.092), (1.895, -1.21)], "light", 0.494)


def instant():
    g = group((-4, 22, -6))
    p = [
        (-0.44, 1.94),
        (1.13, 1.94),
        (0.196, 0.285),
        (1.34, 0.285),
        (-0.759, -2.03),
        (-0.13, -0.321),
        (-1.2, -0.321),
    ]
    plate(g, p, (0, 0, -0.175), "shadow", 0.155, 0.118)
    plate(g, p, (0, 0, 0.073), "color", 0.102, 0.109)


def clock():
    g = group((-12, 18, -8))
    tile(g, (0, 0, 0), 3.69, 3.69, 0.828, 1.844, 0.229, "steel")
    tile(g, (0, 0, 0.25), 3.62, 3.62, 0.474, 1.809, 0.23, "carbon")
    tile(g, (0, 0, 0.438), 3.02, 3.02, 0.176, 1.509, 0.079, "ceramic")
    pipe(g, [(0, 1.04, 0.567), (0, -0.048, 0.567)], 0.142, "carbon")
    pipe(g, [(0, -0.048, 0.622), (0.68, -0.61, 0.622)], 0.162, "color")
    dot(g, (0, -0.048, 0.677), (0.205, 0.205, 0.148), "color")


def frame(sc, fill):
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    points = []
    for obj in list(sc.objects):
        if obj.type not in ("MESH", "CURVE"):
            continue
        eval_obj = obj.evaluated_get(deps)
        geo = eval_obj.to_mesh()
        points.extend(eval_obj.matrix_world @ v.co for v in geo.vertices)
        eval_obj.to_mesh_clear()
    dims = []
    for k in [0, 1]:
        lo = min(v[k] for v in points)
        hi = max(v[k] for v in points)
        dims.append(hi - lo)
        sc.camera.location[k] = (lo + hi) / 2
    sc.camera.data.ortho_scale = max(dims) / fill


topics = {
    "all": (all_tiles, 0.884),
    "ai": (knot, 0.89),
    "design": (design, 0.933),
    "work": (work, 0.906),
    "code": (code, 0.892),
    "media": (media, 0.884),
}
objects = {
    **topics,
    "calendar": (calendar, 0.861),
    "link": (link, 0.919),
    "invite": (invite, 0.88),
    "ticket": (ticket, 0.92),
    "instant": (instant, 0.863),
    "clock": (clock, 0.858),
}
os.makedirs(dest, exist_ok=True)
for name in subset or objects:
    sc = studio(name)
    create, fill = objects[name]
    create()
    frame(sc, fill)
    sc.render.filepath = os.path.join(dest, name + ".png")
    bpy.ops.render.render(write_still=True)
