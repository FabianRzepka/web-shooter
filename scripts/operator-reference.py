"""Create an editable rest-frame reference, never overwrite artist edits."""
import bpy
import json
from pathlib import Path
from mathutils import Matrix

root = Path(__file__).resolve().parents[1]
output = root / "assets/source/operator/operator-reference.blend"
if output.exists():
    raise FileExistsError(f"Keep existing reference or save it elsewhere first: {output}")
rig = json.loads((root / "assets/operator-rig.json").read_text())
parts = json.loads((root / "assets/.cache/operators/meshes.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
basis = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
joints = {}
collections = {}
for kind, nodes in rig.items():
    collection = bpy.data.collections.new(kind.title())
    scene.collection.children.link(collection)
    collections[kind] = collection
    for name, info in nodes.items():
        joint = bpy.data.objects.new(kind + "." + name, None)
        collection.objects.link(joint)
        joint.empty_display_type = 'PLAIN_AXES'
        joint.empty_display_size = 0.045
        joint["rig_id"] = name
        if info["parent"]:
            joint.parent = joints[kind, info["parent"]]
        values = info["matrix"]
        mat = Matrix([values[i:i+4] for i in range(0, 16, 4)]).transposed()
        joint.matrix_local = basis @ mat @ basis.inverted()
        joints[kind, name] = joint

# Evaluate both collections before hiding the overlapping patrol variant.
bpy.context.view_layer.update()
for (kind, name), joint in joints.items():
    actual = basis.inverted() @ joint.matrix_local @ basis
    expected = rig[kind][name]["matrix"]
    if max(abs(actual[i % 4][i // 4] - v) for i, v in enumerate(expected)) > 1e-5:
        raise ValueError(f"Local transform mismatch: {kind}.{name}")
collections["bot"].hide_render = True
collections["bot"].hide_viewport = True

material = bpy.data.materials.new("Uniform")
material.use_nodes = True
nodes = material.node_tree.nodes
tint = nodes.new("ShaderNodeVertexColor")
tint.layer_name = "Tint"
material.node_tree.links.new(tint.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"])
for part in parts:
    kind, parent = part["kind"], part["parent"]
    name = kind + "." + parent + ".mesh"
    # Join matching triangle corners while keeping garment color boundaries.
    lookup, verts, colors, remap = {}, [], [], []
    for (x, y, z), color in zip(part["points"], part["rgb"]):
        key = (x, y, z, color)
        if key not in lookup:
            lookup[key] = len(verts)
            verts.append((x, -z, y))
            colors.extend([((color >> shift) & 255) / 255 for shift in (16,8,0)] + [1])
        remap.append(lookup[key])
    faces = [tuple(remap[i] for i in face) for face in part["faces"]]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], [face for face in faces if len(set(face)) == 3])
    mesh.validate()
    attr = mesh.color_attributes.new("Tint", "BYTE_COLOR", "POINT")
    attr.data.foreach_set("color_srgb", colors)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    collections[kind].objects.link(obj)
    obj.parent = joints[kind, parent]
    obj["snapshot_only"] = True

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.shading.color_type = "VERTEX"
            space.region_3d.view_location = (0, 0, 1)
            space.region_3d.view_distance = 3.2
scene["purpose"] = "Pose reference only. Keep the procedural IK, sleeves and waist in game."
output.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
