// Prépare les photos du catalogue : recadrage régulier, puis AVIF + WebP en plusieurs largeurs.
// Aucune retouche : ni détourage, ni étalonnage, ni agrandissement au-delà de l'original.
// Usage : ORIGINALS=/chemin/vers/les/originaux node tools/images.mjs [id…]
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC = process.env.ORIGINALS;
if (!SRC) throw new Error('Indiquez le dossier des photos originales avec ORIGINALS=…');
const OUT = path.resolve('public/img');
const MANIFEST = path.resolve('src/data/images.json');
const PACK = [320, 640, 960, 1400];
const SCENE = [480, 900, 1400, 2000];
fs.mkdirSync(OUT, { recursive: true });
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
const wanted = JSON.parse(fs.readFileSync('src/data/image-ids.json', 'utf8'));
const only = new Set(process.argv.slice(2));

async function analyse(file) {
  const W = 400;
  const { data, info } = await sharp(file).flatten({ background: '#fff' }).toColourspace('srgb').resize(W).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = (x, y) => { const i = (y * w + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const corners = [px(4, 4), px(w - 5, 4), px(4, h - 5), px(w - 5, h - 5)];
  const bright = corners.every((c) => Math.min(...c) > 222);
  const spread = Math.max(...[0, 1, 2].map((k) => Math.max(...corners.map((c) => c[k])) - Math.min(...corners.map((c) => c[k]))));
  // Couleur médiane des bords gauche et droit : c'est là que la photo rejoint le fond de la page.
  const bords = Array.from({ length: h }, (_, y) => [0, 1, 2, 3, w - 4, w - 3, w - 2, w - 1].map((x) => px(x, y))).flat();
  const bg = [0, 1, 2].map((k) => bords.map((c) => c[k]).sort((a, b) => a - b)[bords.length >> 1]);
  const packshot = bright && spread < 22;
  let box = null;
  if (packshot) {
    const cols = new Array(w).fill(0), rows = new Array(h).fill(0);
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
      const p = px(x, y);
      if (Math.max(...p.map((v, k) => Math.abs(v - bg[k]))) > 26) { cols[x]++; rows[y]++; }
    }
    const first = (a, min) => a.findIndex((v) => v >= min);
    const last = (a, min) => a.length - 1 - [...a].reverse().findIndex((v) => v >= min);
    box = { l: first(cols, 2) / w, r: (last(cols, 2) + 1) / w, t: first(rows, 2) / h, b: (last(rows, 2) + 1) / h };
  }
  return { packshot, bg, box };
}
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

/** Photos livrées avec un liseré blanc : on l'enlève avant d'étendre le fond. */
const EDGE = { 4303: 16, 3770: 16 };

async function run(id) {
  const file = path.join(SRC, wanted[id] ?? id);
  const meta = await sharp(file).metadata();
  const a = await analyse(file);
  let base = sharp(file).flatten({ background: '#fff' }).toColourspace('srgb');
  let W = meta.width, H = meta.height;
  if (a.packshot) {
    const bw = (a.box.r - a.box.l) * W, bh = (a.box.b - a.box.t) * H;
    const side = Math.round(Math.max(bh / 0.82, bw / 0.86));
    const x0 = Math.round(((a.box.l + a.box.r) / 2) * W - side / 2);
    let y0 = Math.round(bh / side > 0.6 ? a.box.b * H - 0.915 * side : ((a.box.t + a.box.b) / 2) * H - side * 0.54);
    if (y0 < 0 && y0 + side < H) y0 = Math.max(y0, 0);
    const pad = { left: Math.max(0, -x0), top: Math.max(0, -y0), right: Math.max(0, x0 + side - W), bottom: Math.max(0, y0 + side - H) };
    let buf = base;
    if (pad.left + pad.top + pad.right + pad.bottom) {
      const e = EDGE[id] ?? 2;
      const inner = await base.extract({ left: e, top: e, width: W - 2 * e, height: H - 2 * e }).png({ compressionLevel: 1 }).toBuffer();
      buf = sharp(await sharp(inner).extend({ left: pad.left + e, top: pad.top + e, right: pad.right + e, bottom: pad.bottom + e, extendWith: 'copy' }).png({ compressionLevel: 1 }).toBuffer());
    }
    base = sharp(await buf.extract({ left: x0 + pad.left, top: y0 + pad.top, width: side, height: side }).png({ compressionLevel: 1 }).toBuffer());
    W = H = side;
  } else {
    base = sharp(await base.png({ compressionLevel: 1 }).toBuffer());
  }
  let sizes = (a.packshot ? PACK : SCENE).filter((s) => s <= W);
  if (!sizes.length || sizes[sizes.length - 1] < Math.min(W, 1400) * 0.8) sizes.push(Math.min(W, 1400));
  for (const s of sizes) {
    await base.clone().resize(s).avif({ quality: s >= 1400 ? 56 : 62, effort: 4 }).toFile(path.join(OUT, `${id}-${s}.avif`));
  }
  const fb = sizes.filter((s) => s >= 640).slice(0, 1).concat(sizes[sizes.length - 1]).filter((v, i, arr) => arr.indexOf(v) === i);
  for (const s of fb) await base.clone().resize(s).webp({ quality: 76 }).toFile(path.join(OUT, `${id}-${s}.webp`));
  manifest[id] = { w: W, h: H, kind: a.packshot ? 'pack' : 'scene', bg: hex(a.bg), s: sizes, f: fb };
}

const ids = Object.keys(wanted).filter((id) => (only.size ? only.has(id) : !manifest[id]));
let i = 0;
sharp.concurrency(1);
await Promise.all(Array.from({ length: 4 }, async () => {
  while (i < ids.length) {
    const id = ids[i++];
    try { await run(id); } catch (e) { console.error(id, e.message); }
    if (i % 25 === 0) { console.log(i, '/', ids.length); fs.writeFileSync(MANIFEST, JSON.stringify(manifest)); }
  }
}));
fs.writeFileSync(MANIFEST, JSON.stringify(manifest));
console.log('terminé', ids.length);
