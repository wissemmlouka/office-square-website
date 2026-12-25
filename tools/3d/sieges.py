"""Sièges modélisés d'après les photos du fournisseur (face, profil, dos, trois quarts)."""
from lib import *

def matieres(coque='#e9eae9', tissu='#879a9b'):
    return dict(tissu=mat('tissu', tissu, .95), coque=mat('coque', coque, .42), noir=mat('noir', '#36393b', .5), manchette=mat('manchette', '#626566', .62), chrome=mat('chrome', '#d6d8da', .18, 1.0), roue=mat('roue', '#3a3d3f', .55))

def roulette(parent, M, r=342, a=0, R=33):
    g = group('roulette', parent)
    for s in (-1, 1):
        lathe('roue', [(0, s * 4), (R - 5, s * 4), (R, s * 8), (R, s * 21), (R - 4, s * 25), (R - 9, s * 25.6), (R - 11, s * 24.6), (0, s * 24.6)][::s], M['roue'], n=36, axis='x', at=(0, r, R), parent=g, angle=30)
    sweep('capot', lambda t: (0, r + (R - 7) * math.cos(math.radians(20 + 190 * t)), R + (R - 7) * math.sin(math.radians(20 + 190 * t))), (8, 10), M['noir'], steps=16, n=8, up=(1, 0, 0), parent=g)
    lathe('axe', [(8, R + 20), (11, R + 28), (11, R + 40)], M['noir'], n=20, at=(0, r, 0), parent=g)
    place(g, rz=a)
    return g

def etoile(parent, M, mat_pied, r=342, top=196, bout=109, dessous=68, larg=(60, 34), haut=(66, 40), arc=.0, decal=0):
    """Piètement à cinq branches, en une pièce avec le moyeu."""
    b = group('pietement', parent)
    def dessus(x):
        return keyed({0: top, 60: top - 4, 130: top - 22, 236: (top + bout) / 2 - 8, r - 10: bout, r + 12: bout - 6}, x)
    for k in range(5):
        P = []; n = 22
        def branche(t):
            x = t * (r + 13); return x
        V, F, rings = [], [], 0; sec = 14
        for j in range(n + 1):
            x = (r + 14) * (1 - (1 - j / n) ** 1.0); zt = float(dessus(x)); h = float(keyed({0: haut[0], 110: haut[0] - 8, 236: haut[1] + 5, r - 26: haut[1] - 8, r - 14: zt - dessous, r + 14: zt - dessous}, x)); w = float(keyed({0: larg[0], 60: larg[0] - 8, 236: larg[1] + 4, r - 10: larg[1] - 2, r + 14: larg[1] - 6}, x))
            if j == n: h *= .8; w *= .72
            for (a, c) in ring(w, h, 3.2, sec):
                V.append((a * (1 - .16 * (c / h + .5)) if h else a, x, zt - h / 2 + c))
        for j in range(n):
            for i in range(sec): F.append([j * sec + i, j * sec + (i + 1) % sec, (j + 1) * sec + (i + 1) % sec, (j + 1) * sec + i])
        F.append([n * sec + i for i in range(sec)])
        o = mesh('branche', V, F, mat_pied, parent=b, sub=1); place(o, rz=72 * k + decal)
        roulette(b, M, r, 72 * k + decal)
    lathe('moyeu', [(20, top + 3), (31, top + 2), (37, top - 5), (41, top - 30), (38, top - 66), (30, top - 74), (0, top - 74)], mat_pied, parent=b)
    return b

def verin(parent, M, z0, z1, manchon=90):
    lathe('manchon', [(27, z0 - 2), (25, z0 + 4), (23.5, z0 + manchon - 3), (22, z0 + manchon), (13, z0 + manchon)], M['noir'], parent=parent)
    lathe('tige', [(12.5, z0 + manchon - 60), (12.5, z1)], M['chrome'], n=28, parent=parent)

