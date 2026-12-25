"""Exporte les modèles en GLB : occlusion ambiante cuite dans la couleur des sommets, ombre au sol cuite en image.
python exporter.py <nom dans recettes.json> <dossier de sortie>"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import importlib

def ao(samples=48, dist=.35, bas=.34):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.render.bake.target = 'VERTEX_COLORS'
    w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = dist
    bpy.ops.mesh.primitive_plane_add(size=12); sol = bpy.context.object
    faits = set()
    for o in [o for o in s.objects if o.type == 'MESH' and o is not sol]:
        if o.data.name in faits: continue
        faits.add(o.data.name)
        a = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = a
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO')
        n = len(a.data); c = np.empty(n * 4, np.float32); a.data.foreach_get('color', c); c = c.reshape(-1, 4)
        v = np.clip(c[:, 0], 0, 1) ** .8; v = bas + (1 - bas) * v; c[:, 0] = c[:, 1] = c[:, 2] = v; c[:, 3] = 1; a.data.foreach_set('color', c.ravel())
    return sol

def ombre(sol, path, res=256):
    """Ombre de contact : occlusion du sol, vue de dessus, en niveaux de gris."""
    s = bpy.context.scene; pts = [o.matrix_world @ v.co for o in s.objects if o.type == 'MESH' and o is not sol for v in o.data.vertices]
    r = max(max(abs(p.x), abs(p.y)) for p in pts); half = r * 1.35 + .12
    m = bpy.data.materials.new('o'); m.use_nodes = True; im = bpy.data.images.new('o', res, res, float_buffer=True); nd = m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; m.node_tree.nodes.active = nd
    sol.data.materials.clear(); sol.data.materials.append(m); sol.scale = (half / 6,) * 3; bpy.context.view_layer.update()
    s.cycles.samples = 160; s.world.light_settings.distance = .9; s.render.bake.target = 'IMAGE_TEXTURES'; s.render.bake.margin = 0
    bpy.ops.object.select_all(action='DESELECT'); sol.select_set(True); bpy.context.view_layer.objects.active = sol; bpy.ops.object.bake(type='AO')
    a = np.array(im.pixels[:], np.float32).reshape(res, res, 4)[::-1, :, 0]
    return np.clip(1 - a, 0, 1), half

if __name__ == '__main__':
    import warnings; warnings.simplefilter('ignore')
    nom, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
    ref, args = json.load(open(os.path.join(os.path.dirname(__file__), 'recettes.json')))[nom]; mod, fn = ref.split('.'); getattr(importlib.import_module(mod), fn)(*args)
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if not o.parent: o.matrix_world = Matrix.Rotation(math.pi, 4, 'Z') @ o.matrix_world   # l'avant regarde la caméra dans le visualiseur
    bpy.context.view_layer.update(); finish(); sol = ao(bas=.34 if mod == 'sieges' else .52); o, half = ombre(sol, None); bpy.data.objects.remove(sol)
    np.save(f'{out}/{nom}-ombre.npy', (o * 255).astype(np.uint8))
    bpy.ops.export_scene.gltf(filepath=f'{out}/{nom}.glb', export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_animations=False, export_cameras=False, export_lights=False)
    P = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == 'MESH' for v in o.data.vertices]
    json.dump({'nom': nom, 'ombre': half, 'min': [min(p[i] for p in P) for i in range(3)], 'max': [max(p[i] for p in P) for i in range(3)]}, open(f'{out}/{nom}.json', 'w'))
    print('ok', nom, os.path.getsize(f'{out}/{nom}.glb') // 1024, 'Ko')
