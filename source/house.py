# Desert house, built entirely from this script. Written by Claude for the Brophy Student AI Council site.
# Run:  blender -b -P house.py -- <job> <outdir> [W H samples]
#   job = test | stills | shots
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['test', '.']
JOB, OUT = argv[0], os.path.abspath(argv[1])
W, H, SAMPLES = (int(argv[2]), int(argv[3]), int(argv[4])) if len(argv) > 4 else (768, 512, 32)
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

# ---------------------------------------------------------------- materials
def principled(name, color, rough=.6, metal=0.0, **extra):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in extra.items():
        key = k.replace('_', ' ')
        if key in b.inputs: b.inputs[key].default_value = v
    return m

def add_bump(m, scale, strength, detail=6.0, coord='Object'):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); bp = nt.nodes.new('ShaderNodeBump')
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; bp.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs[coord], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return n

def rammed_earth():
    m = principled('RammedEarth', (.62, .42, .27), .85); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    warp = nt.nodes.new('ShaderNodeTexNoise'); warp.inputs['Scale'].default_value = .35
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = .22
    band = nt.nodes.new('ShaderNodeTexNoise'); band.noise_dimensions = '1D'; band.inputs['Scale'].default_value = 7.5; band.inputs['Detail'].default_value = 3
    ramp = nt.nodes.new('ShaderNodeValToRGB'); r = ramp.color_ramp
    r.elements[0].position = .28; r.elements[0].color = (.36, .21, .13, 1); r.elements[1].position = .74; r.elements[1].color = (.80, .60, .40, 1)
    e = r.elements.new(.5); e.color = (.60, .38, .23, 1)
    grain = nt.nodes.new('ShaderNodeTexNoise'); grain.inputs['Scale'].default_value = 60; grain.inputs['Detail'].default_value = 8
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = .35
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5
    L = nt.links.new
    L(tc.outputs['Object'], sep.inputs[0]); L(tc.outputs['Object'], warp.inputs['Vector']); L(tc.outputs['Object'], grain.inputs['Vector'])
    L(warp.outputs['Fac'], mul.inputs[0]); L(sep.outputs['Z'], add.inputs[0]); L(mul.outputs[0], add.inputs[1]); L(add.outputs[0], band.inputs['W'])
    L(band.outputs['Fac'], ramp.inputs['Fac']); L(ramp.outputs['Color'], mix.inputs['A']); L(grain.outputs['Color'], mix.inputs['B'])
    L(mix.outputs['Result'], b.inputs['Base Color']); L(band.outputs['Fac'], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    return m

M = {
    'earth': rammed_earth(),
    'steel': principled('Steel', (.025, .025, .028), .38, 1.0),
    'wood': principled('Walnut', (.33, .17, .08), .45),
    'concrete': principled('Concrete', (.62, .58, .52), .55),
    'glass': principled('Glass', (1, 1, 1), 0.0, Transmission_Weight=1.0, IOR=1.45),
    'water': principled('Water', (.01, .06, .08), .015, Coat_Weight=1.0),
    'sand': principled('Sand', (.58, .44, .31), .95),
    'rock': principled('Rock', (.50, .40, .31), .9),
    'cactus': principled('Saguaro', (.13, .26, .12), .7),
    'agave': principled('Agave', (.34, .42, .30), .6),
    'linen': principled('Linen', (.78, .73, .64), .9),
    'mountain': principled('Mountain', (.42, .30, .25), 1.0),
    'lamp': principled('Lamp', (1, .7, .4), .5, Emission_Color=(1, .62, .30, 1), Emission_Strength=0.0),
}
add_bump(M['concrete'], 40, .08); add_bump(M['sand'], 9, .9, 10); add_bump(M['rock'], 3, .9, 8); add_bump(M['water'], 1.6, .035, 2); add_bump(M['mountain'], .05, 1, 10)
add_bump(M['linen'], 300, .15)
cn = M['cactus'].node_tree  # saguaro ribs: a sine wave around the stem, used as bump
ctc = cn.nodes.new('ShaderNodeTexCoord'); csep = cn.nodes.new('ShaderNodeSeparateXYZ'); cm = cn.nodes.new('ShaderNodeMath'); cm.operation = 'MULTIPLY'; cm.inputs[1].default_value = math.tau * 9
cs = cn.nodes.new('ShaderNodeMath'); cs.operation = 'SINE'; cb = cn.nodes.new('ShaderNodeBump'); cb.inputs['Strength'].default_value = 1.0; cb.inputs['Distance'].default_value = .06
cr = cn.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.05, .12, .05, 1); cr.color_ramp.elements[1].color = (.17, .30, .13, 1)
cn.links.new(ctc.outputs['UV'], csep.inputs[0]); cn.links.new(csep.outputs['Y'], cm.inputs[0]); cn.links.new(cm.outputs[0], cs.inputs[0]); cn.links.new(cs.outputs[0], cb.inputs['Height'])
cn.links.new(cs.outputs[0], cr.inputs['Fac']); cn.links.new(cr.outputs['Color'], cn.nodes['Principled BSDF'].inputs['Base Color']); cn.links.new(cb.outputs['Normal'], cn.nodes['Principled BSDF'].inputs['Normal'])
sn = M['sand'].node_tree  # colour variation in the sand
n2 = sn.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = .25; n2.inputs['Detail'].default_value = 8
rp = sn.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (.40, .28, .19, 1); rp.color_ramp.elements[1].color = (.62, .47, .33, 1)
sn.links.new(n2.outputs['Fac'], rp.inputs['Fac']); sn.links.new(rp.outputs['Color'], sn.nodes['Principled BSDF'].inputs['Base Color'])
wn = M['wood'].node_tree  # wood grain
tcw = wn.nodes.new('ShaderNodeTexCoord'); mp = wn.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.6, 14, 14)
gr = wn.nodes.new('ShaderNodeTexNoise'); gr.inputs['Scale'].default_value = 3; gr.inputs['Detail'].default_value = 6
rw = wn.nodes.new('ShaderNodeValToRGB'); rw.color_ramp.elements[0].color = (.20, .10, .045, 1); rw.color_ramp.elements[1].color = (.46, .25, .12, 1)
wn.links.new(tcw.outputs['Object'], mp.inputs['Vector']); wn.links.new(mp.outputs['Vector'], gr.inputs['Vector']); wn.links.new(gr.outputs['Fac'], rw.inputs['Fac']); wn.links.new(rw.outputs['Color'], wn.nodes['Principled BSDF'].inputs['Base Color'])

