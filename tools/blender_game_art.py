# Builds the game art for Courseware Studio in Blender and renders it to public/img/game/.
# Run: blender -b -P tools/blender_game_art.py
# Look: SMEOT workshop. Silver tubes + black joint covers (like the real cobot), SMEOT blue accents,
# perforated aluminium table, navy walls. No real controls or safety parts are drawn.
import bpy, math, os, bmesh
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img', 'game')
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        try:
            sc.render.engine = eng
            break
        except TypeError:
            continue
    if sc.render.engine == 'CYCLES':
        sc.cycles.samples = 48
    sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (0.55, 0.6, 0.68, 1); bg.inputs[1].default_value = 0.6
    return sc

def mat(name, color, metal=0.0, rough=0.4, emit=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if emit:
        for key in ('Emission Color', 'Emission'):
            if key in p.inputs:
                p.inputs[key].default_value = (*emit, 1)
                break
        if 'Emission Strength' in p.inputs:
            p.inputs['Emission Strength'].default_value = 3.0
    return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

M = {}
def mats():
    M['silver'] = mat('silver', srgb('#d7dbe0'), 0.85, 0.28)
    M['black'] = mat('black', srgb('#1d2026'), 0.1, 0.45)
    M['blue'] = mat('blue', srgb('#0093d0'), 0.2, 0.35)
    M['grey'] = mat('grey', srgb('#8f969e'), 0.6, 0.35)
    M['alu'] = mat('alu', srgb('#b9bec4'), 0.8, 0.35)
    M['navy'] = mat('navy', srgb('#1b2a4a'), 0.0, 0.8)
    M['wood'] = mat('wood', srgb('#c8935a'), 0.0, 0.7)
    M['wood_d'] = mat('wood_d', srgb('#7a5530'), 0.0, 0.7)
    M['gold'] = mat('gold', srgb('#ffd23f'), 0.9, 0.25)
    M['ball'] = mat('ball', srgb('#e8c33a'), 0.0, 0.3)
    M['lamp'] = mat('lamp', srgb('#bfe9fb'), 0.0, 0.2, emit=srgb('#7fd0f3'))

def cyl(name, r, d, loc, rot=(0, 0, 0), m='silver', verts=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.data.materials.append(M[m])
    bev = o.modifiers.new('bev', 'BEVEL'); bev.width = min(r, d) * 0.12; bev.segments = 3
    bpy.ops.object.shade_smooth()
    return o

def box(name, size, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = size; o.data.materials.append(M[m])
    bpy.ops.object.transform_apply(scale=True)
    bev = o.modifiers.new('bev', 'BEVEL'); bev.width = min(size) * 0.08; bev.segments = 3
    return o

def parent(child, par):
    child.parent = par
    child.matrix_parent_inverse = par.matrix_world.inverted()

def cobot(origin=(0, 0, 0), j=(30, -35, 70, -35, 0), scale=1.0, ball=False):
    """A generic 6-axis cobot: base, shoulder, upper arm, elbow, forearm, wrist, two-finger gripper."""
    ox, oy, oz = origin
    root = bpy.data.objects.new('cobot_root', None); bpy.context.collection.objects.link(root)
    base = cyl('base', 0.16, 0.14, (0, 0, 0.07), m='black'); parent(base, root)
    ring = cyl('base_ring', 0.165, 0.025, (0, 0, 0.15), m='blue'); parent(ring, root)
    # J1 turn
    j1 = bpy.data.objects.new('J1', None); bpy.context.collection.objects.link(j1); j1.location = (0, 0, 0.16); parent(j1, root)
    sh = cyl('shoulder', 0.12, 0.2, (0, 0, 0.26), m='black'); parent(sh, j1)
    # J2 shoulder pitch, axis Y
    j2 = bpy.data.objects.new('J2', None); bpy.context.collection.objects.link(j2); j2.location = (0, 0, 0.36); parent(j2, j1)
    jc2 = cyl('j2_cover', 0.12, 0.26, (0, 0, 0.36), rot=(math.pi / 2, 0, 0), m='black'); parent(jc2, j2)
    up = cyl('upper_arm', 0.075, 0.56, (0, 0, 0.36 + 0.31), m='silver'); parent(up, j2)
    # J3 elbow
    j3 = bpy.data.objects.new('J3', None); bpy.context.collection.objects.link(j3); j3.location = (0, 0, 0.36 + 0.62); parent(j3, j2)
    jc3 = cyl('j3_cover', 0.1, 0.22, (0, 0, 0.98), rot=(math.pi / 2, 0, 0), m='black'); parent(jc3, j3)
    band = cyl('j3_band', 0.103, 0.03, (0, 0.06, 0.98), rot=(math.pi / 2, 0, 0), m='blue'); parent(band, j3)
    fo = cyl('forearm', 0.06, 0.48, (0, 0, 0.98 + 0.27), m='silver'); parent(fo, j3)
    # J5 wrist
    j5 = bpy.data.objects.new('J5', None); bpy.context.collection.objects.link(j5); j5.location = (0, 0, 0.98 + 0.54); parent(j5, j3)
    jc5 = cyl('j5_cover', 0.075, 0.17, (0, 0, 1.52), rot=(math.pi / 2, 0, 0), m='black'); parent(jc5, j5)
    fl = cyl('flange', 0.055, 0.08, (0, 0, 1.62), m='grey'); parent(fl, j5)
    led = cyl('led', 0.058, 0.012, (0, 0, 1.585), m='lamp'); parent(led, j5)
    # gripper
    gb = box('gripper_body', (0.16, 0.07, 0.09), (0, 0, 1.705), 'black'); parent(gb, j5)
    for s in (-1, 1):
        f = box(f'finger_{s}', (0.022, 0.05, 0.12), (s * (0.045 if ball else 0.06), 0, 1.8), 'grey'); parent(f, j5)
    if ball:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(0, 0, 1.83)); b = bpy.context.object
        b.data.materials.append(M['ball']); bpy.ops.object.shade_smooth(); parent(b, j5)
    j1.rotation_euler = (0, 0, math.radians(j[0]))
    j2.rotation_euler = (0, math.radians(j[1]), 0)
    j3.rotation_euler = (0, math.radians(j[2]), 0)
    j5.rotation_euler = (0, math.radians(j[3]), 0)
    # Move and scale only after every part hangs under the root, so the whole robot moves together.
    root.location = origin; root.scale = (scale, scale, scale)
    return root

def perforated_table(size=(3, 2), loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    t = bpy.context.object; t.scale = (size[0], size[1], 1); t.name = 'table'
    m = bpy.data.materials.new('perf'); m.use_nodes = True
    nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Metallic'].default_value = 0.8; p.inputs['Roughness'].default_value = 0.4
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (size[0] * 20, size[1] * 20, 1)
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Randomness'].default_value = 0.0
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.18; ramp.color_ramp.elements[0].color = (0.08, 0.09, 0.1, 1); ramp.color_ramp.elements[1].position = 0.22; ramp.color_ramp.elements[1].color = (0.62, 0.65, 0.68, 1)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], vo.inputs['Vector'])
    nt.links.new(vo.outputs['Distance'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    t.data.materials.append(m)
    return t

def light_rig(target=(0, 0, 0.8), strength=1.0):
    for loc, e, size in (((3, -3, 4), 900, 3), ((-3, -2, 2.5), 350, 4), ((0, 4, 3), 500, 3)):
        bpy.ops.object.light_add(type='AREA', location=loc)
        l = bpy.context.object; l.data.energy = e * strength; l.data.size = size
        d = Vector(target) - l.location; l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def camera(loc, target, lens=50, ortho=None):
    bpy.ops.object.camera_add(location=loc)
    c = bpy.context.object; c.data.lens = lens
    if ortho: c.data.type = 'ORTHO'; c.data.ortho_scale = ortho
    d = Vector(target) - c.location; c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = c
    return c

def render(name, w, h, transparent=True, fmt='PNG'):
    sc = bpy.context.scene
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = fmt
    if fmt == 'PNG': sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    else: sc.render.image_settings.quality = 88
    sc.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)

# 1. Hero cobot, transparent (runner player stand-in, quiz host, landing)
sc = reset(); mats()
cobot(j=(25, -30, 75, -45, 0), ball=True)
light_rig(); camera((2.0, -2.3, 1.5), (0, 0, 0.95), lens=55)
render('cobot_hero.png', 800, 1000)

# 2. Quiz "thinking" pose and "celebrate" pose
for name, joints in (('cobot_think.png', (-20, 10, 40, 30, 0)), ('cobot_cheer.png', (10, -5, 10, 0, 0))):
    sc = reset(); mats(); cobot(j=joints); light_rig(); camera((1.9, -2.2, 1.4), (0, 0, 1.0), lens=50)
    render(name, 700, 800)

# 3. Crate obstacle (runner), front three-quarter
sc = reset(); mats()
box('crate', (0.6, 0.6, 0.6), (0, 0, 0.3), 'wood')
for z in (0.08, 0.52):
    box(f'plank{z}', (0.62, 0.62, 0.06), (0, 0, z), 'wood_d')
for x in (-0.28, 0.28):
    for y in (-0.28, 0.28):
        box(f'post{x}{y}', (0.06, 0.06, 0.6), (x, y, 0.3), 'wood_d')
light_rig((0, 0, 0.3), 0.6); camera((1.5, -1.8, 1.2), (0, 0, 0.28), lens=60)
render('crate.png', 320, 320)

# 4. Bolt pickup (hex nut)
sc = reset(); mats()
bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.3, depth=0.14, location=(0, 0, 0), rotation=(math.radians(70), 0, math.radians(20)))
nut = bpy.context.object; nut.data.materials.append(M['gold'])
b = nut.modifiers.new('bev', 'BEVEL'); b.width = 0.02; b.segments = 3
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.12, depth=0.3, location=(0, 0, 0), rotation=(math.radians(70), 0, math.radians(20)))
hole = bpy.context.object; hole.hide_render = True
bo = nut.modifiers.new('hole', 'BOOLEAN'); bo.object = hole; bo.operation = 'DIFFERENCE'
light_rig((0, 0, 0), 0.4); camera((0, -2.2, 0.5), (0, 0, 0), lens=80)
render('bolt.png', 200, 200)

