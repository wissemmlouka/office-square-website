"""Bureaux, tables et rangements : cotes du catalogue, formes relevées sur les photos du fournisseur (sans les objets de décor)."""
from lib import *

def M():
    return dict(blanc=mat('blanc', '#e9eaea', .48), gris=mat('gris', '#6c6f71', .52), fonce=mat('fonce', '#4a4d4f', .5), alu=mat('alu', '#c3c6c8', .34, .55), noir=mat('noir', '#37393b', .5), chene=mat('bois', '#cfb998', .55), clair=mat('bois-clair', '#cbbda8', .55), noyer=mat('bois-noyer', '#5b4a40', .5),
                feutre=mat('tissu', '#a4a6a7', .95), taupe=mat('tissu-taupe', '#b3a89c', .95), interieur=mat('interieur', '#45484a', .7), chrome=mat('chrome', '#d6d8da', .2, 1.0))

def plateau(n, L, W, m, z=750, ep=25, r=6, bombe=0, chant=None, biseau=0, parent=None):
    """Plateau ; bombe : flèche des grands côtés ; chant : matière du dessous (chant et biseau visibles)."""
    if bombe:
        q = 40; pts = []
        for s in (1, -1):
            for i in range(q + 1):
                x = s * (L / 2 - r - (L - 2 * r) * i / q); pts.append((x, s * (W / 2 - bombe * (2 * x / L) ** 2)))
        base = pts
    else: base = rrect(L, W, r, 10)
    def retrait(k): return [(x * (1 - 2 * k / L), y * (1 - 2 * k / W)) for x, y in base]
    if chant:
        prism(n, base, z - 5, z, m, r=1.2, parent=parent)
        k = len(base); lo = retrait(biseau); V = [(x, y, z - 5) for x, y in retrait(.4)] + [(x, y, z - 9) for x, y in retrait(.4)] + [(x, y, z - ep) for x, y in lo]
        F = [[i + a * k, (i + 1) % k + a * k, (i + 1) % k + (a + 1) * k, i + (a + 1) * k] for a in (0, 1) for i in range(k)] + [[2 * k + i for i in range(k)][::-1]]
        o = mesh(n + '-chant', V, F, chant, parent=parent, angle=30); o['box'] = 1
    else: prism(n, base, z - ep, z, m, r=2.5, parent=parent)

def pied_lame(x0, y0, z0, x1, y1, m, larg=58, ep=28, sens=(0, 1), pied=None, parent=None):
    """Pied plat à trois encoches, avec sabot réglable. (x0, y0, z0) en haut, (x1, y1, 0) au sol ; sens : direction de la largeur."""
    a, b = np.array([x0, y0, z0], float), np.array([x1, y1, 0], float); d = b - a; n = np.linalg.norm(d); d /= n; w = np.array([*sens, 0], float); w /= np.linalg.norm(w); w -= d * w.dot(d); w /= np.linalg.norm(w); e = np.cross(d, w)
    prof = [(0, 0)]
    for k in (.10, .19, .28): prof += [(k * n - 14, 0), (k * n - 8, 6), (k * n + 20, 6), (k * n + 26, 0)]
    prof += [(n - 78, 0), (n - 64, 12), (n, 12), (n, larg - 5), (n - 78, larg - 5), (n - 78, larg), (0, larg)]
    V = [a + d * p + w * (q - larg / 2) + e * s * ep / 2 for s in (-1, 1) for p, q in prof]; k = len(prof)
    F = [list(range(k))[::-1], [k + i for i in range(k)]] + [[i, (i + 1) % k, k + (i + 1) % k, k + i] for i in range(k)]
    o = mesh('pied', V, F, m, parent=parent, angle=30); b = o.modifiers.new('b', 'BEVEL'); b.width = 1.5 * MM; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = .7

def pied_bois(x0, y0, z0, x1, y1, m, larg=74, bas=40, ep=36):
    c = np.array([x1 - x0, y1 - y0], float); c /= np.linalg.norm(c)
    sweep('pied', [(x0, y0, z0), (x0 + (x1 - x0) * .5, y0 + (y1 - y0) * .5, z0 / 2), (x1, y1, 0)], lambda t: (larg + (bas - larg) * t, ep - 6 * t), m, n=16, k=5, steps=10, frame=lambda t: (-c[1], c[0], 0.001), uv=True)

def pied_rond(x, y, m, z=735, d=48):
    r = d / 2; arc = [(r * math.sin(a), r - r * math.cos(a)) for a in np.linspace(0, math.pi / 2, 7)]
    lathe('pied', arc + [(rr, z - zz) for rr, zz in arc[::-1]], m, n=28, at=(x, y, 0), angle=60)

