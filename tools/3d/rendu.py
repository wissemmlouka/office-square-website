"""Contrôle : rend un modèle comme la photo du fournisseur (même caméra). python rendu.py <modele> <vue…>"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import importlib

def scene(res=700, samples=24):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
    s.render.resolution_x = s.render.resolution_y = res; s.view_settings.view_transform = 'Standard'; s.render.threads_mode = 'AUTO'
    import warnings; warnings.simplefilter('ignore'); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    bpy.ops.mesh.primitive_plane_add(size=30); p = bpy.context.object; p['sol'] = 1; m = bpy.data.materials.new('sol'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.95, .95, .95, 1); p.data.materials.append(m)
    l = bpy.data.lights.new('cle', 'AREA'); l.energy = 90; l.size = 2.2; o = bpy.data.objects.new('cle', l); s.collection.objects.link(o); o.location = (1.8, 1.9, 3); o.rotation_euler = (Vector((0, 0, .5)) - o.location).to_track_quat('-Z', 'Y').to_euler()

def camera(az, D=4.8, H=1.028, horizon=163, px=1400, cx=705):
    """az : 0 = face, 90 = profil (avant à droite), 180 = dos."""
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o)
    a = math.radians(az); o.location = (D * math.sin(a), D * math.cos(a), H); o.rotation_euler = (math.pi / 2, 0, math.pi - a)
    c.sensor_width = 36; c.lens = 36 * D / (px * MM); c.shift_y = -(px / 2 - horizon) / px; c.shift_x = (px / 2 - cx) / px; s.camera = o

if __name__ == '__main__':
    mod, fn = sys.argv[1].split('.'); f = getattr(importlib.import_module(mod), fn); f(*[eval(x) for x in sys.argv[2].split(';') if x]); finish(); scene(int(os.environ.get('RES', 700)), int(os.environ.get('S', 16)))
    for v in sys.argv[3:]:
        camera(float(v)); bpy.context.scene.render.filepath = f'/tmp/r3d/{fn}-{v}.png'; bpy.ops.render.render(write_still=True)
    print('tris', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons))
