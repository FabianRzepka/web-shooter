"""Build the freight hall and reusable cargo kit in Blender, in metres."""
import bpy
import json
from math import sin, cos, pi
from pathlib import Path

base = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
bpy.context.preferences.filepaths.save_version = 0
iron, black, zinc = '45515b', '28323b', '9eacb1'
ivory, yellow, glass = 'fff1cd', 'ffb52e', 'bde8fc'
paint = '32689b'
groups, mats = {}, {}


def start(name):
    global root, parts, collection
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    root = bpy.data.objects.new(name, None)
    collection.objects.link(root)
    groups[name] = 0
    parts = {}


def mesh(name, data, color, finish=0):
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.parent = root
    if color not in mats:
        mat = bpy.data.materials.new(color)
        mat.use_nodes = True
        rgb = [(v / 255) ** 2.2 for v in bytes.fromhex(color)]
        mat.diffuse_color = (*rgb, 1)
        mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*rgb, 1)
        mats[color] = mat
    data.materials.append(mats[color])
    obj['role'], obj['order'] = 'Part', len(root.children)
    obj['finish'], obj['tint'] = finish, color == paint
    groups[root.name] += sum(len(p.vertices) - 2 for p in data.polygons)
    return obj


def end():
    for (name, color, finish), (verts, faces) in parts.items():
        data = bpy.data.meshes.new(name)
        data.from_pydata(verts, [], faces)
        data.update()
        mesh(name, data, color, finish)


# Author in game axes. Roll braces in the XY plane before turning around Y.
def box(name, color, x, y, z, w, h, d, finish=0, roll=0, yaw=0):
    verts, faces = parts.setdefault((name, color, finish), ([], []))
    k = len(verts)
    for i in range(8):
        u, v, t = [(0.5 if i & mask else -0.5) * size
                   for mask, size in [(1, w), (2, h), (4, d)]]
        r = u*cos(roll) - v*sin(roll)
        verts.append((x + cos(yaw)*r + sin(yaw)*t, -z + sin(yaw)*r - cos(yaw)*t, y + u*sin(roll) + v*cos(roll)))
    for f in [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4),
              (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]:
        faces.append(tuple(k + i for i in f))


def stencil(label, x, y, z, size, angle=0):
    font = bpy.data.curves.new(label, 'FONT')
    font.body, font.size = label, size
    font.align_x, font.align_y = 'CENTER', 'CENTER'
    font.offset = 0.012 * size
    font.resolution_u = 3
    raw = bpy.data.objects.new('Type', font)
    collection.objects.link(raw)
    bpy.context.view_layer.update()
    data = bpy.data.meshes.new_from_object(raw)
    bpy.data.objects.remove(raw, do_unlink=True)
    obj = mesh('Stencil ' + label, data, ivory)
    obj.location = (x, -z, y)
    obj.rotation_euler = (pi/2, 0, angle)


for opened in (False, True):
    start('Through' if opened else 'Sealed')
    # Posts, rails and end caps meet at x=3.8 and |z|=1.3. Keep the
    # corrugated sheets inside that frame, with no overlapping top faces.
    box('Deck', '645549', 0, 0.019, 0, 8, 0.03, 2.65, 7)
    box('Lid', paint, 0, 2.716, 0, 7.6, 0.108, 2.64)
    for i in range(22):
        box('Roof ribs', paint, (i-10.5)*0.35, 2.782, 0, 0.18, 0.036, 2.6)
    for s in (-1, 1):
        box('Panels', paint, 0, 1.4, s*1.418, 7.6, 2.44, 0.08)
        for i in range(22):
            box('Flutes', paint, (i-10.5)*0.35, 1.4, s*1.466, 0.175, 2.44, 0.068)
        for h in (0.09, 2.71):
            box('Edge rails', paint, 0, h, s*1.41, 7.6, 0.18, 0.18)
        x = -s*(1.55 if opened else 2.9)
        box('ID field', black, x, 2.18, s*1.508, 1.56, 0.58, 0.034)
        stencil('OP  07', x, 2.19, s*1.53, 0.39, 0 if s > 0 else pi)
        for t in (-1, 1):
            box('Posts', paint, s*3.9, 1.4, t*1.4, 0.2, 2.44, 0.2)
            for h in (0.09, 2.71):
                box('Castings', iron, s*3.9, h, t*1.4, 0.2, 0.18, 0.2)
                box('Reflector', yellow, s*3.63, h, t*1.508, 0.31, 0.083, 0.02)
            if opened:
                box('Folded doors', paint, s*3.2, 1.37, t*1.535, 1.39, 2.47, 0.075)
                for i in (-1, 1):
                    box('Lock rods', zinc, s*3.2+i*0.41, 1.37, t*1.59, 0.045, 2.35, 0.05)
                    box('Latches', iron, s*3.2+i*0.32, 1, t*1.62, 0.26, 0.09, 0.055)
            else:
                box('Doors', paint, s*3.89, 1.327, t*0.65, 0.11, 2.586, 1.29)
                for h in (0.28, 1.1, 1.85, 2.48):
                    box('Door ribs', paint, s*3.947, h, t*0.65, 0.04, 0.17, 1.19)
                for r in (0.27, 1.08):
                    box('Lock rods', zinc, s*3.987, 1.37, t*r, 0.05, 2.52, 0.051)
                    box('Latches', iron, s*4.012, 1, t*(r-0.085), 0.058, 0.1, 0.28)
        box('Lintel', paint, s*3.9, 2.71, 0, 0.2, 0.18, 2.6)
        if opened:
            for i in range(-3, 4):
                box('Lining', iron, i*1.1, 1.35, s*1.36, 0.055, 2.64, 0.04)
            box('Sill', yellow, s*3.93, 0.035, 0, 0.13, 0.012, 2.63)
            for i in range(-4, 5):
                box('Caution', yellow, s*4.009, 2.71, i*0.31, 0.022, 0.16, 0.16)
    end()

