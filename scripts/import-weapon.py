"""One-time conversion of the original Outpost collection. Never replace artist edits."""
import bpy, json, sys
from pathlib import Path

base = Path(__file__).resolve().parents[1]
weapon = sys.argv[-1]
spec = json.loads((base / "assets/manifest.json").read_text())["models"][weapon]
target = base / spec["source"]
if target.exists():
    raise FileExistsError(target)
lookup = json.loads((base / "assets/.cache" / (weapon + ".json")).read_text())
panels = list(bpy.data.collections[spec["root"].replace("_", " ")].objects)
# The legacy scene has unnamed panels. The magazine is always the last group.
split = len(panels)
remaining = spec["parts"]["Magazine"]
while remaining > 0 and split:
    split -= 1
    remaining -= sum(len(f.vertices) - 2 for f in panels[split].data.polygons)
assert remaining == 0 and split > 0

def new_node(name, data=None, parent=None):
    node = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(node)
    node.parent = parent
    return node

root = new_node(spec["root"])
for part, objects in zip(("Body", "Magazine"), [panels[:split], panels[split:]]):
    points, faces, colors, masks = [], [], [], []
    for obj in objects:
        mesh = obj.data
        offset = len(points)
        color = mesh.materials[0].name
        for vertex in mesh.vertices:
            forward, lateral, height = vertex.co
            points.append((lateral, forward, height))
            key = f"{part},{color},{round(forward*20000)},{round(height*20000)}"
            mask, rgb = lookup[key]
            colors.append((*rgb, 1))
            masks.append(mask)
        # Swapping X and Y reflects the mesh. Keep the original editable polygons.
        faces.extend([offset+i for i in reversed(poly.vertices)] for poly in mesh.polygons)
    data = bpy.data.meshes.new(part)
    data.from_pydata(points, [], faces)
    data.update()
    tint = data.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    tint.data.foreach_set("color", [v for rgba in colors for v in rgba])
    mask = data.attributes.new(name="_paint", type="FLOAT", domain="POINT")
    mask.data.foreach_set("value", masks)
    new_node(part, data, root)
for name, (x,y,z) in spec["sockets"].items():
    node = new_node(name, parent=root)
    node.empty_display_size = 0.025
    node.location = (x,-z,y)
for collection in list(bpy.data.collections):
    bpy.data.collections.remove(collection)
bpy.data.orphans_purge(do_recursive=True)
target.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
