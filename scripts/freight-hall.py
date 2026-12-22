"""Assemble an editable Blender overview from the game's current layout."""
import bpy
import json
import subprocess
from math import pi
from pathlib import Path

base = Path(__file__).resolve().parents[1]
folder = base / 'assets/source/environment'
layout = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import { freight } from './src/tdm.js'; console.log(JSON.stringify(freight))"
], cwd=base))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
templates, paints = {}, {}
for file in ['freight', 'woodCrate']:
    with bpy.data.libraries.load(str(folder / (file+'.blend'))) as (src, dest):
        dest.objects = src.objects
    for obj in dest.objects:
        if obj.parent is None:
            templates['woodCrate' if file == 'woodCrate' else obj.name] = obj

for name in ['Building', 'Ceiling', 'Lower', 'Upper', 'Access']:
    scene.collection.children.link(bpy.data.collections.new(name))


def instance(item, layer):
    model = item['model']
    source = templates[model]
    coll = scene.collection.children[layer]
    root = source.copy()
    coll.objects.link(root)
    root.location = item.get('x', 0), -item.get('z', 0), item.get('y', 0)
    root.rotation_euler.z = item.get('angle', 0)
    if item.get('alongZ'):
        root.rotation_euler.z += pi / 2
    if item.get('reverse'):
        root.rotation_euler.z += pi
    if model == 'Gangway':
        root.scale.y = item['length'] / 4
    elif model == 'Sandbags':
        root.scale.x = item['width'] / 2.16
    elif 'length' in item:
        root.scale.x = item['length'] / 8
    for part in source.children:
        child = part.copy()
        coll.objects.link(child)
        child.parent = root
        if not part.get('tint') or 'color' not in item:
            continue
        tint = item['color']
        if tint not in paints:
            mat = part.active_material.copy()
            mat.name = f'Paint {tint:06x}'
            rgba = [((tint >> i & 255) / 255)**2.2 for i in (16, 8, 0)] + [1]
            mat.diffuse_color = rgba
            mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = rgba
            paints[tint] = mat
        child.material_slots[0].link = 'OBJECT'
        child.material_slots[0].material = paints[tint]


instance({'model': 'Hall'}, 'Building')
instance({'model': 'Canopy'}, 'Ceiling')
for item in layout:
    layer = 'Access' if item['model'] in ('Flight', 'Gangway') else ('Upper' if item['y'] else 'Lower')
    instance(item, layer)

bpy.context.view_layer.update()
bpy.context.view_layer.layer_collection.children['Ceiling'].hide_viewport = True
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.overlay.show_overlays = False
        view.shading.color_type = 'MATERIAL'
        view.shading.show_cavity = True
        view.region_3d.view_distance = 51
        view.region_3d.view_perspective = 'ORTHO'
        view.region_3d.view_rotation = (0.707107, 0, 0, -0.707107)
assert all(obj.children for obj in templates.values())
print('Freight hall:', len(layout), 'placements,', len(scene.objects), 'objects')
bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'freight-hall.blend'), compress=True)