# 5. Workshop backdrop for the runner horizon: navy wall, SMEOT blue stripe, a row of cobots on perforated tables
sc = reset(); mats()
box('wall', (40, 0.2, 6), (0, 6, 3), 'navy')
box('stripe', (40, 0.22, 0.25), (0, 5.95, 2.4), 'blue')
for i, x in enumerate(range(-14, 15, 4)):
    perforated_table((2.6, 1.4), (x, 3.6, 0.9))
    box(f'leg{i}', (2.4, 1.2, 0.88), (x, 3.6, 0.44), 'grey')
    cobot(origin=(x, 3.6, 0.9), j=(-30 + i * 17, -25 + (i % 3) * 15, 60 + (i % 2) * 20, -30, 0), scale=0.8, ball=i % 2 == 0)
for i, x in enumerate(range(-16, 17, 8)):
    bpy.ops.object.light_add(type='AREA', location=(x, 2, 5.5)); l = bpy.context.object; l.data.energy = 1500; l.data.size = 3
light_rig((0, 4, 1), 0.8)
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0)); fl = bpy.context.object; fl.data.materials.append(M['alu'])
camera((0, -4, 2.2), (0, 4, 1.4), lens=22)
render('workshop_bg.jpg', 1920, 560, transparent=False, fmt='JPEG')
print('DONE')
