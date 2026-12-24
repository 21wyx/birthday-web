"""Decimate the heavy Poly Haven plant_tall leaves/pot and re-export a lighter GLB.

Run: blender -b --factory-startup --python-exit-code 1 --python blender/living/lite_assets.py
Input:  models/living/plant_tall.glb (backup made by shell to .tmp/backup first)
Output: models/living/plant_tall_lite.glb
"""
import bpy
from pathlib import Path

ROOT = Path('D:/dsh1/birthday-web/models/living')
SRC = ROOT / 'plant_tall.glb'
OUT = ROOT / 'plant_tall_lite.glb'
RATIOS = {'potted_plant_01_leaves': 0.17, 'potted_plant_01_pot': 0.45}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC))

for o in list(bpy.context.scene.objects):
    if o.type != 'MESH':
        continue
    mats = [m.name for m in o.data.materials if m]
    ratio = None
    for key, value in RATIOS.items():
        if key in mats:
            ratio = value if key != 'potted_plant_01_pot' or len(o.data.polygons) > 5000 else 0.6
            break
    if ratio and len(o.data.polygons) > 1000:
        o.data.calc_loop_triangles()
        before = len(o.data.loop_triangles)
        mod = o.modifiers.new('dec', 'DECIMATE')
        mod.ratio = ratio
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
        o.data.calc_loop_triangles()
        print('LITE', o.name, mats, before, '->', len(o.data.loop_triangles))

tris = 0
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB',
                          export_image_format='AUTO', export_apply=True)
print('LITE_EXPORT', OUT, 'tris', tris)