def panneau_central(x, W, m, z=725, ajoure=True, sens='x', ep=58, noir=None):
    l = W
    o = box('caisson-cables', (x - ep / 2, -l / 2, 28), (x + ep / 2, l / 2, z), m, r=8)
    for s in (-1, 1): box('sabot', (x - ep / 2 - 2, s * l / 2 - 26, 0), (x + ep / 2 + 2, s * l / 2 + 26, 40), m, r=5)
    if ajoure and noir:
        for f in (-1, 1):
            for i in range(9):
                for j in range(11): lathe('trou', [(0, 0), (4.6, 0), (4.6, .6), (0, .6)][::1], noir, n=8, at=(x + f * (ep / 2 + .1) - (.6 if f < 0 else 0), (i - 4) * 26, 120 + j * 26), axis='x', angle=None)
            for i in (-1, 1):
                for j in (0, 1): box('trappe', (x + f * (ep / 2) - .8, i * 62 - 30, 480 + j * 110), (x + f * (ep / 2) + .8, i * 62 + 30, 560 + j * 110), noir, r=0); box('trappe-porte', (x + f * (ep / 2) - 1.4, i * 62 - 28, 482 + j * 110), (x + f * (ep / 2) + 1.4, i * 62 + 28, 558 + j * 110), m, r=1)

def poste_h0(places):
    reset(); m = M(); n = places // 2; L = 1400 * n; W = 1200
    plateau('plateau', L - 30, W - 30, m['blanc'], r=22, bombe=0)
    for s in (-1, 1): box('longeron', (-L / 2 + 55, s * 545 - 14, 690), (L / 2 - 55, s * 545 + 14, 726), m['blanc'], r=3)
    for i in range(n + 1): box('traverse', (-L / 2 + 55 + i * (L - 110) / n - 14, -545, 690), (-L / 2 + 55 + i * (L - 110) / n + 14, 545, 726), m['blanc'], r=3)
    for i in range(1, n): box('joint', (-L / 2 + i * 1400 - 1, -W / 2 + 15, 749.4), (-L / 2 + i * 1400 + 1, W / 2 - 15, 750.3), m['alu'], r=0)
    for x in (-1, 1):
        for y in (-1, 1):
            pied_rond(x * (L / 2 - 24), y * (W / 2 - 40), m['blanc'], 730)
            sweep('patte', [(x * (L / 2 - 62), y * (W / 2 - 40), 640), (x * (L / 2 - 62), y * (W / 2 - 40), 722)], (44, 30), m['blanc'], steps=12, up=(1, 0, 0), round_ends=.25); box('liaison', (min(x * (L / 2 - 62), x * (L / 2 - 24)), y * (W / 2 - 40) - 10, 668), (max(x * (L / 2 - 62), x * (L / 2 - 24)), y * (W / 2 - 40) + 10, 700), m['blanc'], r=2)
    for i in range(1, n): panneau_central(-L / 2 + i * 1400, 420, m['blanc'], 690, True, noir=m['gris'])
    for i in range(n):
        c = -L / 2 + 700 + i * 1400
        for s in (-1, 1): box('patin', (c + s * 520 - 9, -12, 750), (c + s * 520 + 9, 12, 830), m['blanc'], r=3)
        box('bandeau', (c - 560, -16, 822), (c + 560, 16, 950), m['blanc'], r=5)
        for x0, x1, t, a, b in ((-500, -8, m['taupe'], 0, 60), (-6, 500, m['feutre'], 60, 0)):
            z0, z1 = 940, 1060; V = [(c + x0, z0), (c + x1 - (60 if a == 0 else 60), z0), (c + x1, z1 - (0 if a == 0 else 14)), (c + x1 - (0 if a == 0 else 14), z1), (c + x0 + (14 if a == 0 else 0), z1), (c + x0, z1 - (14 if a == 0 else 0))]
            if a: V = [(c + x0 - 60, z0), (c + x1, z0), (c + x1, z1 - 14), (c + x1 - 14, z1), (c + x0, z1)]
            prism('ecran', V, -11, 11, t, r=4, plane='xz')

def longerons_lz(L, W, m, n=1):
    for s in (-1, 1): prism('longeron', [(s * (W / 2 - 4), 721), (s * (W / 2 - 4), 706), (s * (W / 2 - 30), 676), (s * (W / 2 - 52), 676), (s * (W / 2 - 52), 721)][::s], -L / 2 + 4, L / 2 - 4, m['alu'], r=1, plane='yz')
    for s in (-1, 1): prism('traverse', [(s * (L / 2 - 4), 721), (s * (L / 2 - 4), 706), (s * (L / 2 - 30), 676), (s * (L / 2 - 52), 676), (s * (L / 2 - 52), 721)][::-s], -W / 2 + 5, W / 2 - 5, m['alu'], r=1, plane='xz')

