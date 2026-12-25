// Vue 3D d'un produit : chargée à la demande (public/3d.js), rend seulement quand quelque chose bouge.
import {
  AmbientLight, BackSide, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DataTexture, DirectionalLight, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NeutralToneMapping, NoColorSpace, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
  type Object3D, type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface Info { o: number; c: [number, number, number]; t: [number, number, number] }
export interface Place { id: string; v?: Volume; x?: number; z?: number; r?: number; tints?: Record<string, string> }
/** Table sans modèle 3D : un volume simple aux bonnes dimensions, en mètres. */
export interface Volume { L: number; W: number; round?: boolean; c: string }
export interface Options {
  base: string; infos: Record<string, Info>; poster?: HTMLElement | null; label: string;
  /** Angle de départ en degrés : 0 = face, positif = produit tourné vers sa droite. */
  angle?: number; hauteur?: number; marge?: number; entree?: boolean; libre?: boolean; /** Montre les produits dans une pièce, voir piece(). */ salle?: boolean; decalage?: [number, number];
  onready?: () => void; onmove?: () => void;
}

// ————— Matières fabriquées sur place : aucune image à télécharger —————
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number, p: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t: number) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), h = (a: number, b: number) => hash(((a % p) + p) % p, ((b % p) + p) % p);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
};
function textures(n: number, height: (x: number, y: number) => number, shade: (x: number, y: number, h: number) => [number, number, number], strength: number, aniso: number) {
  const H = new Float32Array(n * n), col = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = height(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, h = H[y * n + x], dx = (H[y * n + (x + 1) % n] - H[y * n + (x - 1 + n) % n]) * strength, dy = (H[((y + 1) % n) * n + x] - H[((y - 1 + n) % n) * n + x]) * strength, l = Math.hypot(dx, dy, 1);
    const [r, g, b] = shade(x / n, y / n, h); col[i] = r * 255; col[i + 1] = g * 255; col[i + 2] = b * 255; col[i + 3] = 255;
    nor[i] = (-dx / l * .5 + .5) * 255; nor[i + 1] = (-dy / l * .5 + .5) * 255; nor[i + 2] = (1 / l * .5 + .5) * 255; nor[i + 3] = 255;
  }
  return [col, nor].map((d, k) => {
    const t = new DataTexture(d, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = k ? NoColorSpace : SRGBColorSpace; t.needsUpdate = true; return t;
  }) as unknown as [Texture, Texture];
}
// Tissage : mailles décalées en diagonale, fils clairs et foncés.
const weave = (N: number) => (x: number, y: number) => {
  const u = x * N, v = y * N, row = Math.floor(v), cu = u + (row % 4) * .25 + (row % 2) * .5, a = cu - Math.floor(cu), b = v - row;
  return Math.pow(Math.sin(Math.PI * a), .7) * Math.pow(Math.sin(Math.PI * b), .55) * (.75 + .25 * hash(Math.floor(cu) % N, row));
};
const FABRICS: Record<string, { size: number; strength: number; repeat: number; h: (x: number, y: number) => number; c: (x: number, y: number, h: number) => [number, number, number]; gain: number }> = {
  tissu: { gain: 1.55, size: 256, repeat: .08, strength: 1.5, h: weave(20), c: (x, y, h) => { const n = .5 + .3 * noise(x * 64, y * 64, 64) + .2 * hash(Math.floor(x * 20), Math.floor(y * 20)), k = Math.min(1, (.50 + .5 * h) * (.72 + .4 * n)); return [k, k, k]; } },
  cuir: { gain: 1.08, size: 256, repeat: .09, strength: 1.1, h: (x, y) => .6 * noise(x * 38, y * 38, 38) + .4 * noise(x * 76 + 5, y * 76 + 9, 76), c: (_x, _y, h) => { const k = .9 + .1 * h; return [k, k, k]; } },
  maille: { gain: 1.3, size: 128, repeat: .02, strength: 2.2, h: (x, y) => Math.max(Math.sin(Math.PI * ((x * 6) % 1)) ** 3, Math.sin(Math.PI * ((y * 6) % 1)) ** 3), c: (_x, _y, h) => { const k = .35 + .65 * h; return [k, k, k]; } },
  bois: { gain: 1.15, size: 512, repeat: .9, strength: .35, h: (x, y) => .5 + .5 * Math.sin((x * 26 + 3.2 * noise(x * 5, y * 2, 10) + .8 * noise(x * 40, y * 3, 40)) * Math.PI * 2) * .5 + .3 * noise(x * 170, y * 6, 170),
    c: (x, y, h) => { const g = noise(x * 170, y * 5, 170), k = .84 + .1 * h + .06 * noise(x * 6, y * 2, 6) - .1 * Math.max(0, g - .62); return [Math.min(1, k * 1.02), k * .985, k * .94]; } },
};

/** Parquet : 2 m de côté, lames de 12,5 cm aux teintes et aux joints décalés. */
function parquet() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, H = n / 16;
  for (let r = 0; r < 16; r++) {
    const o = Math.floor(hash(r, 3) * n);
    for (let k = 0; k < 2; k++) {
      const w = n / 2, l = 74 + hash(r, k + 7) * 9, g = o + k * w;
      for (const d of [0, -n]) {
        x.fillStyle = `hsl(${33 + hash(r, k) * 4} ${30 + hash(k, r) * 8}% ${l}%)`; x.fillRect(g + d, r * H, w, H);
        for (let i = 0; i < 9; i++) { x.fillStyle = `hsl(30 32% ${l - 7}% / ${.1 + .22 * hash(i, r + k * 31)})`; x.fillRect(g + d, r * H + hash(i + k * 9, r * 5) * H, w, 1 + hash(r, i) * 2.5); }
        x.fillStyle = 'hsl(28 25% 48% / .55)'; x.fillRect(g + d, r * H, 1.5, H);
      }
    }
    x.fillStyle = 'hsl(28 25% 48% / .45)'; x.fillRect(0, r * H, n, 1.5);
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Volume simple d'une table : plateau et piètement. */
function volume({ L, W, round, c }: Volume) {
  const g = new Group(), m = new MeshStandardMaterial({ color: c, roughness: .55 }), add = (geo: BoxGeometry | CylinderGeometry, x: number, y: number) => { const o = new Mesh(geo, m); o.position.set(x, y, 0); g.add(o); };
  if (round) { add(new CylinderGeometry(L / 2, L / 2, .03, 64), 0, .735); add(new CylinderGeometry(.05, .05, .72, 24), 0, .36); add(new CylinderGeometry(L * .3, L * .3, .015, 48), 0, .008); }
  else { add(new BoxGeometry(L, .045, W), 0, .7275); for (const s of [-1, 1]) add(new BoxGeometry(.05, .705, W * .62), s * (L / 2 - Math.min(.45, L * .18)), .3525); }
  return g;
}

function studio(renderer: WebGLRenderer) {
  // Studio photo : grande boîte à lumière au-dessus, deux panneaux de côté, fond clair.
  const s = new Scene(), box = new BoxGeometry(), add = (c: number, i: number, p: [number, number, number], z: [number, number, number]) => { const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i) })); m.position.set(...p); m.scale.set(...z); s.add(m); };
  const room = new Mesh(box, new MeshBasicMaterial({ color: new Color(0xdfe4e6).multiplyScalar(.62), side: BackSide })); room.scale.set(12, 8, 12); room.position.y = 2; s.add(room);
  add(0xffffff, 9, [1.5, 5.8, 1.5], [5, .1, 4]); add(0xffffff, 5.5, [-5.8, 2.4, 1], [.1, 3.6, 4]); add(0xffffff, 3.2, [5.8, 2, 2.5], [.1, 3, 2.4]); add(0xffffff, 2.2, [0, 2.5, -5.8], [5, 3, .1]); add(0x5b6468, .5, [0, -1.95, 0], [12, .1, 12]);
  const p = new PMREMGenerator(renderer), t = p.fromScene(s, .035).texture; p.dispose(); return t;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const cache = new Map<string, Promise<Object3D>>();