# ---------------------------------------------------------------- geometry helpers
def box(name, center, size, mat, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); ob.location = center; col.objects.link(ob); me.materials.append(M[mat]); return ob

def blob(name, center, scale, mat, rough=.35, seed=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts:
        d = noise.noise(v.co * 1.3 + Vector((seed, seed * 2, 0))); v.co *= 1 + d * rough
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); ob.location = center; ob.scale = scale; ob.rotation_euler = (0, 0, seed); col.objects.link(ob); me.materials.append(M[mat]); return ob

def tube(name, pts, radius, mat):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 6; cu.use_fill_caps = True; cu.resolution_u = 16
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 3
    for p, co in zip(sp.points, pts): p.co = (*co, 1)
    ob = bpy.data.objects.new(name, cu); col.objects.link(ob); cu.materials.append(M[mat]); return ob

def saguaro(x, y, h, arms):
    r = .30
    tube('trunk', [(x, y, -.2), (x, y, h * .5), (x, y, h)], r, 'cactus')
    blob('cap', (x, y, h), (r, r, r * 1.3), 'cactus', 0)
    for side, z0, up in arms:
        ax = x + side * .95
        tube('arm', [(x, y, z0), (x + side * .55, y, z0 - .05), (ax, y, z0 + .15), (ax, y, z0 + .7), (ax, y, z0 + up)], r * .72, 'cactus')
        blob('armcap', (ax, y, z0 + up), (r * .72, r * .72, r * .95), 'cactus', 0)