def pieds_lz(L, W, m, xs=None):
    for x in xs or (-1, 1):
        for y in (-1, 1): pied_lame(x * (L / 2 - 26), y * (W / 2 - 40), 684, x * (L / 2 - 26), y * (W / 2 - 40), m['fonce'], larg=64, ep=30, sens=(0, -y))

def plateau_lz(L, W, m, z=750):
    box('plateau', (-L / 2, -W / 2, z - 6), (L / 2, W / 2, z), m['blanc'], r=1.2); box('chant', (-L / 2, -W / 2, z - 28), (L / 2, W / 2, z - 6), m['gris'], r=1.2)

def poste_lz(places):
    reset(); m = M(); n = places // 2; L, W = 1200 * n, 1200
    plateau_lz(L, W, m); longerons_lz(L, W, m); pieds_lz(L, W, m, [-1 + 2 * i / n if 0 < i < n else (-1 if i == 0 else 1) for i in range(n + 1)])
    for i in range(1, n): box('joint', (-L / 2 + i * 1200 - 1, -W / 2, 749.5), (-L / 2 + i * 1200 + 1, W / 2, 750.4), m['alu'], r=0)
    for i in range(n):
        c = -L / 2 + 600 + i * 1200
        for s in (-1, 1): box('patin', (c + s * 350 - 22, -9, 750), (c + s * 350 + 22, 9, 806), m['alu'], r=2)
        prism('rail', [(c - 455, 800), (c + 455, 800), (c + 420, 842), (c - 420, 842)], -13, 13, m['alu'], r=2, plane='xz')
        prism('ecran', rrect(960, 255, 22, 6, c, 922), -10, 10, m['feutre'], r=5, plane='xz')

def table_h0(L, W):
    reset(); m = M(); plateau('plateau', L - 20, W - 20, m['clair'], r=60)
    for s in (-1, 1): box('longeron', (-L / 2 + 55, s * (W / 2 - 70) - 13, 676), (L / 2 - 55, s * (W / 2 - 70) + 13, 725), m['fonce'], r=3); box('traverse', (s * (L / 2 - 62) - 13, -W / 2 + 70, 676), (s * (L / 2 - 62) + 13, W / 2 - 70, 725), m['fonce'], r=3)
    for x in (-1, 1):
        for y in (-1, 1): pied_rond(x * (L / 2 - 24), y * (W / 2 - 60), m['fonce'], 728); sweep('patte', [(x * (L / 2 - 60), y * (W / 2 - 60), 632), (x * (L / 2 - 60), y * (W / 2 - 60), 720)], (44, 28), m['fonce'], steps=12, up=(1, 0, 0), round_ends=.25); box('liaison', (min(x * (L / 2 - 60), x * (L / 2 - 24)), y * (W / 2 - 60) - 10, 668), (max(x * (L / 2 - 60), x * (L / 2 - 24)), y * (W / 2 - 60) + 10, 700), m['fonce'], r=2)
    r = L * .22; prism('rail', rrect(2 * r, 34, 16.9, 8), 749.6, 751, m['gris'], r=0)
    for i in ((-.5, .3) if L < 2000 else (-.8, 0, .72)): lathe('prise', [(0, 751), (26, 751), (27, 753), (27, 772), (25, 775), (0, 775)], m['gris'], n=30, at=(i * r, 0, 0))
    if L > 2000: panneau_central(0, W * .36, m['fonce'], 690, True, noir=m['noir'])

def table_lz(L, W, bande=True):
    reset(); m = M(); plateau_lz(L, W, m); longerons_lz(L, W, m); pieds_lz(L, W, m, (-1, 0, 1) if L > 2000 else (-1, 1))
    if bande: box('bande', (-L * .17, -W / 2 + .5, 749.4), (L * .17, W / 2 - .5, 750.5), m['gris'], r=0)
    if bande:
        for s in (-1, 1): prism('trappe', rrect(150, 62, 24, 6, s * L * .36, 0), 749.6, 752.4, m['noir'], r=1)