start('Gangway')
for i, wood in enumerate(('a77748', 'b78351', '99693f', 'bf915d', 'af7f4e')):
    x = (i-2)*0.388
    box('Planks', wood, x, -0.047, 0, 0.382, 0.094, 4, 2)
    for z in (-1.75, 1.75):
        box('Studs', iron, x, 0, z, 0.05, 0.012, 0.05)
for x in (-0.776, 0.776):
    box('Stringers', iron, x, -0.135, 0, 0.14, 0.09, 4)
end()

start('Flight')
for i in range(16):
    z, h = 2.625-i*0.35, (i+1)*0.175
    box('Risers', iron, 0, h/2, z, 2.4, h, 0.35)
    box('Treads', '849097', 0, h-0.02, z, 2.42, 0.044, 0.348)
    box('Nosing', yellow, 0, h-0.023, z+0.155, 2.43, 0.052, 0.052)
end()

start('Sandbags')
# Stagger the joints, taper the stack and leave a lower firing rest on
# the right. Rings bulge at the sewn edge and flatten at contact patches.
def sack(x, y, z, width, row, index):
    seed = row*19 + index*7
    canvas = ('b79563', 'c1a473', 'af9466', 'c6ac7d', 'b79a6f')[seed % 5]
    verts, faces = parts.setdefault(('Hessian', canvas, 8), ([], []))
    k = len(verts)
    outline = [(-.82, -1), (-.18, -.99), (.63, -1), (.94, -.83),
               (1, -.33), (.99, .53), (.79, .96), (.1, 1),
               (-.57, .98), (-.94, .79), (-1, .27), (-.99, -.62)]
    n = len(outline)
    rings = [(-.13, .78), (-.093, .94), (-.006, 1), (.006, 1.035),
             (.024, .985), (.099, .91), (.13, .72)]
    a = .044*sin(seed)
    for h, scale in rings:
        for i, (u, v) in enumerate(outline):
            r = (width/2+.006)*u*scale
            t = (.305-.009*row)*v*scale + .007*sin(seed+i)
            lift = .009*sin(seed+i*2) + .008*u*cos(seed)
            verts.append((x+r*cos(a)-t*sin(a), -z+t*cos(a)+.012*sin(seed), y+h+lift))
    # Use the narrow band of the bag itself for the seam, not a decal.
    seam, stitches = parts.setdefault(('Rolled seams', '907950', 8), ([], []))
    start_ring = len(seam)
    seam.extend(verts[k+2*n:k+4*n])
    for j in range(len(rings)-1):
        for i in range(n):
            p = k+j*n+i
            q = k+j*n+(i+1)%n
            if j == 2:
                u, v = start_ring+i, start_ring+(i+1)%n
                stitches.append((u, v, v+n, u+n))
            else:
                faces.append((p, q, q+n, p+n))
    faces.append(tuple(k+i for i in reversed(range(n))))
    faces.append(tuple(k+n*(len(rings)-1)+i for i in range(n)))


for row in range(6):
    widths = ([.72]*3 if row%2 == 0 else [.36, .72, .72, .36]) if row < 4 else (
        [.72, .72] if row == 4 else [.36, .72, .36])
    left = -1.08
    for i, width in enumerate(widths):
        sack(left+width/2, .1225+row*.245, 0, width, row, i)
        left += width
end()

