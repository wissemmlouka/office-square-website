"""Petite bibliothèque de modélisation pour les produits Office Square (Blender en module Python : pip install bpy).
Unité : millimètre. Repère : x vers la droite, y vers l'avant du produit, z vers le haut. L'export passe en mètres."""
import math
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix

MM = 0.001
MATS = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()

def srgb(h):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v]

def mat(name, colour, rough=.5, metal=0.0, **extra):
    """Le nom de la matière sert au visualiseur : « tissu », « maille », « bois »… reçoivent leur texture côté site."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(colour), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in extra.items(): b.inputs[k].default_value = v
    MATS[name] = m
    return m

def mesh(name, verts, faces, material, uvs=None, parent=None, smooth=True, sub=0, angle=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(float(c) * MM for c in v) for v in verts], [], faces); me.update()
    if uvs is not None:
        l = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for li in p.loop_indices: l.data[li].uv = uvs[me.loops[li].vertex_index]
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if material: me.materials.append(material)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    if smooth:
        for p in me.polygons: p.use_smooth = True
        if angle: o['angle'] = angle
    if parent: o.parent = parent
    return o

def group(name, parent=None, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); o.location = [c * MM for c in at]
    if parent: o.parent = parent
    return o

def interp(points, t):
    """Catmull-Rom centripète simplifiée sur une liste de valeurs (ou de vecteurs), t dans [0, 1]."""
    P = np.asarray(points, float); n = len(P) - 1; x = min(max(t, 0), 1) * n; i = min(int(x), n - 1); f = x - i
    p1, p2 = P[i], P[i + 1]; p0 = P[i - 1] if i else 2 * p1 - p2; p3 = P[i + 2] if i + 2 <= n else 2 * p2 - p1
    return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)

def keyed(table, v):
    """Courbe donnée par {position: valeur}, lissée."""
    ks = sorted(table); 
    if v <= ks[0]: return np.asarray(table[ks[0]], float)
    if v >= ks[-1]: return np.asarray(table[ks[-1]], float)
    i = max(j for j, k in enumerate(ks) if k <= v); a, b = ks[i], ks[i + 1]
    get = lambda j: np.asarray(table[ks[j]], float)
    m = lambda j: (get(min(j + 1, len(ks) - 1)) - get(max(j - 1, 0))) / (ks[min(j + 1, len(ks) - 1)] - ks[max(j - 1, 0)])
    f = (v - a) / (b - a); h = b - a
    return (2 * f ** 3 - 3 * f ** 2 + 1) * get(i) + (f ** 3 - 2 * f ** 2 + f) * h * m(i) + (-2 * f ** 3 + 3 * f ** 2) * get(i + 1) + (f ** 3 - f ** 2) * h * m(i + 1)

def spaced(n, k=.75):
    """n valeurs de -1 à 1, resserrées vers les bords (k = 0 régulier, 1 très resserré)."""
    s = np.linspace(-1, 1, n); return (1 - k) * s + k * np.sin(s * math.pi / 2)

def cushion(name, surface, thick, material, nu=25, nv=33, p=10, q=10, corner=9, uvscale=1.0, parent=None, back=1.0, seam=.42, sub=0):
    """Coussin : surface(u, v) -> (point, normale), u et v dans [-1, 1]. thick = épaisseur (nombre ou f(u, v)).
    p, q : raideur des bords ; corner : arrondi des angles (grand = angle vif) ; back : part de l'épaisseur derrière."""
    U, V = spaced(nu, .85), spaced(nv, .85); T = thick if callable(thick) else (lambda u, v: thick)
    F, B, UV = [], [], []
    for v in V:
        for u in U:
            m = max(abs(u), abs(v), 1e-9); s = m / (abs(u) ** corner + abs(v) ** corner) ** (1 / corner) if corner and m > 1e-6 else 1
            a, b = u * s, v * s
            pt, no = surface(a, b); pt = np.asarray(pt, float); no = np.asarray(no, float); no /= np.linalg.norm(no)
            h = T(a, b) * max(0, 1 - abs(u) ** p) ** seam * max(0, 1 - abs(v) ** q) ** seam
            F.append(pt + no * h); B.append(pt - no * h * (back(a, b) if callable(back) else back))
    f = lambda i, j, o: o + j * nu + i; N = nu * nv; faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            faces.append([f(i, j, 0), f(i + 1, j, 0), f(i + 1, j + 1, 0), f(i, j + 1, 0)])
            faces.append([f(i, j, N), f(i, j + 1, N), f(i + 1, j + 1, N), f(i + 1, j, N)])
    # Repères de texture : longueurs réelles le long de la surface, en mètres.
    G = np.array(F).reshape(nv, nu, 3)
    du = np.concatenate([np.zeros((nv, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); du -= du[:, [nu // 2]]
    dv = np.concatenate([np.zeros((1, nu)), np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2), 0)], 0); dv = np.repeat(dv[:, [nu // 2]], nu, 1)
    uv = np.stack([du, dv], 2).reshape(-1, 2) * MM * uvscale
    return mesh(name, F + B, faces, material, uvs=[tuple(x) for x in np.concatenate([uv, uv])], parent=parent, sub=sub)

def ring(w, h, k, n):
    """Section superelliptique : k = 2 ellipse, k grand = rectangle arrondi."""
    out = []
    for i in range(n):
        a = 2 * math.pi * (i + .5) / n; c, s = math.cos(a), math.sin(a)
        out.append((w / 2 * math.copysign(abs(c) ** (2 / k), c), h / 2 * math.copysign(abs(s) ** (2 / k), s)))
    return out

def sweep(name, path, size, material, n=16, steps=40, k=3, up=(0, 0, 1), parent=None, cap=True, round_ends=0, frame=None, uv=False, closed=False):
    """Tube le long d'une courbe. path : liste de points ou f(t). size : (largeur, épaisseur) ou f(t). La largeur suit « up » croisé avec la tangente."""
    P = path if callable(path) else (lambda t: interp(path, t)); S = size if callable(size) else (lambda t: size)
    ts = list(np.linspace(0, 1, steps + 1))
    if closed: ts = ts[:-1]
    V, UVs, rings = [], [], []
    L = 0; last = None
    for t in ts:
        e = 1e-3; a, b = np.asarray(P((t - e) % 1 if closed else max(0, t - e)), float), np.asarray(P((t + e) % 1 if closed else min(1, t + e)), float)
        d = b - a; d /= np.linalg.norm(d); c = np.asarray(P(t), float)
        U = np.asarray(frame(t) if frame else up, float); side = np.cross(d, U); side /= np.linalg.norm(side); nn = np.cross(side, d)
        w, h = S(t)[:2]; kk = S(t)[2] if len(S(t)) > 2 else k
        if round_ends and not closed:
            r = round_ends; tl = min(t, 1 - t) * 1.0; f = 1 if tl >= r else math.sqrt(max(0, 1 - (1 - tl / r) ** 2)) * .92 + .08
            w, h = w * f, h * f
        if last is not None: L += np.linalg.norm(c - last)
        last = c; rings.append(len(V)); sec = ring(w, h, kk, n)
        for i, (x, y) in enumerate(sec): V.append(c + side * x + nn * y); UVs.append((i / n * 2 * (w + h) * MM, L * MM))
    F = []; m = len(rings)
    for j in range(m if closed else m - 1):
        A, B = rings[j], rings[(j + 1) % m]
        for i in range(n): F.append([A + i, A + (i + 1) % n, B + (i + 1) % n, B + i])
    if cap and not closed: F += [list(range(rings[0], rings[0] + n))[::-1], list(range(rings[-1], rings[-1] + n))]
    return mesh(name, V, F, material, uvs=UVs if uv else None, parent=parent, angle=40 if cap and not round_ends else None)

def lathe(name, profile, material, n=40, at=(0, 0, 0), axis='z', parent=None, angle=35):
    """Révolution : profile = [(rayon, hauteur)…]."""
    V, F = [], []; at = np.asarray(at, float)
    for r, h in profile:
        for i in range(n):
            a = 2 * math.pi * i / n; x, y = r * math.cos(a), r * math.sin(a)
            V.append(at + {'z': (x, y, h), 'x': (h, x, y), 'y': (x, h, y)}[axis])
    for j in range(len(profile) - 1):
        for i in range(n): F.append([j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i])
    if profile[0][0] > 0: F.append(list(range(n))[::-1])
    if profile[-1][0] > 0: F.append(list(range((len(profile) - 1) * n, len(profile) * n)))
    return mesh(name, V, F, material, parent=parent, angle=angle)

def box(name, lo, hi, material, r=2, seg=3, parent=None, uvaxis=None, wood=False, taper=None):
    """Pavé à arêtes adoucies. wood : fil du bois dans la plus grande longueur."""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    V = [((lo[0], hi[0])[i], (lo[1], hi[1])[j], (lo[2], hi[2])[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    if taper: V = [taper(np.array(v)) for v in V]
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh(name, V, F, material, parent=parent, angle=35)
    if r:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, .45 * min(hi - lo)) * MM; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .5
    o['box'] = 1
    return o

def prism(name, outline, z0, z1, material, r=2, seg=3, parent=None, plane='xy', at=0):
    """Plaque extrudée depuis un contour fermé. plane « xy » : épaisseur en z ; « yz » : épaisseur en x ; « xz » : épaisseur en y."""
    n = len(outline); put = {'xy': lambda a, b, c: (a, b, c), 'yz': lambda a, b, c: (c, a, b), 'xz': lambda a, b, c: (a, c, b)}[plane]
    V = [put(a, b, z0) for a, b in outline] + [put(a, b, z1) for a, b in outline]
    F = [list(range(n))[::-1], [n + i for i in range(n)]] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    o = mesh(name, V, F, material, parent=parent, angle=35)
    if r:
        b = o.modifiers.new('b', 'BEVEL'); b.width = r * MM; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = 1.0
    o['box'] = 1
    return o

def rrect(w, d, r, n=8, cx=0, cy=0):
    out = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); out.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (d / 2 - r) + r * math.sin(a)))
    return out

def place(o, loc=(0, 0, 0), rz=0, rx=0, ry=0):
    o.matrix_local = Matrix.Translation([c * MM for c in loc]) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ o.matrix_local
    return o

def copy(o, parent=None):
    c = o.copy(); bpy.context.scene.collection.objects.link(c)
    if parent is not None: c.parent = parent
    return c

def mirror(o, name=None, parent=None):
    """Double symétrique en x, avec sa propre géométrie."""
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.name = name or o.name + '-g'
    c.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(c.data); bm.free()
    if parent is not None: c.parent = parent
    return c

def finish():
    """Applique les modificateurs, adoucit les normales, calcule les repères de texture manquants (projection par face)."""
    dg = bpy.context.evaluated_depsgraph_get()
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH': continue
        if o.modifiers:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me
            for m in old.materials:
                if m.name not in [x.name for x in me.materials if x]: me.materials.append(m)
        me = o.data
        for p in me.polygons: p.use_smooth = True
        if o.get('angle'): me.set_sharp_from_angle(angle=math.radians(o['angle']))
        if not me.uv_layers:
            l = me.uv_layers.new(name='UVMap'); bb = [max(v.co[i] for v in me.vertices) - min(v.co[i] for v in me.vertices) for i in range(3)]; long = max(range(3), key=lambda i: bb[i])
            for p in me.polygons:
                n = [abs(c) for c in p.normal]; ax = n.index(max(n)); a, b = [i for i in range(3) if i != ax]
                if a != long and b == long: a, b = b, a
                for li in p.loop_indices:
                    c = me.vertices[me.loops[li].vertex_index].co; l.data[li].uv = (c[a], c[b])