def table_biais(L, W, centre=True):
    reset(); m = M(); plateau('plateau', L, W, m['blanc'], r=46, bombe=38, ep=26, chant=m['fonce'], biseau=26)
    for x in (-1, 1):
        for y in (-1, 1): pied_lame(x * (L / 2 - 300), y * (W / 2 - 200), 724, x * (L / 2 - 170), y * (W / 2 - 110), m['fonce'], larg=62, ep=30, sens=(-x, -y * .6))
    for s in (-1, 1): box('longeron', (-L / 2 + 300, s * (W / 2 - 200) - 20, 684), (L / 2 - 300, s * (W / 2 - 200) + 20, 724), m['fonce'], r=2)
    if centre:
        panneau_central(0, W * .5, m['fonce'], 700, False, ep=64); prism('bande', rrect(L * .5, 110, 4, 2), 749.5, 750.6, m['gris'], r=0)
        for s in (-1, 1): prism('trappe', rrect(150, 62, 24, 6, s * L * .345, 0), 749.6, 752.6, m['noir'], r=1)
    else: prism('trappe', rrect(230, 62, 24, 6), 749.6, 752.6, m['noir'], r=1)

def table_bois(L, W, dessus='bois'):
    reset(); m = M(); top = m['chene'] if dessus == 'bois' else m['blanc']
    plateau('plateau', L, W, top, r=30 if dessus == 'bois' else 70, bombe=26 if dessus == 'bois' else 0, ep=25)
    for x in (-1, 1):
        for y in (-1, 1): pied_bois(x * (L / 2 - 270), y * (W / 2 - 190), 726, x * (L / 2 - 130), y * (W / 2 - 90), m['chene'])
    for s in (-1, 1): box('longeron', (-L / 2 + 280, s * (W / 2 - 200) - 16, 684), (L / 2 - 280, s * (W / 2 - 200) + 16, 725), m['blanc'], r=2)
    panneau_central(0, W * .42, m['blanc'], 700, False, ep=60)
    if dessus == 'bois': prism('bande', rrect(L * .5, 100, 4, 2), 749.5, 750.6, m['blanc'], r=0)
    for s in (-1, 1): prism('trappe', rrect(150 if dessus == 'bois' else 210, 58, 24, 6, s * L * (.345 if dessus == 'bois' else .27), 0), 749.6, 752.6, m['noir'], r=1)

def table_trois_pieds(forme='ronde'):
    reset(); m = M(); R = 450
    if forme == 'ronde': base = [(R * math.cos(a), R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 97)[:-1]]
    else:
        base = []
        for i in range(120):
            a = 2 * math.pi * i / 120; base.append((430 * math.cos(a) * (1 - .0) + 52 * math.cos(2 * a) * 1.0, 430 * math.sin(a) - 52 * math.sin(2 * a)))
        q = max(max(abs(x), abs(y)) for x, y in base); xs = [p[0] for p in base]; w = max(xs) - min(xs); ys = [p[1] for p in base]; h = max(ys) - min(ys); base = [((x - (max(xs) + min(xs)) / 2) * 900 / w, y * 900 / h) for x, y in base]; base = [(-y, x) for x, y in base]
    k = len(base); prism('plateau', base, 744, 750, m['blanc'], r=1.2)
    V = [(x * s, y * s, z) for s, z in ((.999, 744), (.999, 738), (.93, 722)) for x, y in base]; F = [[i + a * k, (i + 1) % k + a * k, (i + 1) % k + (a + 1) * k, i + (a + 1) * k] for a in (0, 1) for i in range(k)] + [[2 * k + i for i in range(k)][::-1]]; mesh('chant', V, F, m['fonce'], angle=30)
    for a in (90, 210, 330):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); pied_lame(c * 215, s * 215, 726, c * 345, s * 345, m['fonce'], larg=78, ep=32, sens=(-c, -s)); sweep('bras', [(0, 0, 712), (c * 240, s * 240, 712)], (44, 22), m['fonce'], k=5, steps=2)

def table_carree_lz():
    reset(); m = M(); plateau_lz(1000, 1000, m); longerons_lz(1000, 1000, m); pieds_lz(1000, 1000, m)

def gueridon():
    reset(); m = M(); R = 400
    lathe('plateau', [(0, 722), (R - 2, 722), (R, 724), (R, 748), (R - 2, 750), (0, 750)], m['blanc'], n=96)
    lathe('colonne', [(24, 8), (24, 724)], m['blanc'], n=36); lathe('platine', [(0, 716), (110, 716), (110, 722)], m['blanc'], n=36); lathe('socle', [(0, 0), (238, 0), (240, 2), (240, 8), (237, 11), (30, 13), (24, 18)], m['blanc'], n=80)

def tulipe():
    reset(); m = M(); R = 450
    lathe('plateau', [(0, 722), (R - 40, 722), (R - 8, 736), (R, 744), (R - 1, 749), (R - 4, 750), (0, 750)], m['chene'], n=96)
    P = [(280, 0), (282, 4), (279, 10), (240, 16), (160, 24), (100, 40), (62, 74), (42, 130), (31, 210), (26, 300), (27, 380), (34, 460), (50, 550), (68, 640), (84, 722)]
    pr = [(float(interp([p[0] for p in P], t)), float(interp([p[1] for p in P], t))) for t in np.linspace(0, 1, 60)]; lathe('pied', pr, m['blanc'], n=72, angle=None)

