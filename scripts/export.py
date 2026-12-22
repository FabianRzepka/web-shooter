"""Read-only background export. The caller validates before publishing."""
import bpy, sys

if ".".join(map(str, bpy.app.version)) != sys.argv[-2]:
    raise RuntimeError("Expected Blender " + sys.argv[-2])


def hidden_faces(mesh):
    """Faces entirely inside another closed shell of the same part."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    # Coincident vertices belong to one shell even when their colors differ.
    ids, parent = {}, list(range(len(mesh.vertices)))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for v in mesh.vertices:
        key = tuple(round(x * 1e6) for x in v.co)
        parent[find(v.index)] = find(ids.setdefault(key, v.index))
    for e in mesh.edges:
        parent[find(e.vertices[0])] = find(e.vertices[1])
    shells = {}
    for p in mesh.polygons:
        shells.setdefault(find(p.vertices[0]), []).append(p)
    co = [v.co for v in mesh.vertices]
    boxes = {}
    for key, polys in shells.items():
        used = [co[i] for p in polys for i in p.vertices]
        boxes[key] = ([min(p[d] for p in used) for d in range(3)],
                      [max(p[d] for p in used) for d in range(3)],
                      BVHTree.FromPolygons(co, [list(p.vertices) for p in polys]))
    ray = Vector((0.5773, 0.2113, 0.7887)).normalized()
    def inside(point, tree):
        hits = 0
        while (hit := tree.ray_cast(point, ray)[0]) is not None:
            hits += 1
            point = hit + ray * 1e-6
        return hits % 2 == 1
    hidden = set()
    for key, polys in shells.items():
        for p in polys:
            pts = [co[i] for i in p.vertices]
            mid = sum(pts, Vector()) / len(pts)
            samples = [mid] + [mid + (q - mid) * k for q in pts for k in (0.999, 0.6)]
            samples += [(a + b) / 2 * 0.999 + mid * 0.001 for a, b in zip(pts, pts[1:] + pts[:1])]
            for other, (lo, hi, tree) in boxes.items():
                if other != key and all(
                    lo[d] <= min(q[d] for q in pts) + 1e-5 and hi[d] >= max(q[d] for q in pts) - 1e-5
                    for d in range(3)
                ) and all(inside(q, tree) for q in samples):
                    hidden.add(p.index)
                    break
    return hidden


def smooth_faces(obj, source):
    # Models with custom normals are exported as shaded in Blender.
    hidden = hidden_faces(source) if obj.get("cull_hidden") else set()
    source.calc_loop_triangles()
    tris = [t for t in source.loop_triangles if t.polygon_index not in hidden]
    corner = source.corner_normals
    return ([list(t.vertices) for t in tris],
            [tuple(corner[i].vector) for t in tris for i in t.loops])


def triangulate_weapon(obj):
    # The original generator triangulated before reflecting X/Y. Restore that
    # winding temporarily so Blender chooses the same diagonals on bevels.
    source = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    points = [tuple(v.co) for v in source.vertices]
    temp = bpy.data.meshes.new("Triangulation")
    temp.from_pydata([(y, x, z) for x, y, z in points], [],
                     [list(reversed(p.vertices)) for p in source.polygons])
    temp.calc_loop_triangles()
    faces = [list(reversed(t.vertices)) for t in temp.loop_triangles]
    normals = [(t.normal.y, t.normal.x, t.normal.z) for t in temp.loop_triangles for _ in range(3)]
    bpy.data.meshes.remove(temp)
    if source.has_custom_normals:
        faces, normals = smooth_faces(obj, source)
    used = sorted({i for face in faces for i in face})
    if len(used) < len(points):
        compact = {i: n for n, i in enumerate(used)}
        points = [points[i] for i in used]
        faces = [[compact[i] for i in face] for face in faces]
    data = bpy.data.meshes.new(obj.name)
    data.from_pydata(points, [], faces)
    data.update()
    data.normals_split_custom_set(normals)
    # Blender re-normalizes custom split normals and substitutes +Z for
    # zero-area faces. Keep the exact flat shading for the game alongside
    # standard GLB normals. Three signed bytes fit losslessly in a float.
    flat = data.attributes.new(name="_normal8", type="FLOAT", domain="CORNER")
    flat.data.foreach_set("value", [
        sum((round(127 * n) + 127) << (8 * i) for i, n in enumerate((x, z, -y)))
        for x, y, z in normals
    ])
    for name in ("Tint", "_paint"):
        attr = source.attributes[name]
        if attr.domain != "POINT":
            raise ValueError(f"{obj.name}: {name} must be a point attribute")
        key, width = ("color", 4) if name == "Tint" else ("value", 1)
        values = [0.0] * (len(source.vertices) * width)
        attr.data.foreach_get(key, values)
        out = data.attributes.new(name=name, type=attr.data_type, domain="POINT")
        out.data.foreach_set(key, [x for i in used for x in values[width * i:width * (i + 1)]])
    obj.modifiers.clear()
    obj.data = data


for obj in bpy.context.scene.objects:
    if obj.type == "MESH" and obj.name in ("Body", "Magazine"):
        triangulate_weapon(obj)

result = bpy.ops.export_scene.gltf(
    filepath=sys.argv[-1], export_format="GLB", export_yup=True,
    export_apply=True, export_cameras=False, export_lights=False,
    export_animations=False, export_attributes=True,
    export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
    export_materials="NONE",
)
if "FINISHED" not in result:
    raise RuntimeError(result)
