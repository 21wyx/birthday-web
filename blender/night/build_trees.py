"""Decimate the Poly Haven CC0 fir_sapling scan and export one shared-texture GLB.

Run: blender -b --factory-startup --python-exit-code 1 --python blender/night/build_trees.py
Source: .tmp/assets/models/fir_sapling/fir_sapling_1k.gltf (3 variants, ~433k tris total)
Output: models/night/fir_sapling.glb (3 meshes, all roots at origin, ~60k tris total)
"""
import bpy
from pathlib import Path

SRC = Path('D:/dsh1/birthday-web/.tmp/assets/models/fir_sapling/fir_sapling_1k.gltf')
OUT = Path('D:/dsh1/birthday-web/models/night')
OUT.mkdir(parents=True, exist_ok=True)

TARGETS = {'fir_sapling_a': 22000, 'fir_sapling_b': 20000, 'fir_sapling_c': 18000}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC))

meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
assert len(meshes) == 3, [o.name for o in meshes]

for o in meshes:
    o.data.calc_loop_triangles()
    before = len(o.data.loop_triangles)
    ratio = TARGETS[o.name] / before
    mod = o.modifiers.new('dec', 'DECIMATE')
    mod.ratio = ratio
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)
    o.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()
    o.data.calc_loop_triangles()
    bb = [o.matrix_world @ __import__('mathutils').Vector(c) for c in o.bound_box]
    zmin = min(v.z for v in bb)
    if zmin < 0:
        o.location.z = -zmin
    print('TREE', o.name, 'tris', before, '->', len(o.data.loop_triangles), 'mats', [m.name for m in o.data.materials])

# Rename to compact stable node names for the runtime.
for short, o in zip(('a', 'b', 'c'), sorted(meshes, key=lambda x: x.name)):
    o.name = 'fir_' + short
    o.data.name = 'fir_' + short

tris = sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH')
bpy.ops.export_scene.gltf(filepath=str(OUT / 'fir_sapling.glb'), export_format='GLB',
                          export_image_format='JPEG', export_image_quality=86,
                          export_apply=True)
print('TREE_EXPORT', OUT / 'fir_sapling.glb', 'tris', tris)