def serrure(x, y, z, m, L=78):
    box('serrure', (x, y - 6, z - 13), (x + L, y + 7, z + 13), m['noir'], r=6); lathe('bouton', [(0, 7), (9, 7), (9, 12), (7, 13), (0, 13)], m['chrome'], n=24, at=(x + 15, y, z), axis='y')
    for i in range(4): box('chiffre', (x + 32 + i * 9.5, y + 6.5, z - 6), (x + 39 + i * 9.5, y + 8, z + 6), m['alu'], r=0)

def roulette_meuble(x, y, m, r=20):
    for s in (-1, 1): lathe('roue', [(0, s * 2), (r, s * 2), (r, s * 13), (r - 3, s * 15), (0, s * 15)][::s], m['noir'], n=24, at=(x, y, r), axis='x')
    box('chape', (x - 15, y - r - 1, r + 2), (x + 15, y + r - 2, 2 * r + 5), m['noir'], r=7)

def caisson(kind):
    reset(); m = M()
    W, D, H = (400, 450, 450) if kind == 'h0' else (400, 440, 620); corps = m['blanc'] if kind == 'h0' else m['gris']; haut = 415 if kind == 'h0' else H
    for x in (-1, 1):
        for y in (-1, 1): roulette_meuble(x * (W / 2 - 42), y * (D / 2 - 48), m)
    box('corps', (-W / 2, -D / 2, 45), (W / 2, D / 2 - 20, haut), corps, r=2)
    if kind == 'h0':
        box('bas', (-W / 2, D / 2 - 20, 45), (W / 2, D / 2, 60), corps, r=1.5); box('haut', (-W / 2, D / 2 - 20, 398), (W / 2, D / 2, 415), corps, r=1.5); parts = [(62, 295), (298, 396)]
        cushion('assise', lambda u, v: ((u * W / 2, v * D / 2, 431), (0, 0, 1)), 19, mat('tissu-olive', '#979b72', .95), nu=31, nv=31, p=26, q=26, corner=22, seam=.42, back=.85)
    else:
        box('dessus', (-W / 2, -D / 2, H - 28), (W / 2, D / 2, H), corps, r=2); parts = [(52, 452), (455, 588)] if kind == 'lz-c1' else [(52, 330), (333, 458), (461, 588)]
    for a, b in parts: box('tiroir', (-W / 2 + 2, D / 2 - 19, a), (W / 2 - 2, D / 2 - 1, b), m['blanc'], r=1.5)
    serrure(-W / 2 + 34, D / 2 - 1, parts[-1][1] - 32, m)

def porte(x0, x1, z0, z1, y, m, sens=1, prise=.24):
    """Porte blanche à prise de main verticale creusée, comme sur les meubles LZ."""
    w = x1 - x0; g = x0 + w * prise if sens > 0 else x1 - w * prise; b = 46
    a, c = (x0, g) if sens > 0 else (g, x1); box('porte', (a + 1.5, y - 18, z0), (c, y - 6, z1), m['blanc'], r=1)
    e, f = (g + b, x1) if sens > 0 else (x0, g - b); box('porte', (e, y - 18, z0), (f - 1.5 if sens > 0 else f, y, z1), m['blanc'], r=1)
    prism('prise', [(g, y - 6), (g + sens * b, y), (g + sens * b, y - 18), (g, y - 18)][::sens], z0, z1, m['alu'], r=0)