def agave(x, y, s=1.0):
    n = 14
    for i in range(n):
        a = i / n * math.tau + random.random() * .3; tilt = math.radians(28 + random.random() * 40); ln = s * (.75 + random.random() * .5)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.07 * s, radius2=.004, depth=ln)
        for v in bm.verts: v.co.z += ln / 2; v.co.y *= .35
        me = bpy.data.meshes.new('leaf'); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new('leaf', me); ob.location = (x, y, 0); ob.rotation_euler = (tilt, 0, a); col.objects.link(ob); me.materials.append(M['agave'])

# ---------------------------------------------------------------- the house
FL = .2                                                   # floor level
box('ground', (0, 30, -.5), (400, 400, 1), 'sand')
box('patio', (1, 2.5, FL / 2), (26, 13, FL), 'concrete')
box('earth_L', (-6.5, 3, FL + 1.6), (6, 7, 3.2), 'earth')
box('earth_R', (9.5, 5.5, FL + 1.4), (5, 5, 2.8), 'earth')
box('earth_back', (1.5, 6.3, FL + 1.5), (10, .45, 3.0), 'earth')
box('roof', (1.2, 1.6, FL + 3.33), (21, 12, .22), 'steel')
box('soffit', (1.2, 1.6, FL + 3.2), (20.6, 11.6, .05), 'wood')
box('glass_front', (1.5, -.4, FL + 1.55), (10, .03, 3.1), 'glass')
box('glass_side', (6.5, 2.9, FL + 1.55), (.03, 6.6, 3.1), 'glass')
for i in range(8): box('mullion', (-3.5 + i * (10 / 7), -.4, FL + 1.55), (.06, .12, 3.1), 'steel')
for i in range(5): box('mullion_s', (6.5, -.4 + i * 1.65, FL + 1.55), (.12, .06, 3.1), 'steel')
box('rail_top', (1.5, -.4, FL + 3.06), (10, .12, .08), 'steel'); box('rail_bot', (1.5, -.4, FL + .04), (10, .12, .08), 'steel')
# interior
box('rug', (1.2, 2.6, FL + .01), (5.5, 3.6, .02), 'linen')
box('sofa', (1.2, 4.3, FL + .33), (3.4, 1.05, .5), 'linen', .08); box('sofa_back', (1.2, 4.75, FL + .65), (3.4, .28, .55), 'linen', .08)
box('table', (1.2, 2.5, FL + .2), (1.7, .9, .3), 'wood', .02)
for sx in (-1.6, 4.0): box('chair', (sx, 1.3, FL + .3), (.9, .9, .45), 'linen', .08); box('chair_b', (sx, 1.3 + (.35 if sx < 0 else .35), FL + .62), (.9, .2, .5), 'linen', .08)
# pool
PX, PY0, PY1 = 2.2, -16.0, -4.6
box('water', (PX, (PY0 + PY1) / 2, FL - .09), (3.2, PY1 - PY0, .02), 'water')
for dx in (-1.85, 1.85): box('coping', (PX + dx, (PY0 + PY1) / 2, FL / 2), (.5, PY1 - PY0 + 1, FL), 'concrete')
box('coping_n', (PX, PY1 + .25, FL / 2), (4.2, .5, FL), 'concrete'); box('coping_s', (PX, PY0 - .25, FL / 2), (4.2, .5, FL), 'concrete')
# desert
saguaro(8.2, -6.0, 6.4, [(-1, 2.6, 2.3), (1, 3.3, 1.7)]); saguaro(10.8, -3.0, 4.3, [(1, 2.0, 1.4)]); saguaro(-13.0, 9.0, 5.0, [(-1, 2.2, 1.8)])
for i, (x, y, s) in enumerate([(6.6, -7.6, (1.0, .8, .55)), (9.6, -8.2, (.6, .5, .4)), (-9.5, -3.5, (1.3, 1.0, .7)), (6.3, -12.5, (.8, .7, .45)), (-6.8, -7.0, (.5, .5, .35)), (12, -8, (1.1, .9, .6))]):
    blob('boulder', (x, y, s[2] * .45), s, 'rock', .35, i + 1)
