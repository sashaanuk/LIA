"""3D-модели промо-сайта LIA (версия 2). Запуск без окна:
    /Applications/Blender.app/Contents/MacOS/Blender -b -P blender/make_models.py
Результат: models/lia.glb и контрольный рендер blender/preview.png.
Модели: Sphere (голос AI), Star (звезда логотипа), Bubble (сообщение), Slot (окно записи), Ring (орбита), Shard (осколок сферы)."""
import bpy, bmesh, math, os
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)

def finish(obj, solid=0.0, bevel=0.0, seg=4, smooth=True):
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    if solid:
        m = obj.modifiers.new('s', 'SOLIDIFY'); m.thickness = solid; m.offset = 0
        bpy.ops.object.modifier_apply(modifier='s')
    if bevel:
        m = obj.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40)
        bpy.ops.object.modifier_apply(modifier='b')
    if smooth:
        bpy.ops.object.shade_smooth()
        m = obj.modifiers.new('n', 'WEIGHTED_NORMAL'); m.keep_sharp = True
        bpy.ops.object.modifier_apply(modifier='n')
    obj.select_set(False)
    return obj

def poly(name, pts):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new((x, y, 0)) for x, y in pts]; bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], ngon_method='BEAUTY')
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob

def rrect(w, h, radii, n=14):
    """Скруглённый прямоугольник; radii — радиусы углов: правый верхний, левый верхний, левый нижний, правый нижний."""
    cs = [(w/2, h/2, 0), (-w/2, h/2, 90), (-w/2, -h/2, 180), (w/2, -h/2, 270)]
    pts = []
    for (cx, cy, a0), r in zip(cs, radii):
        ox = cx - math.copysign(r, cx); oy = cy - math.copysign(r, cy)
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); pts.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    return pts

# Сфера
bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=1)
sp = bpy.context.object; sp.name = 'Sphere'; bpy.ops.object.shade_smooth(); sp.select_set(False)

# Звезда логотипа: длинный горизонтальный луч, короткий вертикальный, вогнутые бока
def star_pts(a=1.0, b=0.36, p=0.34, n=96):
    pts = []
    for i in range(n * 4):
        t = 2 * math.pi * i / (n * 4); c, s = math.cos(t), math.sin(t)
        pts.append((a * math.copysign(abs(c) ** (2 / p), c), b * math.copysign(abs(s) ** (2 / p), s)))
    return pts
st = finish(poly('Star', star_pts()), solid=0.05, bevel=0.012, seg=3)

# Сообщение: плашка с «хвостиком» — один угол острый
bb = finish(poly('Bubble', rrect(1.7, 0.92, (0.3, 0.3, 0.05, 0.3))), solid=0.14, bevel=0.05, seg=5)
# Окно записи: пилюля
sl = finish(poly('Slot', rrect(1.15, 0.4, (0.2, 0.2, 0.2, 0.2))), solid=0.1, bevel=0.04, seg=5)
# Орбита
bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.0035, major_segments=256, minor_segments=8)
rg = bpy.context.object; rg.name = 'Ring'; bpy.ops.object.shade_smooth(); rg.select_set(False)
# Осколок: долька сферической оболочки (для сборки сферы из частей)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1)
sh = bpy.context.object; sh.name = 'Shard'
bm = bmesh.new(); bm.from_mesh(sh.data)
dead = [v for v in bm.verts if not (v.co.normalized().dot(Vector((0.35, 0.3, 0.89)).normalized()) > 0.86)]
bmesh.ops.delete(bm, geom=dead, context='VERTS'); bm.to_mesh(sh.data); bm.free()
sh.select_set(False); finish(sh, solid=0.05, bevel=0.012, seg=2)

for i, o in enumerate([sp, st, bb, sl, rg, sh]): o.location = (0, 0, 0)
os.makedirs(os.path.join(HERE, '..', 'models'), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, '..', 'models', 'lia.glb'), export_format='GLB', export_apply=True, export_materials='NONE', export_yup=True)

# контрольный рендер: модели в ряд
for o, x in zip([sp, st, bb, sl, rg, sh], [-4.4, -1.9, 0.5, 2.6, 4.6, 6.4]): o.location = (x, 0, 0); o.rotation_euler = (math.radians(72), 0, math.radians(18)) if o is not sp else (0, 0, 0)
sp.scale = (.8,) * 3; rg.scale = (.8,) * 3
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam)
cam.location = (1, -13, 2.2); cam.rotation_euler = (math.radians(80.5), 0, 0); cam.data.lens = 50
sc = bpy.context.scene; sc.camera = cam; sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'MATCAP'; sc.display.shading.color_type = 'SINGLE'; sc.display.shading.single_color = (0.05, 0.1, 0.64)
sc.render.resolution_x, sc.render.resolution_y = 1600, 520; sc.render.film_transparent = False
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.93, 0.93, 0.93)
sc.render.filepath = os.path.join(HERE, 'preview.png'); bpy.ops.render.render(write_still=True)
print('OK', [(o.name, len(o.data.polygons)) for o in [sp, st, bb, sl, rg, sh]])
