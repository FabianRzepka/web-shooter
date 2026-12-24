"""Write the local bind meshes without reordering sleeve or mask vertices."""
import bpy
import json
import struct
import sys
from pathlib import Path
from array import array

version, destination = sys.argv[sys.argv.index("--") + 1:]
if tuple(map(int, version.split("."))) != bpy.app.version:
    raise ValueError("Blender version mismatch")
glb = dict(asset={"version": "2.0"}, scenes=[{"nodes": []}], scene=0,
           nodes=[], meshes=[], bufferViews=[], accessors=[])
blob = bytearray()


def buffer(values, fmt, width, target, bounds=False):
    while len(blob) % 4:
        blob.append(0)
    data = array(fmt, values).tobytes()
    view = len(glb["bufferViews"])
    glb["bufferViews"].append(dict(buffer=0, byteOffset=len(blob),
                                   byteLength=len(data), target=target))
    blob.extend(data)
    accessor = dict(bufferView=view, count=len(values)//width,
                    componentType={"f":5126,"H":5123,"B":5121}[fmt],
                    type={1:"SCALAR",3:"VEC3",4:"VEC4"}[width])
    if bounds:
        accessor["min"] = [min(values[i::width]) for i in range(width)]
        accessor["max"] = [max(values[i::width]) for i in range(width)]
    glb["accessors"].append(accessor)
    return len(glb["accessors"])-1


def xyz(v):
    return (v[0], v[2], -v[1])


for family in ("Player", "Bot"):
    collection = bpy.data.collections[family]
    collection.hide_viewport = False
    bpy.context.view_layer.update()
    root = dict(name=family, children=[])
    glb["scenes"][0]["nodes"].append(len(glb["nodes"]))
    glb["nodes"].append(root)
    for obj in sorted(collection.objects, key=lambda x:x.name):
        if obj.type != "MESH":
            continue
        part = obj["part"]
        if obj.modifiers or obj.location.length > 1e-6 or obj.rotation_euler.to_matrix().to_quaternion().angle > 1e-5:
            raise ValueError(f"{part}: edit in mesh space, apply modifiers first")
        scale = (.91,.95,1) if family == "Player" and part.endswith("_hip") else (1,1,1)
        if any(abs(obj.scale[i]-s)>1e-5 for i,s in enumerate(scale)):
            raise ValueError(f"Unexpected object scale on {part}")
        mesh = obj.data
        mesh.calc_loop_triangles()
        count = len(mesh.vertices)
        if count >= 65535:
            raise ValueError("Too many vertices in " + part)
        colors = mesh.color_attributes["Tint"]
        if colors.domain != "POINT":
            raise ValueError("Tint must use the Point domain")
        normals = mesh.attributes.get("GameNormal")
        pos, normal, color = [], [], []
        for i,v in enumerate(mesh.vertices):
            pos.extend(xyz(v.co))
            n = normals.data[i].vector if normals else v.normal
            normal.extend(xyz(n if n.length > .01 else v.normal))
            color.extend(colors.data[i].color[:3])
        indices = [i for t in mesh.loop_triangles for i in t.vertices]
        attrs = dict(POSITION=buffer(pos,"f",3,34962,True),
                     NORMAL=buffer(normal,"f",3,34962),
                     COLOR_0=buffer(color,"f",3,34962))
        # Worn print, baked folds, the leg that a piece of cloth belongs to and
        # how far the jacket follows the shoulder and the arm.
        for extra in ("Print", "Shade", "Leg", "Yoke", "Arm"):
            if extra in mesh.attributes:
                attrs["_"+extra.upper()] = buffer([x.value for x in mesh.attributes[extra].data],"B",1,34962)
        # Vertex groups are named after the joints and numbered in their order. A
        # point keeps its four strongest ones, the main joint first.
        if obj.vertex_groups:
            joints, weights = [], []
            for v in mesh.vertices:
                own = sorted(((round(g.weight, 4), -g.group) for g in v.groups), reverse=True)[:4]
                total = sum(w for w, _ in own)
                shares = [round(255 * w / total) for w, _ in own]
                shares[0] += 255 - sum(shares)
                rest = [0] * (4 - len(own))
                joints.extend([-g if s else 0 for (_, g), s in zip(own, shares)] + rest)
                weights.extend(shares + rest)
            attrs["_JOINTS"] = buffer(joints,"B",4,34962)
            attrs["_WEIGHTS"] = buffer(weights,"B",4,34962)
        # The second shape of the jacket, for an arm raised in front. In metres.
        for extra, stored in (("Raise", "_RAISE"), ("RaiseNormal", "_RAISE_NORMAL")):
            if extra in mesh.attributes:
                attrs[stored] = buffer([x + 0.0 for d in mesh.attributes[extra].data for x in xyz(d.vector)],"f",3,34962)
        name = family+"_"+part
        node = dict(name=name, mesh=len(glb["meshes"]))
        if "arm" in obj:
            node["extras"] = {k: [round(v, 5) for v in obj[k]] for k in ("arm", "patch")}
        elif "rest" in obj:
            # Place, rotation and scale of every joint in the pose of the mesh.
            node["extras"] = dict(rest=[round(v, 5) for v in obj["rest"]])
        elif "wrist" in obj:
            node["extras"] = {k: [round(v, 5) for v in obj[k]] for k in ("wrist", "along")}
            node["extras"]["side"] = int(obj["side"])
        root["children"].append(len(glb["nodes"]))
        glb["nodes"].append(node)
        glb["meshes"].append(dict(name=name, primitives=[
            dict(attributes=attrs,indices=buffer(indices,"H",1,34963))]))
        print(name, count, len(indices)//3)

while len(blob)%4:
    blob.append(0)
glb["buffers"] = [dict(byteLength=len(blob))]
header = json.dumps(glb,separators=(",",":"),allow_nan=False).encode()
header += b" "*(-len(header)%4)
Path(destination).write_bytes(struct.pack("<4sIII4s",b"glTF",2,28+len(header)+len(blob),len(header),b"JSON")
                              + header + struct.pack("<I4s",len(blob),b"BIN\0") + blob)
