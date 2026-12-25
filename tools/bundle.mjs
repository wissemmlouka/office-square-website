// Produit public/data.js (catalogue) public/app.js (scripts) et public/3d.js (vue 3D, chargée à la demande), en fichiers classiques : ils marchent aussi en ouvrant le site sans serveur.
import { build } from 'esbuild';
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
fs.writeFileSync('public/data.js', `window.OS=${JSON.stringify({ f: clientFamilies, i: imgs })};`);
await build({ entryPoints: ['src/client/main.ts'], bundle: true, format: 'iife', minify: true, target: ['es2021', 'safari15'], outfile: 'public/app.js', legalComments: 'none' });
await build({ entryPoints: ['src/client/3d/index.ts'], bundle: true, format: 'iife', minify: true, target: ['es2021', 'safari15'], outfile: 'public/3d.js', legalComments: 'none' });
for (const f of ['data.js', 'app.js', '3d.js']) console.log(f, Math.round(fs.statSync('public/' + f).size / 1024), 'Ko');