def rhea(tete=False):
    reset(); M = matieres(); R = group('Rhea')
    etoile(R, M, M['coque'])
    verin(R, M, 196, 350)
    H = group('hauteur', R)                       # tout ce qui monte avec le vérin
    # Mécanisme et manettes
    prism('mecanisme', [(-84, 404), (144, 404), (146, 368), (98, 344), (-58, 342), (-84, 362)], -60, 60, M['noir'], r=7, parent=H, plane='yz')
    prism('mecanisme-2', [(-70, 356), (100, 356), (72, 334), (-40, 334)], -38, 38, M['noir'], r=6, parent=H, plane='yz')
    for s in (-1, 1):
        sweep('manette', [(s * 50, 42, 356), (s * 100, 46, 356), (s * 165, 52, 354), (s * 226, 58, 350)], lambda t: (18 + 26 * t ** 2, 13 - 5 * t, 2.6), M['noir'], steps=20, up=(0, 0, 1), parent=H, round_ends=.12)
    sweep('manette-3', [(-70, 60, 398), (-120, 62, 392), (-160, 64, 376), (-232, 68, 350)], lambda t: (8 + 20 * t ** 2, 7, 2.4), M['noir'], steps=20, parent=H, round_ends=.1)
    # Assise
    A = group('assise', H)
    def plan(u, v, w=(236, 252), y=(-190, 300)):
        t = (v + 1) / 2; W = w[0] + (w[1] - w[0]) * min(1, t * 1.5)
        return u * W, y[0] + (y[1] - y[0]) * t + (-34 * u * u if v > 0 else 0) * max(0, v) ** 2
    def assise(u, v):
        x, y = plan(u, v); z = 512 - 15 * (1 - u * u) - 16 * max(0, (v - .4) / .6) ** 2.4 + 8 * math.exp(-((v - .35) / .3) ** 2)
        return (x, y, z), (0, 0, 1)
    cushion('coussin', assise, 46, M['tissu'], nu=41, nv=41, p=16, q=15, corner=5.5, seam=.42, parent=A, back=lambda a, b: (.95 + .42 * (1 - a * a)) * (1 - .22 * max(0, b) ** 4))
    def socle(u, v):
        x, y = plan(u, v, (232, 248), (-184, 294)); z = 446 + 30 * u * u - 8 * max(0, (v - .5) / .5) ** 2 * (1 - u * u) + 6 * v
        return (x, y, z), (0, 0, 1)
    cushion('socle', socle, 15, M['coque'], nu=31, nv=31, p=14, q=14, corner=5, parent=A)
    # Accoudoirs : potence fixe, fourreau et manchette mobiles
    potence = sweep('potence', [(150, -52, 428), (205, -55, 424), (250, -56, 432), (278, -52, 458), (290, -46, 500), (291, -38, 540)], lambda t: (74 - 38 * t, 24 - 10 * t, 3.2), M['coque'], steps=36, up=None, frame=lambda t: (-math.sin(min(1, t * 1.35) * math.pi / 2), 0, math.cos(min(1, t * 1.35) * math.pi / 2)), parent=A)
    B = group('bras-d', A, (0, 0, 0))
    fourreau = sweep('fourreau', [(290, -45, 488), (291, -27, 540), (292, -4, 600), (293, 22, 640), (293, 36, 664)], lambda t: (keyed({0: 46, .45: 52, .75: 66, 1: 104}, t), keyed({0: 27, .6: 30, .85: 38, 1: 50}, t), 3.4), M['coque'], steps=30, up=(1, 0, 0), parent=B)
    bouton = box('bouton', (300, 52, 622), (314, 66, 645), M['coque'], r=4, parent=B)
    P = group('manchette-d', B, (293, 40, 664)); 
    def dessus(u, v):
        return (293 - 293 + u * 50, 30 + v * 116, 14 + 5 * v * v - 3 * u * u), (0, 0, 1)
    man = cushion('manchette', dessus, 15, M['manchette'], nu=19, nv=27, p=3.2, q=5, corner=3.4, seam=.6, parent=P, back=.95)
    # Dossier
    D = group('dossier', H, (0, -70, 372))        # pivot de l'inclinaison
    dec = lambda o: place(o, (0, 70, -372))
    prof = {552: -129, 475: -187, 581: -115, 628: -102, 667: -100, 715: -110, 782: -134, 882: -168, 960: -190, 1044: -208}
    def larg(z): return float(keyed({475: 214, 560: 229, 640: 225, 760: 212, 900: 201, 1044: 192}, z))
    def avant(u, v):
        z = 477 + (v + 1) / 2 * (1041 - 477); e = 6; W = larg(z)
        y = float(keyed(prof, z)); s = (float(keyed(prof, z + e)) - float(keyed(prof, z - e))) / (2 * e)
        c = 34 * (1 - abs(u) ** 2.2)
        nx = -.30 * u; z += 7 * (1 - u * u) * max(0, v) ** 6 - 24 * (1 - u * u) * max(0, -v) ** 6
        return (u * W, y - 17 - c, z), (nx, 1, -s)
    dec(cushion('dossier-avant', avant, 17, M['tissu'], nu=33, nv=45, p=36, q=60, corner=40, seam=.36, parent=D))
    arr = {619: -232, 676: -224, 734: -225, 801: -235, 878: -249, 945: -258, 1031: -280}; ava = {619: -164, 676: -160, 734: -172, 801: -194, 878: -214, 945: -226, 1031: -246}
    def arriere(u, v):
        z = 612 + (v + 1) / 2 * (1052 - 612); r, a = float(keyed(arr, z)), float(keyed(ava, z)); s = (float(keyed(arr, z + 6)) - float(keyed(arr, z - 6))) / 12
        z += 6 * (1 - u * u) * max(0, v) ** 6 - 24 * (1 - u * u) * max(0, -v) ** 4 + 10 * u * u * max(0, -v) ** 4
        W = 204 - 4 * max(0, v)
        return (u * W, r + 16 + 16 * u * u - 6, z), (.22 * u, -1, s)
    def ep(u, v):
        z = 612 + (v + 1) / 2 * (1052 - 612); return max(14, (float(keyed(ava, z)) - float(keyed(arr, z))) / 2 - 4)
    dec(cushion('dossier-arriere', lambda u, v: (lambda p, n: ((p[0], p[1] + ep(u, v) - 14, p[2]), n))(*arriere(u, v)), ep, M['tissu'], nu=31, nv=37, p=40, q=50, corner=34, seam=.36, parent=D))
    pts = [(196, -237, 1040), (200, -216, 945), (203, -189, 849), (207, -166, 772), (212, -145, 705), (216, -137, 662), (222, -149, 609), (229, -180, 552), (234, -203, 512), (234, -221, 466), (212, -210, 420), (160, -174, 382), (84, -128, 357), (0, -104, 347)]
    path = pts + [(-x, y, z) for x, y, z in pts[-2::-1]]
    W = [9, 11, 15, 20, 28, 34, 42, 47, 49, 48, 50, 52, 54, 55]; T = [10, 12, 14, 16, 18, 20, 24, 30, 36, 40, 41, 41, 40, 39]
    sym = lambda L, t: float(interp(L + L[-2::-1], t))
    def vers(t):
        p = interp(path, t); q = np.array([0, p[1], 600 if p[2] < 600 else p[2]]) - p; return q / np.linalg.norm(q)
    dec(sweep('cadre', path, lambda t: (sym(W, t), sym(T, t), 3.4), M['coque'], n=18, steps=150, frame=vers, parent=D, round_ends=.012))
    dec(sweep('traverse', [(226, -206, 500), (200, -222, 482), (110, -246, 455), (0, -254, 446), (-110, -246, 455), (-200, -222, 482), (-226, -206, 500)], (14, 44), M['coque'], steps=50, k=4, n=14, parent=D))
    dec(sweep('appui-lombaire', [(132, -196, 612), (70, -204, 592), (0, -207, 584), (-70, -204, 592), (-132, -196, 612)], lambda t: (14, 6 + 30 * math.sin(math.pi * t)), M['coque'], steps=36, k=3, n=14, parent=D))
    L = group('lombaires', D, (0, 0, 0))
    yb = lambda z: float(keyed(arr, z)) - 7
    plaque = [(x, z + 682) for x, z in rrect(40, 118, 19.9, 10)]
    o = prism('glissiere', plaque, 0, 7, M['coque'], r=2.5, plane='xz', parent=D); place(o, (0, 70 - 236, -372), rx=2)
    dec(box('rainure', (-4, -238.5, 668), (4, -229, 724), M['noir'], r=2, parent=D))
    dec(cushion('curseur', lambda u, v: ((u * 15, -239 - 3 * (1 - v * v), 652 + v * 24), (0, -1, 0)), 7, M['coque'], nu=13, nv=15, p=5, q=5, corner=4, parent=L))
    dec(cushion('curseur-prise', lambda u, v: ((u * 14, -254 + v * 10, 651 + 2 * v), (0, 0, 1)), 4, M['coque'], nu=11, nv=11, p=5, q=5, corner=4, parent=L))
    if tete: appui_tete(D, M, dec)
    for g, s in ((B, 'bras-g'),):
        G = group(s, A)
        for o in (fourreau, bouton): mirror(o, parent=G)
        PG = group('manchette-g', G, (-293, 40, 664)); mirror(man, parent=PG)
    mirror(potence, parent=A)
    return R

