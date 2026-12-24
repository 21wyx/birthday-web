"""v14 realistic living-room hero pieces (warm modern fabric sofa + mushroom lamp).

Run: blender -b --factory-startup --python-exit-code 1 --python blender/living/build_v14.py
Outputs models/living/sofa_modern.glb, models/living/mushroom_lamp.glb
"""
from math import cos, sin, pi, tau, exp, sqrt
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector, noise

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


walnut = material('walnut', '5a3a28', .46)
fabric = material('sofa', 'cbb8a5', .92)
welt = material('sofaWelt', 'a8957f', .9)
brass = material('brass', 'b98a4e', .34, .7)
glowmat = material('lampGlow', 'ffb469', .35)


def surface(mat, rings, caps=False, wrap=True):
    n = len(rings[0])
    faces = []
    for row in range(len(rings)-1):
        for i in range(n if wrap else n-1):
            a, b = row*n+i, row*n+(i+1) % n
            faces.append((a, b, b+n, a+n))
    if caps:
        faces.extend([list(reversed(range(n))), list(range((len(rings)-1)*n, len(rings)*n))])
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata([p for ring in rings for p in ring], [], faces)
    mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = True
    obj = bpy.data.objects.new(mat.name, mesh)
    scene.collection.objects.link(obj)
    return obj


def turn(mat, profile, n=24, caps=True):
    def ring(radius, z):
        for i in range(n):
            a = tau*i/n
            yield (radius*cos(a), radius*sin(a), z)
    return surface(mat, [list(ring(r, z)) for r, z in profile], caps)


def outline(w, d, r, steps=5):
    for k in range(4):
        for j in range(steps+1):
            a = pi/2*(k+j/steps)
            yield ((w/2-r)*(1 if k in (0, 3) else -1) + r*cos(a),
                   (d/2-r)*(1 if k < 2 else -1) + r*sin(a), a)


def pad(mat, w, d, h, r, bevel, cord=None):
    rings = []
    for side in (-1, 1):
        for j in (range(4) if side == -1 else reversed(range(4))):
            a = j*pi/6
            inset = bevel*(1-sin(a))
            z = side*(h/2-bevel*(1-cos(a)))
            rings.append([(x, y, z) for x, y, _ in outline(w-2*inset, d-2*inset, r-inset)])
    if cord:
        crown = outline((w-2*bevel)*.8, (d-2*bevel)*.8, (r-bevel)*.8)
        rings.append([(x, y, h/2+.010) for x, y, _ in crown])
        path = list(outline(w, d, r))
        welt_o = surface(cord, [[(x+.006*cos(a)*cos(b), y+.006*sin(a)*cos(b), h/2-bevel+.006*sin(b))
                                 for x, y, a in path] for b in (tau*i/6 for i in range(7))])
        welt_o.parent = None
    obj = surface(mat, rings, True)
    if cord:
        welt_o.parent = obj
    return obj


group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
group.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')


def upholstery(obj, resolution, temp, tile=.2636):
    mesh = obj.data
    mesh.uv_layers.new(name='Weave')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.008)
    bpy.ops.object.mode_set(mode='OBJECT')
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
    bpy.ops.object.bake(type='AO', margin=12, uv_layer='AO')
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
        loop.uv *= (area/uv_area)**.5 / tile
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


def export(name, resolution=None, tile=.2636, limit=60000):
    bpy.ops.object.select_all(action='SELECT')
    obj = bpy.context.view_layer.objects.active = list(scene.objects)[0]
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = obj.data.name = name
    obj.data.calc_loop_triangles()
    tris = len(obj.data.loop_triangles)
    print(name, tris, "triangles", tuple(round(v, 4) for v in obj.dimensions))
    assert tris < limit, (name, tris)
    with TemporaryDirectory() as folder:
        if resolution:
            upholstery(obj, resolution, Path(folder), tile)
        bpy.ops.export_scene.gltf(filepath=str(out / (name+'.glb')), use_selection=True,
                                  export_image_format='JPEG', export_image_quality=87)
    bpy.ops.object.delete()