def meuble_lz(kind):
    reset(); m = M(); g = m['gris']; Y = 200
    W, H = {'g01': (2400, 1720), 'g02': (2200, 1720), 'g03': (1200, 1150), 'g04': (1200, 1150), 'g05': (1200, 750)}[kind]; e = 25; z0 = 30; X = W / 2
    box('dessus', (-X, -Y, H - 30), (X, Y, H), g, r=2); box('fond-bas', (-X, -Y, z0), (X, Y, z0 + e), g, r=2); box('dos', (-X + 4, -Y, z0), (X - 4, -Y + 12, H - 10), m['interieur'], r=0)
    for s in (-1, 1): box('cote', (min(s * X, s * (X - e)), -Y, z0), (max(s * X, s * (X - e)), Y - 1, H - 30), g, r=2)
    for x in ([-X + 60, X - 60] + ([0] if W > 1300 else [])):
        for y in (-1, 1): lathe('pied', [(0, 0), (22, 0), (24, 3), (24, 32)], g, n=24, at=(x, y * (Y - 50), 0))
    t, b = H - 30, z0 + e; tab = lambda x0, x1, z: box('tablette', (x0, -Y + 12, z - 11), (x1, Y - 14, z + 11), g, r=1); mont = lambda x, a, c, ma=None, ep=20, d=14: box('montant', (x - ep / 2, -Y + 12, a), (x + ep / 2, Y - d, c), ma or g, r=1)
    y = Y - 2
    if kind in ('g04', 'g05'):
        for s in (-1, 0): porte(-X + e if s else 0, 0 if s else X - e, b, t, y, m)
    elif kind == 'g03':
        zt = 745; tab(-X + e, X - e, zt); mont(0, zt, t)
        for s in (-1, 0): porte(-X + e if s else 0, 0 if s else X - e, b, zt - 11, y, m)
    elif kind == 'g01':
        x1, x2 = -X + 1210, X - 690; zs = [t - (t - b) * k / 4 for k in (1, 2, 3)]; mont(x1, b, t); mont(x2, b, t)
        tab(-X + e, x1, zs[0]); tab(-X + e, x1, zs[1]); [tab(x1, x2, z) for z in zs]; h = (-X + e + x1) / 2
        porte(-X + e, h, b, zs[1] - 11, y, m, -1); porte(h, x1 - 10, b, zs[1] - 11, y, m, -1); porte(x2 + 10, X - e, b, t, y, m)
        for x in (-X + 350, -X + 585): mont(x, zs[0] + 11, t, m['chene'], 18, 40)
    else:
        a, c, d = -X + 200, 0 - 105, X - 590; zs = [t - (t - b) * k / 4 for k in (1, 2, 3)]; mont(c, b, t); mont(d, b, t)
        for z in zs: tab(-X + e, c, z); tab(d, X - e, z)
        box('porte', (-X + e, y - 18, b), (a - 40, y, t), m['blanc'], r=1); prism('prise', [(a - 40, y), (a, y - 6), (a, y - 18), (a - 40, y - 18)], b, t, m['alu'], r=0); porte(c + 10, d - 4, b, t, y, m)
        mont(-X + 520, zs[0] + 11, t); mont(-X + 670, b, zs[2] - 11)
        for x in (-X + 660, -X + 820): mont(x, zs[1] + 11, zs[0] - 11, m['chene'], 18, 40)
        for x in (-X + 350, -X + 510): mont(x, zs[2] + 11, zs[1] - 11, m['chene'], 18, 40)

def armoire_ms():
    reset(); m = M(); X, Y = 400, 200
    box('dessus', (-X, -Y, 750), (X, Y, 800), m['chene'], r=2); box('bas', (-X, -Y, 80), (X, Y, 98), m['chene'], r=2); box('corps', (-X, -Y, 98), (X, Y - 20, 750), m['blanc'], r=1)
    for s in (-1, 1): box('porte', (min(s * 1.5, s * X), Y - 19, 101), (max(s * 1.5, s * X), Y - 1, 747), m['blanc'], r=1.5)
    for x in (-1, 1):
        for y in (-1, 1): lathe('pied', [(0, 0), (17, 0), (19, 3), (19, 80)], m['blanc'], n=24, at=(x * (X - 32), y * (Y - 32), 0))
        box('traverse', (x * (X - 32) - 8, -Y + 32, 58), (x * (X - 32) + 8, Y - 32, 76), m['blanc'], r=1)
    for y in (-1, 1): box('traverse', (-X + 32, y * (Y - 32) - 8, 58), (X - 32, y * (Y - 32) + 8, 76), m['blanc'], r=1)
    serrure(22, Y - 1, 712, m, 70)

def grille(x, z, m, y=None, n=6, face='x', w=16, h=130, pas=26, prof=0):
    for i in range(n):
        c = (i - (n - 1) / 2) * pas
        if face == 'x': box('aeration', (x - .8, prof + c - w / 4, z - h / 2), (x + .8, prof + c + w / 4, z + h / 2), m['noir'], r=0)
        else: box('aeration', (x + c - w / 4, prof - .8, z - h / 2), (x + c + w / 4, prof + .8, z + h / 2), m['noir'], r=0)