def appui_tete(D, M, dec):
    T = group('tete', D)
    dec(sweep('mat', [(0, -272, 950), (0, -292, 1030), (0, -290, 1090), (0, -262, 1130)], lambda t: (30 - 6 * t, 15, 3.4), M['coque'], steps=24, up=(0, 1, 0), parent=T, round_ends=.06))
    def coussin(u, v):
        z = 1138 + v * 52 + 8 * (1 - u * u) * v; return (u * (138 - 10 * v), -214 + 44 * u * u - 16 * v * v, z), (-.5 * u, 1, .2 * v)
    dec(cushion('tete-coussin', coussin, 9, M['tissu'], nu=25, nv=17, p=10, q=8, corner=5, parent=T))
    a = [(138 * math.copysign(abs(math.cos(t)) ** .55, math.cos(t)), 52 * math.copysign(abs(math.sin(t)) ** .55, math.sin(t))) for t in np.linspace(0, 2 * math.pi, 61)[:-1]]
    dec(sweep('tete-cadre', [(x, -222 + 44 * (x / 138) ** 2 - 16 * (z / 52) ** 2, 1138 + z) for x, z in a + a[:1]], (15, 11), M['coque'], steps=80, n=10, frame=lambda t: (0, 1, 0), parent=T, closed=True))
    dec(sweep('tete-bras', [(-105, -190, 1128), (-60, -236, 1122), (0, -258, 1120), (60, -236, 1122), (105, -190, 1128)], (30, 12), M['coque'], steps=30, k=3.4, up=(0, 1, .0), parent=T))