blob('boulder', (-6.5, -15.5, .4), (1.2, .9, .6), 'rock', .35, 9); blob('boulder', (-4.9, -16.6, .2), (.5, .45, .3), 'rock', .35, 11)
for x, y, s in [(-4.4, -14.2, 1.2), (-7.8, -17.5, 1.0), (-2.6, -18.4, .8), (6.0, -8.8, 1.1), (7.6, -3.6, .9), (-6.2, -9.5, 1.2), (-7.6, -4.2, 1.0), (5.6, -14.5, 1.0), (9.4, -11, .8), (-5.6, -14.5, .9), (-10.5, -7.5, 1.1), (12.2, -5.3, .9)]:
    agave(x, y, s)
# mountains: a displaced ridge far behind
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=220, y_segments=40, size=1)
for v in bm.verts:
    x, y = v.co.x * 260, v.co.y * 50
    ridge = max(0, 1 - abs(y) / 50) ** 1.4
    hgt = (noise.fractal(Vector((x * .012, y * .03, 3.1)), 1.0, 2.0, 6) * .5 + .62) * 62 * ridge * (.55 + .45 * math.exp(-((x - 30) / 90) ** 2))
    v.co = Vector((x, y, max(0, hgt)))
me = bpy.data.meshes.new('mountains'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
mo = bpy.data.objects.new('mountains', me); mo.location = (10, 190, -1); col.objects.link(mo); me.materials.append(M['mountain'])

# ---------------------------------------------------------------- light, sky, camera
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')); col.objects.link(sun)
sun.data.angle = math.radians(1.2)
interior = []
for x in (-1.5, 1.5, 4.5):
    l = bpy.data.objects.new('warm', bpy.data.lights.new('warm', 'POINT')); l.location = (x, 2.8, FL + 2.7); l.data.color = (1, .62, .34); l.data.shadow_soft_size = .25; col.objects.link(l); l.visible_camera = False; l.visible_transmission = False; l.visible_glossy = False; interior.append(l)
for x in (-7, -3, 1, 5, 9):
    d = box('downlight', (x, -3.2, FL + 3.17), (.16, .16, .02), 'lamp')
world = bpy.data.worlds.new('World'); scene.world = world; world.use_nodes = True
wn = world.node_tree; bg = wn.nodes['Background']
sky = wn.nodes.new('ShaderNodeTexSky')
grad_tc = wn.nodes.new('ShaderNodeTexCoord'); grad_sep = wn.nodes.new('ShaderNodeSeparateXYZ'); grad = wn.nodes.new('ShaderNodeValToRGB')
wn.links.new(grad_tc.outputs['Generated'], grad_sep.inputs[0]); wn.links.new(grad_sep.outputs['Z'], grad.inputs['Fac'])
g = grad.color_ramp; g.elements[0].position = .0; g.elements[0].color = (1.0, .32, .10, 1); g.elements[1].position = .42; g.elements[1].color = (.012, .02, .11, 1)
e = g.elements.new(.09); e.color = (.75, .22, .25, 1); e = g.elements.new(.2); e.color = (.12, .08, .32, 1)

def time_of_day(dusk):
    elev = math.radians(-2 if dusk else 47); az = math.radians(-38)        # sun from the front left
    sun.rotation_euler = (math.radians(90) - elev, 0, az)
    sun.data.energy = .0 if dusk else 3.6; sun.data.color = (1, .55, .3) if dusk else (1, .96, .9)
    for l in interior: l.data.energy = 900 if dusk else 60
    M['lamp'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 40 if dusk else 0
    for lk in list(bg.inputs['Color'].links): wn.links.remove(lk)
    if dusk:
        wn.links.new(grad.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = .55
    else:
        ok = False
        for t in ('MULTIPLE_SCATTERING', 'SINGLE_SCATTERING', 'NISHITA', 'HOSEK_WILKIE'):
            try: sky.sky_type = t; ok = True; break
            except Exception: pass
        for attr, val in (('sun_elevation', elev), ('sun_rotation', math.radians(142)), ('sun_disc', False), ('air_density', 1.0), ('dust_density', .6), ('aerosol_density', .6)):
            try: setattr(sky, attr, val)
            except Exception: pass
        wn.links.new(sky.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = .11 if ok and sky.sky_type != 'HOSEK_WILKIE' else 1.0
        print('SKY', sky.sky_type)

cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); col.objects.link(cam); scene.camera = cam
cam.data.lens = 26; cam.data.clip_end = 2000
tgt = bpy.data.objects.new('Target', None); col.objects.link(tgt)
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
def aim(pos, look, lens=30): cam.location = pos; tgt.location = look; cam.data.lens = lens
HERO = ((-2.4, -22.5, 1.5), (2.6, 0.5, 2.3))

# ---------------------------------------------------------------- render setup
scene.render.engine = 'CYCLES'; cy = scene.cycles
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind; prefs.get_devices()
            devs = [d for d in prefs.devices if d.type == kind]
            if devs:
                for d in prefs.devices: d.use = d.type == kind
                cy.device = 'GPU'; print('GPU', kind, [d.name for d in devs]); break
        except Exception as ex: print('no', kind, ex)
except Exception as ex: print('GPU setup failed', ex)
cy.samples = SAMPLES; cy.use_denoising = True; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02
cy.max_bounces = 8; cy.transmission_bounces = 8; cy.glossy_bounces = 4
scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'; scene.render.use_persistent_data = True
try: scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as ex: print('view', ex)
scene.view_settings.exposure = -.9
vl = bpy.context.view_layer

clay = principled('Clay', (.82, .80, .76), .9)
wire = bpy.data.materials.new('Wire'); wire.use_nodes = True; wt = wire.node_tree; wt.nodes.clear()
wo = wt.nodes.new('ShaderNodeOutputMaterial'); we = wt.nodes.new('ShaderNodeEmission'); wf = wt.nodes.new('ShaderNodeWireframe'); wr = wt.nodes.new('ShaderNodeValToRGB')
wf.use_pixel_size = True; wf.inputs['Size'].default_value = 1.1
wr.color_ramp.elements[0].color = (.012, .011, .010, 1); wr.color_ramp.elements[1].color = (.87, .83, .74, 1)
wt.links.new(wf.outputs['Fac'], wr.inputs['Fac']); wt.links.new(wr.outputs['Color'], we.inputs['Color']); wt.links.new(we.outputs['Emission'], wo.inputs['Surface'])

def still(name, override=None, dusk=False, samples=None):
    time_of_day(dusk); vl.material_override = override
    if override is wire: bg.inputs['Strength'].default_value = 0
    cy.samples = samples or SAMPLES
    scene.render.filepath = os.path.join(OUT, name); bpy.ops.render.render(write_still=True); print('WROTE', name)

if JOB == 'test':
    aim(*HERO); still('test.png')
elif JOB == 'stills':
    aim(*HERO)
    still('wire.png', wire, samples=8); still('clay.png', clay, samples=max(48, SAMPLES // 2)); still('final.png'); still('dusk.png', dusk=True)
elif JOB == 'shots':
    N = 54
    shots = [('a', False, ((2.2, -24, .75), (2.2, 0, 1.9)), ((2.2, -17.2, .95), (2.2, 2, 2.0)), 22),
             ('b', False, ((-17, -10, 2.4), (1.5, 1, 1.8)), ((-9, -18.5, 2.0), (2.5, 1, 1.9)), 28),
             ('c', True, ((-5.5, -13, 1.6), (2, 3, 1.7)), ((-2.2, -6.5, 1.6), (2.4, 3, 1.7)), 30)]
    only = argv[5] if len(argv) > 5 else ''
    for tag, dusk, (p0, l0), (p1, l1), lens in shots:
        if only and tag not in only: continue
        time_of_day(dusk); vl.material_override = None; cy.samples = SAMPLES
        for f in range(N):
            k = f / (N - 1); k = k * k * (3 - 2 * k)
            aim(Vector(p0).lerp(Vector(p1), k), Vector(l0).lerp(Vector(l1), k), lens)
            scene.render.filepath = os.path.join(OUT, f'{tag}_{f:03d}.png'); bpy.ops.render.render(write_still=True)
        print('SHOT', tag, 'done')
