"""Blender Eevee contact sheet. Coordinates are already in camera space."""
import bpy
import json
import sys
from pathlib import Path
from mathutils import Vector

cache = Path(sys.argv[-1])
models = json.loads((cache / "thumb-models.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.world = bpy.data.worlds.new("Fill")
scene.world.color = (0.55, 0.60, 0.68)
if hasattr(scene, "eevee"):
    scene.eevee.taa_render_samples = 12

def link(name, data):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj

for pos, power, rgb in [
    ((-3, 6, 4), 4, (1, .91, .78)),
    ((1, 2, -3), 4, (.55, .8, 1)),
    ((4, -2, 4), 1.2, (.8, .88, 1))
]:
    sun = bpy.data.lights.new("Softbox", "SUN")
    sun.energy, sun.color, sun.use_shadow = power, rgb, False
    link("Softbox", sun).rotation_euler = Vector(pos).to_track_quat("Z", "Y").to_euler()

mat = bpy.data.materials.new("Game colors")
mat.use_nodes = True
nodes = mat.node_tree.nodes
bsdf = nodes.get("Principled BSDF")
tint = nodes.new("ShaderNodeVertexColor")
tint.layer_name = "Tint"
mat.node_tree.links.new(tint.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = .58
cols, px = 9, 256
frames, hud = {}, {}
x = y = 0

def width(m):
    return 3 if m.get("gun") not in (None, 1) else 1

# Every layer of a given HUD weapon must have exactly the same projection.
def bounds(m):
    points = [m["vertices"][i] for face in m["faces"] for i in face]
    return [(min(axis), max(axis)) for axis in zip(*points)]

shared = {}
for m in models:
    if "gun" in m:
        b = bounds(m)
        old = shared.get(m["gun"], b)
        shared[m["gun"]] = [(min(a,c),max(d,e)) for (a,d),(c,e) in zip(old,b)]

for white in (False, True):
    for m in sorted(models, key=width, reverse=True):
        if white and "gun" not in m:
            continue
        if not white and "attachment" in m:
            continue
        w = width(m)
        if x+w > cols:
            x, y = 0, y+1
        rect = [x*px, y*px, w*px, px]
        if white:
            suffix = "/" + m["attachment"] if "attachment" in m else ""
            hud[str(m["gun"])+suffix] = rect
        else:
            frames[m["id"]] = rect
        mesh = bpy.data.meshes.new(m["id"])
        mesh.from_pydata(m["vertices"], [], m["faces"], shade_flat=not m["normals"])
        mesh.validate()
        if m["normals"]:
            mesh.normals_split_custom_set_from_vertices(m["normals"])
        attr = mesh.color_attributes.new("Tint", "FLOAT_COLOR", "POINT")
        colors = [[.56,.59,.65,1]]*len(mesh.vertices) if white else m["colors"]
        if "attachment" in m:
            colors = [[.015,.66,.97,1]]*len(mesh.vertices)
        attr.data.foreach_set("color", [v for color in colors for v in color])
        mesh.materials.append(mat)
        obj = link(m["id"], mesh)
        box = shared[m["gun"]] if white else bounds(m)
        center = Vector([(a+b)/2 for a,b in box])
        dx, dy, _ = [b-a for a,b in box]
        scale = (.95 if white else .90)/max(dx/w,dy)
        obj.scale = (scale,)*3
        obj.location = Vector((x+w/2, -y-.5, 0))-center*scale
        x += w
    x, y = 0, y+1
    if not white:
        rows = y

camera = bpy.data.cameras.new("Inventory")
camera.type = "ORTHO"
camera.ortho_scale = max(cols, y)
scene.camera = link("Inventory", camera)
scene.camera.location = (cols/2, -y/2, 20)
scene.render.resolution_x = cols*px
scene.render.resolution_y = y*px
scene.render.resolution_percentage = 100
scene.render.filepath = str(cache/"thumbs.png")
bpy.ops.render.render(write_still=True)
(cache/"frames.json").write_text(json.dumps(dict(width=cols*px, height=rows*px, frames=frames, hud=hud)))