def seagull():
    reset(); M = matieres(tissu='#6f979d'); R = group('Seagull'); tp = mat('tissu-lisse', '#7ba0a6', .6); M['lisse'] = tp
    etoile(R, M, M['coque'], r=331, top=232, bout=142, dessous=84, larg=(52, 30), haut=(84, 48))
    lathe('manchon', [(27, 232), (25, 238), (24, 270), (13, 270)], M['noir'], parent=R); lathe('tige', [(12.5, 250), (12.5, 372)], M['chrome'], n=28, parent=R)
    H = group('hauteur', R)
    prism('mecanisme', [(-78, 414), (84, 414), (84, 398), (40, 384), (22, 352), (-22, 352), (-40, 384), (-78, 392)], -44, 44, M['noir'], r=5, parent=H, plane='yz')
    lathe('molette', [(0, 268), (33, 268), (35, 272), (35, 316), (33, 322), (22, 324), (20, 330), (22, 336), (20, 342), (22, 348), (20, 354), (20, 398), (0, 398)], M['noir'], at=(0, 84, 0), parent=H, n=32)
    sweep('levier', [(-40, -10, 402), (-120, -12, 400), (-196, -18, 394), (-218, -30, 376), (-228, -42, 350)], lambda t: (9 + 26 * max(0, t - .68) / .32, 7, 2.4), M['noir'], steps=28, parent=H, round_ends=.06)
    A = group('assise', H)
    def assise(u, v):
        t = (v + 1) / 2; W = 236 + 8 * t; y = -160 + 466 * t - 46 * u * u * max(0, v) ** 2 + 14 * u * u * max(0, -v) ** 2; z = 466 - 10 * (1 - u * u) - 24 * max(0, (v - .35) / .65) ** 2 + 6 * math.exp(-((v - .2) / .4) ** 2)
        return (u * W, y, z), (0, 0, 1)
    cushion('coussin', assise, 26, M['tissu'], nu=37, nv=37, p=14, q=14, corner=4.6, seam=.5, parent=A, back=lambda a, b: 1.0 + .3 * (1 - a * a))
    cushion('socle', lambda u, v: ((u * 205, 60 + v * 190, 432 + 12 * u * u - 6 * v), (0, 0, 1)), 8, M['coque'], nu=21, nv=21, p=16, q=16, corner=5, parent=A)
    # Dossier : panneau tendu, cadre au dos, appui lombaire
    D = group('dossier', H, (0, -120, 400)); dec = lambda o: place(o, (0, 120, -400))
    prof = {444: -172, 484: -139, 537: -108, 583: -94, 629: -95, 722: -116, 801: -139, 881: -159, 973: -186, 1052: -222}
    larg = lambda z: float(keyed({444: 224, 540: 241, 660: 236, 800: 228, 1052: 216}, z))
    def avant(u, v, k=0):
        z = 446 + (v + 1) / 2 * 606; y = float(keyed(prof, z)); s = (float(keyed(prof, z + 6)) - float(keyed(prof, z - 6))) / 12; c = 30 * (1 - abs(u) ** 2.4)
        return (u * larg(z), y - 8 - c - k, z + 5 * (1 - u * u) * max(0, v) ** 4 - 14 * (1 - u * u) * max(0, -v) ** 4), (-.28 * u, 1, -s)
    dec(cushion('panneau', avant, 8, M['tissu'], nu=33, nv=45, p=30, q=40, corner=7.5, seam=.5, parent=D))
    def tour(t, k=.955, e=18):
        a = 2 * math.pi * t; c, s = math.cos(a), math.sin(a); f = lambda x: math.copysign(abs(x) ** (2 / 7.5), x)
        return np.array(avant(f(c) * k, f(s) * k)[0]) + np.array([0, -e, 0])
    dec(sweep('cadre-dos', tour, (30, 34), tp, steps=110, n=12, k=3, closed=True, frame=lambda t: (0, -1, .15), parent=D))
    L = group('lombaires', D)
    dec(cushion('appui', lambda u, v: ((u * 200, -156 + 26 * u * u, 648 + v * 50), (-.2 * u, -1, 0)), 14, tp, nu=27, nv=15, p=20, q=10, corner=5, parent=L))
    # Armature en V qui devient accoudoir
    B = group('armature', H)
    P = [(0, -250, 396), (46, -246, 436), (120, -230, 512), (205, -198, 606), (254, -168, 672), (274, -128, 706), (281, -40, 717), (283, 60, 718), (283, 128, 712), (283, 158, 688), (282, 140, 640), (278, 84, 556), (272, 18, 474), (262, -40, 424), (232, -72, 408), (150, -84, 406)]
    U = [(0, -1, 0), (0, -1, 0), (0, -1, .1), (0, -1, .25), (0, -.75, .7), (0, -.25, 1), (0, 0, 1), (0, .05, 1), (0, .5, .9), (0, 1, 0), (0, .9, -.4), (0, .85, -.5), (0, .85, -.6), (.3, .5, -.8), (.2, .1, -1), (0, 0, -1)]
    o = sweep('armature', P, lambda t: (keyed({0: 50, .2: 46, .36: 46, .55: 48, .8: 42, 1: 50}, t), keyed({0: 26, .3: 20, .6: 17, .85: 18, 1: 14}, t), 3.4), M['coque'], n=16, steps=130, frame=lambda t: interp(U, t), parent=B)
    mirror(o, parent=B)
    sweep('talon', [(0, -262, 398), (0, -190, 398), (0, -90, 404), (0, -30, 406)], lambda t: (64 - 10 * t, 22, 3), M['coque'], steps=16, parent=B, round_ends=.12)
    return R