def bureau_retour(kind):
    """Bureau avec meuble de retour. Vu côté visiteur (+y) ; le meuble est à gauche de l'image. Encombrement = longueur × retour."""
    reset(); m = M()
    L, D, ty = {'t01-18': (1800, 1600, 'droit'), 't01-20': (2000, 1600, 'droit'), 't04': (2000, 1600, 'biais'), 't05': (1600, 1600, 'biais'), 'ms': (2000, 1800, 'bois')}[kind]
    W = 800 if L > 1700 else 700; ret = 450 if kind != 't05' else 400; X = L / 2; Y = D / 2; bois = ty == 'bois'
    # Meuble de retour, du côté x > 0 (à gauche quand on regarde depuis +y)
    x0, x1 = X - ret, X; H = 610 if kind != 't05' else 640; c = m['blanc'] if bois else m['gris']; base = 70
    e = 22; bas = 40 if kind == 't05' else base; dess = m['chene'] if bois else c
    if kind == 't05':
        for px in (x0 + 40, x1 - 40):
            for py in (-Y + 50, Y - 50): lathe('pied', [(0, 0), (20, 0), (22, 3), (22, 42)], m['gris'], n=20, at=(px, py, 0))
    else: box('socle', (x0 + 50, -Y + 60, 0), (x1 - 50, Y - 60, base), m['alu'] if bois else m['gris'], r=2)
    box('dessus', (x0, -Y, H - e), (x1, Y, H), dess, r=2); box('bas', (x0, -Y, bas), (x1, Y, bas + e), dess, r=2)
    n0, n1 = (x0 + e, x1 - e) if bois else (x0 + e, x0 + 200)
    if kind in ('ms', 't05'):   # niche ouverte côté visiteur
        box('corps', (x0 + 2, -Y + 2, bas + e), (x1 - 2, Y - 380, H - e), c, r=1); box('fond', (x0 + e, Y - 384, bas + e), (x1 - e, Y - 378, H - e), m['interieur'], r=0)
        for u, w in ((x0 + 2, x0 + e), (x1 - e, x1 - 2)): box('joue', (u, Y - 380, bas + e), (w, Y - 2, H - e), c, r=1)
        if bois: box('tablette', (x0 + e, Y - 378, (H + bas) / 2 - 9), (x1 - e, Y - 12, (H + bas) / 2 + 9), m['gris'], r=1)
        else: box('face', (n1, Y - 24, bas + e), (x1 - e, Y - 2, H - e), c, r=1); box('cloison', (n1, Y - 380, bas + e), (n1 + 18, Y - 24, H - e), c, r=1)
    else: box('corps', (x0 + 1, -Y + 1, bas + e), (x1 - 1, Y - 1, H - e), c, r=2)
    if kind != 't05':
        for i in range(6): box('aeration', (x1 - 2.5, Y - 330 - i * 26 - 4, H - 260), (x1 + .6, Y - 330 - i * 26 + 4, H - 120), m['noir'], r=0)
    # Plateau, posé sur le meuble de retour côté droit
    yb = Y - W - (380 if kind != 't05' else 20); yc = yb + W / 2; tx0, tx1 = -X, X - ret * .45 if kind != 't05' else x0 + 70; T = group('plateau-g', None, ((tx0 + tx1) / 2, yc, 0)); TL = tx1 - tx0
    if ty == 'droit':
        box('plateau', (tx0, yb, 744), (tx1, yb + W, 750), m['blanc'], r=1.2); box('chant', (tx0, yb, 722), (tx1, yb + W, 744), m['gris'], r=1.2)
        for s in (-1, 1): prism('longeron', [(yc + s * (W / 2 - 4), 721), (yc + s * (W / 2 - 4), 706), (yc + s * (W / 2 - 30), 676), (yc + s * (W / 2 - 52), 676), (yc + s * (W / 2 - 52), 721)][::s], tx0 + 4, tx1 - 4, m['alu'], r=1, plane='yz')
        for px in (tx0 + 4, tx1 - 52): box('traverse', (px, yb + 6, 676), (px + 48, yb + W - 6, 721), m['alu'], r=2)
        for s in (-1, 1): pied_lame(tx0 + 28, yc + s * (W / 2 - 40), 684, tx0 + 28, yc + s * (W / 2 - 40), m['fonce'], larg=64, ep=30, sens=(0, -s))
    else:
        plateau('plateau', TL, W, m['chene'] if bois else m['blanc'], r=40, bombe=24, ep=25, chant=None if bois else m['fonce'], biseau=22, parent=T)
        for s in (-1, 1):
            if bois: pied_bois(tx0 + 250, yc + s * (W / 2 - 150), 726, tx0 + 110, yc + s * (W / 2 - 70), m['chene'])
            else: pied_lame(tx0 + 240, yc + s * (W / 2 - 150), 724, tx0 + 120, yc + s * (W / 2 - 80), m['fonce'], larg=62, ep=30, sens=(1, -s * .5))
            box('longeron', (tx0 + 240, yc + s * (W / 2 - 150) - 16, 686), (tx1 - 120, yc + s * (W / 2 - 150) + 16, 725), m['alu'] if bois else m['fonce'], r=2)
        if kind == 't05':
            for s in (-1, 1): pied_lame(tx1 - 240 - 0, yc + s * (W / 2 - 150), 724, tx1 - 120, yc + s * (W / 2 - 80), m['fonce'], larg=62, ep=30, sens=(-1, -s * .5))
    if kind != 't05': box('appui', (X - ret + 40, yc - W * .28, H), (tx1 - 30, yc + W * .28, 722 if ty != 'droit' else 690), m['alu'] if ty != 'biais' else m['fonce'], r=3)
    prism('trappe', rrect(150, 62, 24, 6, tx1 - 260, yc), 749.6, 752.6, m['noir'], r=1)
    # Voile de fond, côté visiteur
    vx0, vx1 = tx0 + 330, X - ret - 60; vz0, vz1 = 345, 650; vy = yc + W / 2 - 190; mv = m['feutre'] if bois else m['blanc']
    q = 60 if kind == 't05' else 34
    pan = [(vx0 + 70, vz0), (vx1 - 70, vz0), (vx1, vz0 + 90), (vx1, vz1), (vx0, vz1), (vx0, vz0 + 90)] if ty == 'biais' else rrect(vx1 - vx0, vz1 - vz0, 6 if ty == 'droit' else q, 8, (vx0 + vx1) / 2, (vz0 + vz1) / 2)
    prism('voile', pan, vy - 9, vy + 9, mv, r=3, plane='xz')
    for f in (.2, .8): box('fixation', (vx0 + (vx1 - vx0) * f - 14, vy + 9, 640), (vx0 + (vx1 - vx0) * f + 14, vy + 13, 726), m['alu'], r=2); box('fixation-2', (vx0 + (vx1 - vx0) * f - 14, vy - 3, 646), (vx0 + (vx1 - vx0) * f + 14, vy + 13, 726), m['alu'], r=2)

