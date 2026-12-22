"""Export equipment and scenery with editable materials and part metadata."""
import bpy
import sys

if ".".join(map(str, bpy.app.version)) != sys.argv[-2]:
    raise RuntimeError("Expected Blender " + sys.argv[-2])

# Player and Bot occupy the same attachment space. Reveal both for export.
for layer in bpy.context.view_layer.layer_collection.children:
    layer.hide_viewport = False
bpy.context.view_layer.update()
result = bpy.ops.export_scene.gltf(
    filepath=sys.argv[-1], export_format="GLB", export_yup=True,
    export_apply=True, export_cameras=False, export_lights=False,
    export_animations=False, export_extras=True, export_texcoords=False,
    export_materials="EXPORT", export_normals=True,
)
if "FINISHED" not in result:
    raise RuntimeError(result)
