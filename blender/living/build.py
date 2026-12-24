"""blender -b --factory-startup --python-exit-code 1 --python blender/living/build.py"""
from math import cos, sin, pi, tau, sqrt, exp
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy

out = Path(__file__).resolve().parents[2] / "models" / "living"
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.refresh_devices()
for device in prefs.devices:
    device.use = device.type == 'OPTIX'
    if device.use:
        print("Cycles OptiX", device.name)
if any(d.use for d in prefs.devices):
    scene.cycles.device = 'GPU'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()


def material(name, color, roughness=.8, metal=0):
    m = bpy.data.materials.new(name)
    inputs = m.node_tree.nodes['Principled BSDF'].inputs
    inputs['Base Color'].default_value = [((v / 255 + .055) / 1.055)**2.4 for v in bytes.fromhex(color)] + [1]
    inputs['Roughness'].default_value = roughness
    inputs['Metallic'].default_value = metal
    return m


walnut = material('walnut', '693932', .46)
oak = material('oak', 'b57045', .45)
brass = material('gold', 'e4a756', .32, .62)
dark = material('bronze', '482c30', .37, .48)


# Blender Z up, the front of each piece faces -Y. All distances are metres.
def surface(mat, rings, caps=False, wrap=True):
    n = len(rings[0])
    faces = []
    for row in range(len(rings)-1):
        for i in range(n if wrap else n-1):
            a, b = row*n+i, row*n+(i+1)%n
            faces.append((a, b, b+n, a+n))
    if caps:
        faces.extend([list(reversed(range(n))), list(range((len(rings)-1)*n, len(rings)*n))])
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata([p for ring in rings for p in ring], [], faces)
    mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = not caps or face.index < len(faces)-2
    obj = bpy.data.objects.new(mat.name, mesh)
    scene.collection.objects.link(obj)
    return obj


def turn(mat, profile, n=24, flutes=0, caps=True):
    def ring(radius, z):
        for i in range(n):
            a = tau*i/n
            r = radius + (-1)**i*flutes
            yield (r*cos(a), r*sin(a), z)
    return surface(mat, [list(ring(r, z)) for r, z in profile], caps)


def outline(w, d, r, steps=5):
    for k in range(4):
        for j in range(steps+1):
            a = pi/2*(k+j/steps)
            yield ((w/2-r)*(1 if k in (0, 3) else -1) + r*cos(a),
                   (d/2-r)*(1 if k < 2 else -1) + r*sin(a), a)


def pad(mat, w, d, h, r, bevel, cord=None):
    # Closely spaced rings turn the edges into soft rolls, with a slight crown.
    rings = []
    for side in (-1, 1):
        for j in (range(4) if side == -1 else reversed(range(4))):
            a = j*pi/6
            inset = bevel*(1-sin(a))
            z = side*(h/2-bevel*(1-cos(a)))
            rings.append([(x, y, z) for x, y, _ in outline(w-2*inset, d-2*inset, r-inset)])
    if cord:
        crown = outline((w-2*bevel)*.8, (d-2*bevel)*.8, (r-bevel)*.8)
        rings.append([(x, y, h/2+.013) for x, y, _ in crown])
        path = list(outline(w, d, r))
        welt = surface(cord, [[(x+.006*cos(a)*cos(b), y+.006*sin(a)*cos(b), h/2-bevel+.006*sin(b))
                               for x, y, a in path] for b in (tau*i/6 for i in range(7))])
    obj = surface(mat, rings, True)
    if cord:
        welt.parent = obj
    return obj


group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
group.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')