def bureau_t03():
    reset(); m = M(); L, W = 1400, 600
    box('plateau', (-700, -300, 744), (700, 300, 750), m['blanc'], r=1.2); box('chant', (-700, -300, 722), (700, 300, 744), m['gris'], r=1.2); longerons_lz(L, W, m)
    for y in (-1, 1): pied_lame(674, y * 260, 684, 674, y * 260, m['fonce'], larg=64, ep=30, sens=(0, -y))
    x0, x1 = -690, -300; box('caisson', (x0, -285, 30), (x1, 265, 660), m['gris'], r=2); box('caisson-haut', (x0, -285, 642), (x1, 286, 676), m['gris'], r=2)
    box('tiroir', (x0 + 2, 266, 32), (x1 - 2, 284, 515), m['blanc'], r=1.5); box('tiroir', (x0 + 2, 266, 518), (x1 - 2, 284, 640), m['blanc'], r=1.5); serrure(x0 + 40, 284, 600, m, 74)
    for px in (x0 + 40, x1 - 40):
        for py in (-240, 230): lathe('pied', [(0, 0), (20, 0), (22, 3), (22, 32)], m['noir'], n=20, at=(px, py, 0))
    box('voile', (x1 + 40, -215, 330), (600, -199, 660), m['gris'], r=2)
    for x in (x1 + 160, 480): box('fixation', (x - 13, -200, 620), (x + 13, -194, 700), m['alu'], r=2)

def bureau_bridge():
    reset(); m = M(); n = m['noyer']; box('plateau', (-1100, -450, 738), (1100, 450, 780), n, r=2)
    for s in (-1, 1): box('flanc', (min(s * 1100, s * 1058), -450, 0), (max(s * 1100, s * 1058), 450, 738), n, r=2)
    box('voile', (-1057, 235, 420), (1057, 255, 737), m['noir'], r=1)

def coral():
    reset(); t = mat('tissu', '#b3afa6', .95)
    mb = bpy.data.metaballs.new('coral'); mb.resolution = .03; mb.render_resolution = .03; mb.threshold = .32; o = bpy.data.objects.new('coral', mb); bpy.context.scene.collection.objects.link(o)
    for x, y, z, r in ((-.62, .06, .27, .52), (.62, .10, .27, .52), (0, -.30, .50, .46), (-.3, -.02, .24, .42), (.3, .0, .24, .42), (0, -.1, .3, .42)): e = mb.elements.new(); e.co = (x, y, z); e.radius = r
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(t)
    for v in me.vertices:
        if v.co.z < .03: v.co.z = .03 - (.03 - v.co.z) * .1
    lo = min(v.co.z for v in me.vertices)
    for v in me.vertices: v.co.z -= lo
    c = bpy.data.objects.new('coral', me); bpy.context.scene.collection.objects.link(c); s = c.modifiers.new('s', 'SMOOTH'); s.iterations = 6