def soften(obj, amp=.006, freq=7.0, seed=0.0, sub=1):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    if sub:
        mod = obj.modifiers.new('sub', 'SUBSURF')
        mod.levels = sub
        mod.render_levels = sub
        bpy.ops.object.modifier_apply(modifier=mod.name)
    me = obj.data
    for v in me.vertices:
        n = noise.noise(Vector((v.co.x*freq+seed, v.co.y*freq+seed*2, v.co.z*freq)))
        v.co += v.normal * (n * amp)
    me.update()


def wear(obj, seed=0.0, sag=.018, fold=.006, band=.12):
    # Sit-in dent, soft side bulge and irregular creases instead of a stiff pad.
    me = obj.data
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    cx = (min(xs)+max(xs))/2
    cy = (min(ys)+max(ys))/2
    hw = max(.01, (max(xs)-min(xs))/2)
    hd = max(.01, (max(ys)-min(ys))/2)
    zmax = max(zs)
    for v in me.vertices:
        topw = max(0.0, min(1.0, (v.co.z-(zmax-band))/band))
        if topw <= 0:
            continue
        u = (v.co.x-cx)/hw
        w = (v.co.y-cy)/hd
        dent = exp(-(u*u + (w*1.05+.12)**2)*2.4)
        v.co.z -= sag*dent*topw
        v.co.x += .010*u*dent*topw
        n = noise.noise(Vector((v.co.x*11+seed, v.co.y*11+seed*2, 0.0)))
        v.co.z += n*.004*fold/.006*topw
        edge = exp(-((w+.74)*4.0)**2)*(.5+.5*sin(u*7+seed))
        v.co.z += edge*fold*sin(v.co.x*25+seed*3+1.3)*topw
    me.update()


def sofa_modern():
    # legs: tapered walnut
    for s in (-1, 1):
        for t in (-1, 1):
            leg = turn(walnut, [(.028, 0), (.032, .01), (.045, .145)], 16)
            leg.location = (s*1.16, t*.36, 0)
    # base frame
    pad(fabric, 2.46, .88, .15, .045, .035).location.z = .225
    # arms
    for s in (-1, 1):
        arm = pad(fabric, .17, .92, .55, .072, .075)
        arm.location = (s*1.245, 0, .425)
        soften(arm, .005, 6.0, s*4.0)
    # back shell
    back = pad(fabric, 2.32, .16, .50, .05, .05)
    back.location = (0, .40, .51)
    soften(back, .004, 5.0, 9.0)
    # seat cushions (3)
    for i in (-1, 0, 1):
        seat = pad(fabric, .79, .72, .165, .055, .055, welt)
        seat.location = (i*.795, -.07, .385)
        seat.rotation_euler.z = [.006, -.004, .008][i + 1]
        seat.rotation_euler.x = [-.006, .004, -.008][i + 1]
        soften(seat, .0065, 6.5, i*3.0, sub=2)
        wear(seat, i*3.0+2.0, .020, .0075, .16)
        # back cushions leaning
        bc = pad(fabric, .79, .19, .45, .085, .085, welt)
        bc.location = (i*.795, .315, .645)
        bc.rotation_euler.x = -.17 + [-.02, .015, -.01][i + 1]
        soften(bc, .006, 6.5, i*3.0+11)
        wear(bc, i*3.0+12.0, .011, .0045, .10)


def mushroom_lamp():
    # base + stem + hemispherical dome, inspired by 70s mushroom lamps
    turn(brass, [(.105, 0), (.11, .008), (.09, .026), (.05, .04), (.036, .055), (.03, .12)], 36)
    turn(walnut, [(.03, .12), (.026, .16), (.03, .20)], 24)
    profile = [(.132, .20), (.145, .212), (.15, .235), (.145, .262), (.125, .292), (.09, .316), (.045, .33), (.0, .334)]
    dome = turn(glowmat, profile, 48)
    dome.name = 'lamp_dome'