def upholstery(obj, resolution, temp):
    mesh = obj.data
    mesh.uv_layers.new(name='Weave')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.008)
    bpy.ops.object.mode_set(mode='OBJECT')
    # Duplicate the atlas before tiling the first set at the house linen scale.
    atlas = mesh.uv_layers.new(name='AO')
    mesh.uv_layers.active = atlas
    atlas.active_render = True
    image = bpy.data.images.new(obj.name, resolution, resolution, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    for mat in mesh.materials:
        nodes = mat.node_tree.nodes
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = image
        nodes.active = tex
    bpy.ops.object.bake(type='AO', margin=4, uv_layer='AO')
    image.filepath_raw = str(temp / (obj.name+'.jpg'))
    image.file_format = 'JPEG'
    image.save()
    image.reload()
    weave = mesh.uv_layers['Weave']
    area = sum(p.area for p in mesh.polygons)
    uv_area = 0
    for tri in mesh.loop_triangles:
        a, b, c = (weave.data[i].uv for i in tri.loops)
        uv_area += abs((b-a).cross(c-a))/2
    for loop in weave.data:
        loop.uv *= sqrt(area/uv_area)/.42
    weave.active_render = True
    mesh.uv_layers.active = weave
    for mat in mesh.materials:
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        tex = nodes.active
        if mat in (walnut, brass):
            nodes.remove(tex)
            continue
        uv = nodes.new('ShaderNodeUVMap')
        uv.uv_map = 'AO'
        links.new(uv.outputs[0], tex.inputs[0])
        target = nodes.new('ShaderNodeGroup')
        target.node_tree = group
        links.new(tex.outputs[0], target.inputs[0])


def export(name, resolution=None):
    bpy.ops.object.select_all(action='SELECT')
    obj = bpy.context.view_layer.objects.active = list(scene.objects)[0]
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = obj.data.name = name
    tris = len(obj.data.loop_triangles)
    print(name, tris, "triangles", tuple(round(v, 4) for v in obj.dimensions))
    assert tris < (15000 if name == 'sofa' else 5000)
    with TemporaryDirectory() as folder:
        if resolution:
            upholstery(obj, resolution, Path(folder))
        bpy.ops.export_scene.gltf(filepath=str(out / (name+'.glb')), use_selection=True,
                                  export_image_format='JPEG', export_image_quality=87)
    bpy.ops.object.delete()


def sofa():
    seat = material('teal', '408d8a')
    base = material('sea', '306b6c')
    cord = material('welt', '62a8a0')
    for s in (-1, 1):
        for t in (-1, 1):
            leg = turn(walnut, [(.038, 0), (.046, .015), (.062, .155)], 12)
            leg.location = (s*1.433, t*.411, 0)
            turn(brass, [(.045, .013), (.048, .032)], 12).location = leg.location
    pad(walnut, 3.14, 1.02, .05, .105, .018).location.z = .15
    pad(base, 3.23, 1.062, .145, .104, .059).location.z = .238
    for s in (-1, 1):
        arm = pad(base, .274, 1.078, .535, .13, .107, cord)
        arm.location = (s*1.487, 0, .561)
    for i in (-1, 0, 1):
        cushion = pad(seat, .892, .754, .179, .11, .07, cord)
        cushion.location = (i*.895, -.162, .398)
        back = pad(seat, .89, .791, .305, .132, .116, cord)
        back.location = (i*.894, .338, .718)
        back.rotation_euler.x = pi/2-.137
        for s in (-1, 1):
            button = turn(base, [(.025, .157), (.026, .168), (.018, .175)], 12)
            button.parent = back
            button.location = (s*.189, .072, 0)
    export('sofa', 1024)


def pillow():
    fabric = material('pillow', 'ffffff')
    thread = material('thread', 'ffe0a2')

    def ring(r, side):
        points = []
        for i in range(48):
            a = tau*i/48
            radius = r/(cos(a)**6+sin(a)**6)**(1/6)
            x, z = .253*radius*cos(a), .243*radius*sin(a)
            pinch = .046*exp(-48*r*r)
            crease = .007*sin(a*12+.6)*sin(pi*r)**2 + .004*sin(23*a)*r**3
            depth = .122*sqrt(1-r*r) - pinch + crease
            points.append((x, -side*depth, z))
        return points

    radii = [.06, .12, .19, .29, .45, .6, .74, .85, .93, .978, .995]
    rings = [ring(r, -1) for r in radii] + [ring(1, 0)] + [ring(r, 1) for r in reversed(radii)]
    surface(fabric, rings, True)
    edge = []
    for i in range(7):
        a = tau*i/6
        edge.append([(x*(1+.021*cos(a)), -.005*sin(a), z*(1+.021*cos(a))) for x, _, z in ring(1, 0)])
    surface(thread, edge)
    button = turn(thread, [(.025, .075), (.031, .09), (.027, .097), (.017, .099)], 20)
    button.rotation_euler.x = pi/2
    hole = material('stitch', '903e2f')
    for x in (-.008, .008):
        stitch = turn(hole, [(.004, .098), (.004, .1)], 8)
        stitch.location.x = x
        stitch.rotation_euler.x = pi/2
    export('pillow', 512)


def blanket():
    rust = material('throw', 'd6573e')
    cream = material('fringe', 'ffe1b2')
    ochre = material('stripe', 'f4a74b')

    # Follow the seat crown, turn over its rolled lip and fan out into loose folds.
    def fold(u, t):
        phase = u*29 + .87*sin(7*u+3*t) + .85*t
        ripple = .016*cos(phase) + .007*cos(51*u-4*t) + .004*sin(71*u+t)
        x = (u-.5)*(.71-.08*t) + .045*sin(4*t)
        if t < .34:
            return x, -.58-.75*ripple-.029*(1-t/.34)**2, .073+t+(.34-t)*(.084*sin(8*u)+.09*u)
        if t < .46:
            a = (t-.34)*pi/.24
            return x, -.462-(.118+.75*ripple)*cos(a), .413+(.114+.75*ripple)*sin(a)
        return x, -.462+t-.46, .527+.75*ripple+.004*sin(8*(t-.46))*cos(u*5)

    rows = [i*.01 for i in range(15)] + [.18, .23, .28, .34, .36, .38, .4, .42, .44]
    rows += [.46+i*.04 for i in range(16)]
    cloth = [[fold(i/48, t) for i in range(49)] for t in rows]
    assert min(z for row in cloth for x, y, z in row if y >= -.462) > .5005
    throw = surface(rust, cloth, wrap=False)
    throw.data.materials.append(cream)
    throw.data.materials.append(ochre)
    for face in throw.data.polygons:
        row, col = divmod(face.index, 48)
        if row in (1, 11) or col in (1, 46):
            face.material_index = 1
        elif row in (3, 9) or abs(col%6-2.5)+abs(row-6) < 2.5:
            face.material_index = 2
    for i in range(23):
        x, y, z = fold((i+.5)/23, 0)
        tassel = turn(cream, [(.01, -.055-.006*cos(i)), (.006, -.014), (.009, -.009), (.005, .006)], 6)
        tassel.location = (x, y, z)
        tassel.rotation_euler.y = .17*sin(i*2)
    export('blanket', 512)


def coffee_table():
    pad(oak, 1.72, .83, .081, .132, .032).location.z = .4465
    pad(walnut, 1.665, .78, .036, .11, .012).location.z = .397
    pad(brass, 1.674, .789, .008, .114, .003).location.z = .406
    pad(oak, 1.391, .61, .04, .092, .014).location.z = .158
    for s in (-1, 1):
        for t in (-1, 1):
            for mat, profile in [(walnut, [(.034, .021), (.038, .083), (.062, .365), (.067, .409)]),
                                 (brass, [(.031, .02), (.038, .058), (.038, .064), (.036, .067)])]:
                leg = turn(mat, profile, 16)
                for v in leg.data.vertices:
                    v.co.x += s*(.702-.21*v.co.z)
                    v.co.y += t*(.345-.18*v.co.z)
    export('coffee_table')


def vase():
    glaze = material('celadon', '74bebe', .23)
    turn(glaze, [(.055, 0), (.066, .005), (.065, .017), (.091, .041),
                 (.107, .074), (.112, .112), (.109, .146), (.096, .178),
                 (.073, .205), (.049, .227), (.037, .249), (.034, .274),
                 (.036, .3), (.043, .308), (.042, .313), (.031, .313),
                 (.028, .304), (.027, .264), (.04, .225), (.082, .178)], 48, .0016)
    for z, r in [(.016, .067), (.265, .037), (.306, .044)]:
        turn(brass, [(r, z), (r+.001, z+.006), (.026, z+.006), (.026, z)], 32, caps=False)
    export('vase')


def lamp():
    shade = material('linenShade', 'ffda93')
    turn(dark, [(.195, 0), (.224, .008), (.226, .034), (.21, .053), (.103, .078), (.055, .087)], 36)
    turn(brass, [(.227, .019), (.227, .027)], 36)
    turn(brass, [(.053, .083), (.049, .104), (.021, .129), (.017, 1.54),
                 (.045, 1.57), (.046, 1.65)], 20)
    turn(walnut, [(.032, .133), (.03, .384), (.023, .409)], 16)
    pleats = turn(shade, [(.277, 1.58), (.273, 1.597), (.19, 1.891), (.187, 1.91)], 96, .007)
    for face in pleats.data.polygons:
        face.use_smooth = False
    for z, r in [(1.578, .285), (1.899, .196)]:
        turn(brass, [(r-.005, z), (r, z+.004), (r, z+.014), (r-.005, z+.018),
                     (r-.018, z+.018), (r-.018, z)], 48, caps=False)
    turn(brass, [(.024, 1.91), (.022, 1.936), (.012, 1.947)], 16)
    turn(brass, [(.003, 1.42), (.003, 1.625)], 8).location.x = -.121
    turn(walnut, [(.009, 1.386), (.017, 1.403), (.008, 1.43)], 12).location.x = -.121
    export('floor_lamp')


sofa()
pillow()
blanket()
coffee_table()
vase()
lamp()