export class Vue {
  readonly el: HTMLElement; readonly canvas: HTMLCanvasElement;
  private r: WebGLRenderer; private s = new Scene(); private cam = new PerspectiveCamera(26, 1, .1, 60); private g = new Group();
  private fab = new Map<string, [Texture, Texture]>(); private o: Options; private env: Texture;
  az = 0; po = 0; private vz = 0; private vp = 0; private zoom = 1; private zt = 1; private dist = 4; private target = new Vector3(); private raf = 0; private last = 0; private dirty = true; private seen = true; private dead = false;
  private anims = new Map<string, { from: number; to: number; t: number; d: number; set: (v: number) => void }>(); private val = new Map<string, number>(); private rest = new Map<Object3D, { p: Vector3; r: number; ry: number }>();
  private ids: Place[] = []; private aim: { az: number; po: number } | null = null; private ro: ResizeObserver; private io: IntersectionObserver; private still = matchMedia('(prefers-reduced-motion: reduce)');
  ready = false;
  private get bas() { return this.o.salle ? .3 : -.02; }

  constructor(el: HTMLElement, o: Options) {
    this.el = el; this.o = o; const c = this.canvas = document.createElement('canvas'); c.className = 'v3d-c'; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${o.label} Flèches du clavier pour tourner, plus et moins pour zoomer.`);
    this.r = new WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.toneMapping = NeutralToneMapping; this.r.toneMappingExposure = 1;
    this.env = studio(this.r); this.s.environment = this.env; this.s.environmentIntensity = 1.02;
    const d = new DirectionalLight(0xffffff, .7); d.position.set(2.2, 4, 3); this.s.add(d, new AmbientLight(0xffffff, .12), this.g);
    this.az = (o.angle ?? 32) * Math.PI / 180; this.po = (o.hauteur ?? 11) * Math.PI / 180;
    el.append(c); this.bind();
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el);
    this.io = new IntersectionObserver((e) => { this.seen = e.some((x) => x.isIntersecting); if (this.seen) this.wake(); }, { rootMargin: '100px' }); this.io.observe(el);
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); el.classList.remove('on'); });
    c.addEventListener('webglcontextrestored', () => { el.classList.add('on'); this.env = studio(this.r); this.s.environment = this.env; this.wake(); });
  }

  // ————— Modèles —————
  private fabric(k: string) { let t = this.fab.get(k); if (!t) { const f = FABRICS[k]; t = textures(f.size, f.h, f.c, f.strength, Math.min(8, this.r.capabilities.getMaxAnisotropy())); for (const x of t) x.repeat.set(6 / f.repeat, 6 / f.repeat); this.fab.set(k, t); } return t; }
  private load(id: string, v?: Volume) {
    if (v) return Promise.resolve<Object3D>(volume(v));
    let p = cache.get(id);
    if (!p) {
      const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
      const embedded = (window as unknown as { OS3D?: (id: string) => Promise<ArrayBuffer> }).OS3D;
      p = (embedded ? embedded(id).then((b) => l.parseAsync(b, '')) : l.loadAsync(`${this.o.base}3d/${id}.glb`)).then((g) => g.scene);
      p.catch(() => cache.delete(id)); cache.set(id, p);
    }
    return p;
  }
  private dress(root: Object3D, tints: Record<string, string>) {
    const made = new Map<string, MeshStandardMaterial>();
    root.traverse((n) => {
      const m = n as Mesh; if (!m.isMesh) return;
      const src = m.material as MeshStandardMaterial, name = src.name;
      let x = made.get(name);
      if (!x) {
        x = src.clone(); x.vertexColors = true; const k = name.split('-')[0];
        if (tints[name]) x.color = new Color(tints[name]);
        if (FABRICS[k]) { x.color.multiplyScalar(FABRICS[k].gain); const [c, no] = this.fabric(k); x.map = c; x.normalMap = no; x.normalScale.set(.8, .8); }
        x.userData.name = name; made.set(name, x);
      }
      m.material = x;
    });
  }
  async show(places: Place[], fit = true) {
    const job = this.ids = places;
    const got = await Promise.all(places.map((p) => this.load(p.id, p.v))); if (this.dead || job !== this.ids) return;
    const g = new Group();
    places.forEach((p, i) => {
      const o = got[i].clone(true); if (!p.v) this.dress(o, p.tints ?? {}); const w = new Group(); w.add(o); w.position.set(p.x ?? 0, 0, p.z ?? 0); w.rotation.y = (p.r ?? 0) * Math.PI / 180; g.add(w);
      const inf = this.o.infos[p.id], cote = p.v ? [p.v.L / inf.t[0], p.v.W / inf.t[2]] : [1, 1], sh = new Mesh(new PlaneGeometry(inf.o * 2 * cote[0], inf.o * 2 * cote[1]), new MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false, color: 0x0c1416 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .001 + i * .0002; sh.renderOrder = -1; sh.visible = false; w.add(sh);
      const src = (window as unknown as { OS3DS?: Record<string, string> }).OS3DS?.[p.id] ?? `${this.o.base}3d/${p.id}.webp`;
      new TextureLoader().load(src, (t) => { t.colorSpace = SRGBColorSpace; (sh.material as MeshBasicMaterial).map = t; (sh.material as MeshBasicMaterial).needsUpdate = true; sh.visible = true; this.wake(); });
    });
    const keep = new Map(this.val); this.free(this.g); this.g.clear(); this.rest.clear(); this.g.add(g); this.val.clear();
    for (const [k, v] of keep) this.set(k, v, 0);
    if (!this.o.salle && (fit || !this.ready)) this.frame(places);
    this.size(); this.r.compile(this.s, this.cam);
    if (!this.ready) {
      this.ready = true; if (this.o.entree && !this.still.matches) { const to = this.az; this.az = to - 1.15; this.aim = { az: to, po: this.po }; }
      this.draw(); this.el.classList.add('on'); this.o.onready?.();
    }
    this.wake();
  }
  private free(o: Object3D) { o.traverse((n) => { const m = n as Mesh; if (m.isMesh) { (m.material as MeshStandardMaterial).dispose(); if (m.geometry.type === 'PlaneGeometry') { (m.material as MeshBasicMaterial).map?.dispose(); m.geometry.dispose(); } } }); }
  tint(name: string, hex: string) { this.g.traverse((n) => { const m = (n as Mesh).material as MeshStandardMaterial | undefined; if (m?.userData?.name === name) m.color.set(hex).multiplyScalar(FABRICS[name.split('-')[0]]?.gain ?? 1); }); for (const p of this.ids) if (p.tints) p.tints[name] = hex; this.wake(); }

  // ————— Cadrage —————
  private box = { r: .6, h: 1, c: new Vector3() };
  /** Encombrement du modèle affiché, en mètres. */
  boite = { x0: 0, x1: 0, z0: 0, z1: 0, h: 0 };
  private frame(places: Place[]) {
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9, h = 0;
    for (const p of places) { const f = this.o.infos[p.id], q = Math.abs((p.r ?? 0) % 180) === 90, w = (q ? f.t[2] : f.t[0]) / 2, d = (q ? f.t[0] : f.t[2]) / 2, cx = (p.x ?? 0) + (q ? 0 : f.c[0]), cz = (p.z ?? 0) + (q ? 0 : f.c[2]); x0 = Math.min(x0, cx - w); x1 = Math.max(x1, cx + w); z0 = Math.min(z0, cz - d); z1 = Math.max(z1, cz + d); h = Math.max(h, f.t[1]); }
    this.boite = { x0, x1, z0, z1, h };
    this.box = { r: Math.hypot(x1 - x0, z1 - z0) / 2, h, c: new Vector3((x0 + x1) / 2, h * .5, (z0 + z1) / 2) }; this.target.copy(this.box.c);
  }
  // ————— Pièce —————
  private room = new Group(); private murs: { m: Object3D; x: number; z: number }[] = [];
  /** Pièce de L × W mètres : parquet et murs. Les murs du côté de l'œil s'abaissent pour laisser voir l'intérieur. */
  piece(L: number, W: number) {
    if (!this.room.children.length) {
      const sol = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ map: parquet(), roughness: .72 })); sol.rotation.x = -Math.PI / 2; sol.position.y = -.004; sol.renderOrder = -2; sol.name = 'sol';
      const socle = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: 0xdedcd5, roughness: .9 })); socle.name = 'socle'; this.room.add(sol, socle);
      const mat = new MeshStandardMaterial({ color: 0xf6f4ef, roughness: .95, emissive: 0xf6f4ef, emissiveIntensity: .2 });
      for (const [x, z] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const g = new Group(); for (let i = 0; i < (z === 1 ? 2 : 1); i++) g.add(new Mesh(new BoxGeometry(), mat)); this.murs.push({ m: g, x, z }); this.room.add(g); }
      this.s.add(this.room);
    }
    const e = .1, H = 1.25, [sol, socle] = this.room.children as Mesh[]; sol.scale.set(L, W, 1); (sol.material as MeshStandardMaterial).map!.repeat.set(L / 2, W / 2);
    socle.scale.set(L + 2 * e, .06, W + 2 * e); socle.position.y = -.036;
    for (const { m, x, z } of this.murs) {
      m.position.set(x * (L + e) / 2, 0, z * (W + e) / 2); const long = z ? L + 2 * e : W;
      // Une porte de 90 cm dans le mur de devant.
      const bouts = z === 1 ? [[-long / 2, L / 2 - 1.35], [L / 2 - .45, long / 2]] : [[-long / 2, long / 2]];
      bouts.forEach(([a, b], i) => { const p = m.children[i]; p.scale.set(z ? b - a : e, H, z ? e : b - a); p.position.set(z ? (a + b) / 2 : 0, H / 2, z ? 0 : (a + b) / 2); });
    }
    this.boite = { x0: -L / 2, x1: L / 2, z0: -W / 2, z1: W / 2, h: H }; this.box = { r: Math.hypot(L, W) / 2, h: Math.hypot(L, W) * .52 + .9, c: new Vector3(0, .2, 0) }; this.target.copy(this.box.c);
    this.size(); this.wake();
  }
  private size() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    const p = Math.min(devicePixelRatio || 1, w * h > 9e5 ? 1.75 : 2); this.r.setPixelRatio(p); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const m = this.o.marge ?? 1.14, t = Math.tan(this.cam.fov * Math.PI / 360), [ox, oy] = this.o.decalage ?? [0, 0];
    const vis = Math.min(1, 1 - Math.abs(ox) * (w > h ? 1 : 0));
    this.dist = Math.max(this.box.h * m / 2 / t, this.box.r * m / t / (this.cam.aspect * vis)) + this.box.r * .55;
    if (ox || oy) this.cam.setViewOffset(w, h, -ox * w / 2, -oy * h / 2, w, h); else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix(); this.dirty = true; if (this.ready) this.draw();
  }
  recadre(o: Partial<Options>) { Object.assign(this.o, o); this.size(); this.wake(); }

  // ————— Mouvement —————
  tourne(deg: number, haut?: number) { const to = deg * Math.PI / 180, n = Math.round((this.az - to) / (2 * Math.PI)) * 2 * Math.PI + to; this.vz = this.vp = 0; const po = (haut ?? 11) * Math.PI / 180; if (this.still.matches) { this.az = n; this.po = po; } else this.aim = { az: n, po }; this.wake(); }
  zoome(k: number) { this.zt = clamp(this.zt * k, .55, 1.25); if (this.still.matches) this.zoom = this.zt; this.wake(); }
  private node(names: string[]) { const out: Object3D[] = []; this.g.traverse((n) => { if (names.includes(n.name.replace(/_\d+$/, ''))) out.push(n); }); return out; }
  /** Règle le siège : hauteur, bras, manchettes, lombaires, tete : v entre -1 et 1. dossier : de 0 (droit) à 1 (incliné vers l'arrière). */
  set(k: string, v: number, d = 650) {
    const from = this.val.get(k) ?? 0; this.val.set(k, v);
    const rest = (n: Object3D) => { let r = this.rest.get(n); if (!r) this.rest.set(n, r = { p: n.position.clone(), r: n.rotation.x, ry: n.rotation.y }); return r; };
    const run: Record<string, (x: number) => void> = {
      hauteur: (x) => this.node(['hauteur']).forEach((n) => { n.position.y = rest(n).p.y + x * .05; }),
      bras: (x) => this.node(['bras-d', 'bras-g']).forEach((n) => { n.position.y = rest(n).p.y + x * .04; }),
      manchettes: (x) => this.node(['manchette-d', 'manchette-g']).forEach((n) => { const s = n.name.startsWith('manchette-d') ? 1 : -1; n.rotation.y = rest(n).ry - s * x * .38; n.position.x = rest(n).p.x - s * Math.abs(x) * .022; n.position.z = rest(n).p.z + x * .012; }),
      lombaires: (x) => this.node(['lombaires']).forEach((n) => { n.position.y = rest(n).p.y + x * .032; }),
      dossier: (x) => { this.node(['dossier']).forEach((n) => { n.rotation.x = rest(n).r + x * .34; }); this.node(['assise']).forEach((n) => { n.rotation.x = rest(n).r + x * .07; }); },
      tete: (x) => this.node(['tete']).forEach((n) => { n.position.y = rest(n).p.y + x * .035; }),
    };
    const f = run[k]; if (!f) return;
    if (!d || this.still.matches) { f(v); this.wake(); return; }
    this.anims.set(k, { from, to: v, t: 0, d, set: f }); this.wake();
  }
  get(k: string) { return this.val.get(k) ?? 0; }
  private wake() { this.dirty = true; if (!this.raf && this.ready && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  private tick = (now: number) => {
    this.raf = 0; const dt = Math.min(50, now - this.last) / 1000; this.last = now; let more = false;
    if (this.aim) { const k = 1 - Math.exp(-dt * 4.2); this.az += (this.aim.az - this.az) * k; this.po += (this.aim.po - this.po) * k; if (Math.abs(this.aim.az - this.az) + Math.abs(this.aim.po - this.po) < .0006) this.aim = null; more = true; }
    else if (!this.drag && Math.abs(this.vz) + Math.abs(this.vp) > .002) { this.az += this.vz * dt; this.po = clamp(this.po + this.vp * dt, this.bas, 1.2); const k = Math.exp(-dt * 3.4); this.vz *= k; this.vp *= k; more = true; }
    if (Math.abs(this.zt - this.zoom) > .0008) { this.zoom += (this.zt - this.zoom) * (1 - Math.exp(-dt * 9)); more = true; }
    for (const [k, a] of this.anims) { a.t = Math.min(1, a.t + dt * 1000 / a.d); const e = a.t < .5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2; a.set(a.from + (a.to - a.from) * e); if (a.t >= 1) this.anims.delete(k); more = true; }
    if (this.dirty || more) this.draw();
    if (more && this.seen) this.raf = requestAnimationFrame(this.tick);
  };
  private draw() {
    const d = this.dist * this.zoom, c = Math.cos(this.po); this.cam.position.set(this.target.x + d * Math.sin(this.az) * c, this.target.y + d * Math.sin(this.po), this.target.z + d * Math.cos(this.az) * c); this.cam.lookAt(this.target);
    for (const w of this.murs) { const t = clamp((w.x * Math.sin(this.az) + w.z * Math.cos(this.az) + .12) / .3, 0, 1); w.m.scale.y = 1 - .94 * t * t * (3 - 2 * t); }
    this.r.render(this.s, this.cam); this.dirty = false; this.o.onmove?.();
  }
  /** Position à l'écran d'un point du modèle (en mètres), en pixels dans l'élément. */
  projette(x: number, y: number, z: number) { const v = new Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.el.clientWidth, (1 - v.y) / 2 * this.el.clientHeight] as const; }

  // ————— Gestes —————
  private drag = false;
  private bind() {
    const c = this.canvas, pts = new Map<number, { x: number; y: number }>(); let lx = 0, ly = 0, lt = 0, gap = 0;
    c.style.touchAction = this.o.libre ? 'none' : 'pan-y';
    c.addEventListener('pointerdown', (e) => { if (e.button) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } this.drag = true; this.aim = null; this.vz = this.vp = 0; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; this.el.classList.add('drag', 'vu'); });
    c.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) { this.zt = clamp(this.zt * gap / g, .55, 1.25); this.zoom = this.zt; } gap = g; this.wake(); return; }
      const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(8, e.timeStamp - lt) / 1000, k = Math.PI * 1.5 / Math.max(320, Math.min(900, this.el.clientWidth)); lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
      this.az -= dx * k; const vert = this.o.libre || e.pointerType === 'mouse'; if (vert) this.po = clamp(this.po + dy * k * .7, this.bas, 1.2);
      this.vz = this.vz * .6 - dx * k / dt * .4; this.vp = vert ? this.vp * .6 + dy * k * .7 / dt * .4 : 0; this.wake();
    });
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); gap = 0; if (!pts.size) { this.drag = false; this.el.classList.remove('drag'); if (e.timeStamp - lt > 90) this.vz = this.vp = 0; if (this.still.matches) this.vz = this.vp = 0; this.wake(); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('lostpointercapture', up);
    c.addEventListener('wheel', (e) => { if (!this.o.libre && !e.ctrlKey) return; e.preventDefault(); this.zt = clamp(this.zt * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012)), .55, 1.25); this.wake(); }, { passive: false });
    c.addEventListener('keydown', (e) => {
      const s = .26, k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(k)) return; e.preventDefault(); this.el.classList.add('vu');
      if (k === '+' || k === '=') return this.zoome(.85); if (k === '-') return this.zoome(1.18);
      const t = this.aim ?? { az: this.az, po: this.po }; const n = { az: t.az + (k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0), po: clamp(t.po + (k === 'ArrowUp' ? s / 2 : k === 'ArrowDown' ? -s / 2 : 0), this.bas, 1.2) };
      if (this.still.matches) { this.az = n.az; this.po = n.po; } else this.aim = n; this.wake();
    });
  }
  libre(on: boolean) { this.o.libre = on; this.canvas.style.touchAction = on ? 'none' : 'pan-y'; }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.free(this.g); this.fab.forEach((t) => t.forEach((x) => x.dispose())); this.env.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.canvas.remove(); this.el.classList.remove('on'); }
}