# Same size as arenaWidth and arenaDepth in src/tdm.js. Twelve bays long.
W, D = 52, 64
X, Z, bay = W/2, D/2, D/12
start('Hall')
box('Apron', '97938b', 0, -0.12, 0, W+1, 0.24, D+1, 4)
for i in range(-4, 5):
    for j in range(-5, 6):
        x, z = i*6, j*bay
        if not i:
            box('Seams', '686e70', 0, 0, z, W, 0.004, 0.028)
        if not j and abs(x+3) < X:
            box('Seams', '686e70', x+3, 0, 0, 0.028, 0.004, D)
        if abs(i) in (1, 3) and abs(j) < 4:
            k = 7 if abs(i)==1 else 20.5
            x = k if i>0 else -k
            box('Bay paint', 'ffcf65', x-(4.4 if i>0 else -4.4), 0.005, z, 0.11, 0.006, bay-0.15)
            box('Bay paint', 'ffcf65', x, 0.005, z, 8.9 if abs(i)==1 else 7.3, 0.006, 0.11)
for s in (-1, 1):
    team = '2573b6' if s > 0 else 'be4934'
    box('Dock wall', 'ada393', 0, 6, s*(Z+0.3), W, 12, 0.6, 4)
    box('Dock stripe', team, 0, 4.5, s*Z, W, 3, 0.09)
    stencil('DOCK   ' + ('01' if s > 0 else '02'), 0, 7.6, s*(Z-0.1), 2.4, pi if s > 0 else 0)
    box('Marking', team, 0, 0.006, (Z-5)*s, W, 0.01, 0.32)
    for x in (-15.5, 0, 15.5):
        box('Shutter', black, x, 2.7, s*(Z-0.06), 8.5, 5.4, 0.15)
        for i in range(16):
            box('Slats', iron, x, i*0.32+0.16, s*(Z-0.15), 8, 0.3, 0.05)
        for t in (-1, 1):
            box('Guards', yellow, x+t*4.15, 0.8, s*(Z-0.22), 0.22, 1.6, 0.22)
    # Flush approach chevrons mark the two high routes from each dock.
    for x, z in ((-14, 20.25), (15.5, 19.35)):
        for t in (-1, 1):
            for i in range(2):
                box('Stair paint', ivory, s*(x+t*0.33), 0.014, s*(z+i*0.46),
                    0.8, 0.008, 0.14, yaw=-t*0.47)
    box('Side wall', 'b4ac9f', s*(X+0.35), 6, 0, 0.52, 12, D, 4)
    box('Skirt', '596671', s*(X+0.08), 1.2, 0, 0.18, 2.4, D, 4)
    box('Rail', iron, s*(X-0.2), 9.2, 0, 0.45, 0.6, D)
    for y in (5.0, 5.18):
        box('Conduit', iron, s*(X-0.14), y, 0, 0.09, 0.09, D)
    for j in range(-6, 6):
        z = (j+0.5)*bay
        post = j*bay
        if j > -6:
            box('Columns', iron, s*(X+0.06), 6, post, 0.42, 12, 0.38)
            box('Junction', black, s*(X-0.18), 5.1, post, 0.19, 0.48, 0.42)
            box('Dock lamp', iron, s*(X-0.2), 3.86, post, 0.35, 0.28, 0.71)
            box('Lens', ivory, s*(X-0.39), 3.86, post, 0.06, 0.16, 0.56)
            for k in range(4):
                box('Warning', yellow, s*(X-0.165), 0.27+k*0.39, post, 0.03, 0.2, 0.38)
        box('Windows', black, s*X, 7, z, 0.25, 3.2, 4.7)
        for k in range(-2, 3):
            for h in (6.25, 7.75):
                box('Panes', glass, s*(X-0.13), h, z+k*0.9, 0.065, 1.42, 0.82)
        box('Stripe', '2573b6' if z>0 else 'be4934', s*X, 2.6, z, 0.12, 0.4, bay-0.2)
        stencil(('A' if s<0 else 'B') + str(7+j), s*(X-0.06), 4, z, 1.65, -s*pi/2)
end()

start('Canopy')
box('Ceiling', '53606b', 0, 12.1, 0, W+1, 0.2, D+1)
for j in range(-6, 6):
    z = bay*j
    if j > -6:
        for h in (10, 11.8):
            box('Truss', iron, 0, h, z, W, 0.24, 0.32)
        for i in range(18):
            box('Web', iron, W/18*(i-8.5), 10.9, z, 3.4, 0.14, 0.17, roll=(-1)**i*0.54)
    for x in (-18, -6, 6, 18):
        if j > -6:
            box('Lamp', black, x, 9.8, z, 3.6, 0.24, 0.68)
            box('Diffuser', ivory, x, 9.65, z, 3.35, 0.09, 0.55)
        box('Roof light', glass, x, 11.95, z+bay/2, 3.5, 0.14, 4.5)
end()

for layer in bpy.context.view_layer.layer_collection.children:
    layer.hide_viewport = layer.name != 'Through'
source = 'assets/source/environment/freight.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(base / source), compress=True)
manifest = base / 'assets/props-manifest.json'
props = json.loads(manifest.read_text())
props['freight'] = dict(source=source, output='assets/build/environment/freight.glb', groups=groups)
manifest.write_text(json.dumps(props, indent=2) + '\n')
print(groups)