def coque_dress(parent, M, dz=0):
    G = group('coque', parent, (0, 0, dz))
    Cy = {0: -225, .16: -193, .32: -172, .44: -173, .53: -190, .60: -188, .68: -120, .78: 0, .9: 150, 1: 262}
    Cz = {0: 800, .16: 711, .32: 615, .44: 551, .53: 484, .60: 440, .68: 424, .78: 420, .9: 424, 1: 408}
    Ey = {0: -172, .16: -129, .32: -101, .44: -80, .53: -58, .60: -20, .68: 40, .78: 118, .9: 196, 1: 250}
    Ez = {0: 786, .16: 711, .32: 626, .44: 553, .53: 506, .60: 496, .68: 491, .78: 486, .9: 468, 1: 434}
    Wx = {0: 150, .035: 172, .09: 184, .32: 204, .5: 218, .6: 230, .75: 236, .9: 226, .97: 196, 1: 160}
    def pt(u, v):
        k = abs(u) ** 2.6; c = lambda T: float(keyed(T, v))
        return np.array([u * c(Wx), c(Cy) * (1 - k) + c(Ey) * k, c(Cz) * (1 - k) + c(Ez) * k])
    vm, uh = .575, .60; g = lambda u: .05 * math.sqrt(max(0, 1 - (abs(u) / uh) ** 2.4))
    U = np.linspace(-1, 1, 41); V, F = [], []
    for part in (0, 1):
        o = len(V); nv = 25
        for j in range(nv):
            for u in U:
                a, b = (0, vm - g(u) * 1.0) if part == 0 else (vm + g(u) * .7, 1)
                V.append(pt(u, a + (b - a) * j / (nv - 1)))
        F += [[o + j * 41 + i, o + j * 41 + i + 1, o + (j + 1) * 41 + i + 1, o + (j + 1) * 41 + i] for j in range(nv - 1) for i in range(40)]
    s = mesh('coque', V, F, M['coque'], parent=G); m = s.modifiers.new('e', 'SOLIDIFY'); m.thickness = 7 * MM; m.offset = 0; m.use_even_offset = True
    w = s.modifiers.new('s', 'SUBSURF'); w.levels = w.render_levels = 1
    def galette(u, v):
        y = 82 + v * 142; vv = .66 + (v + 1) / 2 * .285; p = pt(u * .84, vv); return (p[0] * (1 - .10 * max(0, v) ** 3 - .06 * max(0, -v) ** 3), p[1], p[2] + 9), (0, 0, 1)
    cushion('galette', galette, 8, M['tissu'], nu=29, nv=25, p=16, q=14, corner=4.4, seam=.5, parent=G)
    return G