def blanket_modern():
    mat = material('throw', 'a85a3f', .95)
    fringe = material('fringe', 'd9c3a5', .95)

    def pleat(u):
        w = u + .065*sin(u*pi*2.1 + .9) + .018*sin(u*pi*5.3 + 2.2)
        return (.032*sin(w*pi*4.4 + .9*sin(u*3) + .6) + .016*sin(w*pi*9.1 + 2.0 + sin(u*7))
                + .009*sin(u*pi*17.3 + 1.1 + 2.5*sin(u*5)))*(.58 + .48*sin(u*pi*1.5 + .3))
    def hem(u):
        return .034 + .046*sin(u*pi*1.0 + .2) + .028*sin(u*pi*2.7 + .9) + .015*sin(u*pi*5.9 + 1.4)

    def fold(u, s):
        ripple = .007*cos(u*13 + s*4) + .0035*cos(u*27 - s*6) + .002*sin(u*41 + s*11)
        x = (u-.5)*(.86 + .065*sin(s*4.1+1)) + .06*sin(s*3.2+.7) + .028*sin(s*2.2)*(u-.5) + .018*sin(s*9+u*3)
        if s < .34:
            k = s/.34
            p = pleat(u)*.85
            y = -.475 - p*(1-.45*k)
            z = hem(u) + k*(.47-hem(u)) + .0045*sin(u*16 + k*6)
        elif s < .42:
            a = (s-.34)/.08*pi*.5
            p = pleat(u)*.85
            y = -.475 + .05*sin(a) - p*.5*cos(a)
            z = .47 + .025*sin(a)
        else:
            k = (s-.42)/.58
            y = -.43 + k*.60 + .009*sin(u*7+s*3)
            z = .492 + ripple
        return x, y, z

    cols = 88
    rows = [i/42 for i in range(43)]
    cloth = [[fold(i/cols, s) for i in range(cols+1)] for s in rows]
    obj = surface(mat, cloth, wrap=False)
    solidify = obj.modifiers.new('solid', 'SOLIDIFY')
    solidify.thickness = .003
    solidify.offset = 0
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=solidify.name)
    for i in range(2, cols-1):
        if i % 2 == 0:
            continue
        x, y, z = fold(i/cols, 0)
        ln = .04 + .016*(.5 + .5*sin(i*2.3)) + .006*sin(i*7.1)
        tassel = turn(fringe, [(.0038, -ln), (.0022, -.012), (.0038, .002)], 5)
        tassel.location = (x, y, z)
        tassel.rotation_euler.x = -.12 + .16*sin(i*1.7)
        tassel.rotation_euler.y = .2*sin(i*2.9)


def pillow_soft():
    fabric = material('pillow', 'ffffff')
    thread = material('thread', 'ffe0a2')

    def ring(r, side):
        points = []
        for i in range(48):
            a = tau*i/48
            radius = r/(cos(a)**6+sin(a)**6)**(1/6)
            x, z = .253*radius*cos(a), .243*radius*sin(a)
            pinch = .026*exp(-48*r*r)
            crease = .0025*sin(a*12+.6)*sin(pi*r)**2 + .002*sin(23*a)*r**3
            depth = .122*sqrt(1-r*r) - pinch + crease
            points.append((x, -side*depth, z))
        return points

    radii = [.06, .12, .19, .29, .45, .6, .74, .85, .93, .978, .995]
    rings = [ring(r, -1) for r in radii] + [ring(1, 0)] + [ring(r, 1) for r in reversed(radii)]
    obj = surface(fabric, rings, True)
    edge = []
    for i in range(7):
        a = tau*i/6
        edge.append([(x*(1+.021*cos(a)), -.005*sin(a), z*(1+.021*cos(a))) for x, _, z in ring(1, 0)])
    surface(thread, edge)
    soften(obj, .0045, 9.0, 5.0, sub=1)
    button = turn(thread, [(.025, .075), (.031, .09), (.027, .097), (.017, .099)], 20)
    button.rotation_euler.x = pi/2
    hole = material('stitch', '903e2f')
    for x in (-.008, .008):
        stitch = turn(hole, [(.004, .098), (.004, .1)], 8)
        stitch.location.x = x
        stitch.rotation_euler.x = pi/2


sofa_modern()
export('sofa_modern', 1024, .2636)
mushroom_lamp()
export('mushroom_lamp', 512, .2636, 20000)
blanket_modern()
export('blanket_modern', 1024, .2636, 30000)
pillow_soft()
export('pillow_soft', 512, .2636, 20000)
