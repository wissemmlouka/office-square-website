// Produit public/_astro/data.js (catalogue) public/_astro/app.js (scripts) et public/_astro/3d.js (vue 3D, chargée à la demande), en fichiers classiques : ils marchent aussi en ouvrant le site sans serveur.
import { build } from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const tmp = 'node_modules/.cache/os-data.mjs';
await build({ entryPoints: ['src/lib/client-data.ts'], bundle: true, format: 'esm', platform: 'node', outfile: tmp, loader: { '.json': 'json' } });
const { clientFamilies, usedImages } = await import(pathToFileURL(tmp).href + '?' + Date.now());
const all = JSON.parse(fs.readFileSync('src/data/images.json', 'utf8'));
const imgs = {};
for (const id of usedImages()) {
  const m = all[id];
  if (!m) throw new Error(`Photo ${id} manquante`);
  imgs[id] = [m.kind === 'pack' ? 1 : 0, m.w, m.h, m.s, m.f, m.bg];
}
fs.rmSync('public/_astro', { recursive: true, force: true }); fs.mkdirSync('public/_astro', { recursive: true });
fs.writeFileSync('public/_astro/data.js', `window.OS=${JSON.stringify({ f: clientFamilies, i: imgs })};`);
await build({ entryPoints: ['src/client/main.ts'], bundle: true, format: 'iife', minify: true, target: ['es2021', 'safari15'], outfile: 'public/_astro/app.js', legalComments: 'none' });
await build({ entryPoints: ['src/client/3d/index.ts'], bundle: true, format: 'iife', minify: true, target: ['es2021', 'safari15'], outfile: 'public/_astro/3d.js', legalComments: 'none' });
// Le nom change avec le contenu : une page gardée en mémoire par le navigateur ne reçoit jamais le script d'une autre version (src/layouts/Base.astro retrouve les noms).
for (const f of ['data', 'app', '3d']) {
  const b = fs.readFileSync(`public/_astro/${f}.js`), nom = `${f}.${crypto.createHash('sha256').update(b).digest('hex').slice(0, 8)}.js`;
  fs.renameSync(`public/_astro/${f}.js`, `public/_astro/${nom}`); console.log(nom, Math.round(b.length / 1024), 'Ko');
}