def dress(pied='luge'):
    reset(); M = matieres(coque='#66869a', tissu='#4c535c'); R = group('Dress'); M['coque'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .46
    if pied == 'luge':
        coque_dress(R, M)
        pts = [(214, -60, 428), (228, -90, 424), (236, -118, 366), (254, -222, 70), (259, -246, 22), (261, -222, 7), (262, -100, 7), (262, 80, 7), (262, 214, 7), (260, 243, 26), (257, 238, 84), (238, 214, 392), (232, 206, 424), (214, 186, 430)]
        for i in range(len(pts)): pts[i] = tuple(np.array(pts[i], float))
        o = sweep('luge', pts, (13.5, 13.5), M['coque'], n=12, k=2, steps=150, frame=lambda t: (1, 0, .01), parent=R, round_ends=.0); mirror(o, parent=R)
        for y in (-62, 186): sweep('barre', [(-216, y, 428), (-140, y, 408), (0, y, 399), (140, y, 408), (216, y, 428)], (13, 13), M['coque'], n=10, k=2, steps=26, parent=R)
    elif pied == 'pivotante':
        coque_dress(R, M, 20); H = R
        sweep('colonne', [(0, 0, 236), (0, 0, 300), (0, 0, 338), (0, 0, 400)], lambda t: (42 - 4 * t, 42 - 4 * t, 5), M['coque'], steps=14, up=(1, 0, 0), parent=R)
        box('joint', (-17, -17, 345), (17, 17, 349), M['noir'], r=0, parent=R)
        for y in (-1, 1):
            for x in (-1, 1): sweep('support', [(0, 0, 392), (x * 60, y * 50, 408), (x * 110, y * 92, 424)], (34, 14), M['coque'], steps=8, k=4, parent=R)
        for a in (45, 135, 225, 315):
            q = math.radians(a); c, s = math.cos(q), math.sin(q)
            sweep('pied', [(c * 12, s * 12, 266), (c * 90, s * 90, 204), (c * 190, s * 190, 122), (c * 276, s * 276, 58), (c * 304, s * 304, 34), (c * 312, s * 312, 2)], lambda t: (22 - 3 * t, 44 - 20 * t, 3.2), M['coque'], n=14, steps=50, parent=R)
    else:
        for n, h in (('coque-pied', '#e7e9e8'),): cp = mat(n, h, .42)
        gris = mat('gris', '#66696c', .5)
        etoile(R, M, cp, r=290, top=205, bout=132, dessous=84, larg=(56, 34), haut=(60, 40)); lathe('manchon', [(21, 200), (20, 206), (19.5, 238), (13, 238)], M['noir'], parent=R); lathe('tige', [(13, 220), (13, 320)], M['chrome'], n=28, parent=R)
        H = group('hauteur', R); coque_dress(H, M, -20)
        lathe('support', [(0, 294), (27, 294), (30, 300), (36, 330), (60, 352), (112, 366), (150, 384), (150, 388), (0, 392)], gris, parent=H, n=44)
        for s in (1,):
            o = sweep('bras', [(120, -40, 384), (196, -44, 392), (236, -48, 420), (252, -46, 480), (262, -26, 570), (264, -8, 606), (264, 30, 622), (264, 80, 625)], lambda t: (24, 14, 2.6), gris, n=12, steps=60, frame=lambda t: interp([(0, 0, -1), (0, 0, -1), (1, 0, -.5), (1, 0, 0), (.6, -.6, .3), (0, -.7, .7), (0, 0, 1), (0, 0, 1)], t), parent=H); mirror(o, parent=H)
            p = sweep('manchette', [(264, 10, 626), (264, 90, 629), (264, 196, 629)], lambda t: (40, 15, 3), gris, n=14, steps=20, parent=H, round_ends=.08); mirror(p, parent=H)
    return R
