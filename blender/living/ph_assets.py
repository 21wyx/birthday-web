"""Import Poly Haven CC0 GLTF sources (downloaded to .tmp/assets/models by .tmp/ph.mjs),
clean/decimate a few heavy meshes and re-export compact GLBs into models/living/.

Run: blender -b --factory-startup --python-exit-code 1 --python blender/living/ph_assets.py
"""
import bpy
from pathlib import Path

SRC = Path('D:/dsh1/birthday-web/.tmp/assets/models')
OUT = Path('D:/dsh1/birthday-web/models/living')
OUT.mkdir(parents=True, exist_ok=True)

# source id, output name, objects to delete (name contains), decimate ratios {name substring: ratio}
JOBS = [
    ('mid_century_lounge_chair', 'armchair', [], {}),
    ('modern_coffee_table_01', 'table_modern', [], {}),
    ('modern_ceiling_lamp_01', 'pendant_globe', [], {}),
    ('potted_plant_01', 'plant_tall', ['pebbles'], {}),
    ('potted_plant_02', 'plant_small', ['dirt'], {}),
    ('modern_wooden_cabinet', 'sideboard', [], {}),
    ('ceramic_vase_03', 'vase_ceramic', [], {}),
    ('hanging_picture_frame_01', 'frame_art', [], {}),
    ('throw_pillows_01', 'pillows_ph', [], {}),
    ('side_table_01', 'side_table', [], {}),
]

for src, out, drop, dec in JOBS:
    gl = list((SRC / src).glob('*.gltf'))
    assert gl, src
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(gl[0]))
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH' and any(s in o.name for s in drop):
            bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        for part, ratio in dec.items():
            if part in o.name and len(o.data.polygons) > 2000:
                mod = o.modifiers.new('dec', 'DECIMATE')
                mod.ratio = ratio
                bpy.context.view_layer.objects.active = o
                bpy.ops.object.modifier_apply(modifier=mod.name)
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.data.calc_loop_triangles()
    tris = sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH')
    bpy.ops.export_scene.gltf(filepath=str(OUT / (out + '.glb')), export_format='GLB',
                              export_image_format='JPEG', export_image_quality=86,
                              export_apply=True)
    print('PH_EXPORT', out, tris)
