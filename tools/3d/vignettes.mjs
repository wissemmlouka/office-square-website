// Image fixe de chaque modèle 3D (fond transparent), affichée avant le chargement de la vue 3D et dans les listes.
// node tools/3d/vignettes.mjs [noms…]   (après « npm run bundle »)
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
const infos = JSON.parse(fs.readFileSync('src/data/modeles3d.json', 'utf8')), noms = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(infos);
const T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.writeHead(200, { 'content-type': T.html }); return r.end('<!doctype html><style>*{margin:0}#a{width:900px;height:900px}canvas{width:100%;height:100%;display:block}</style><div id=a></div><script src="/_astro/' + fs.readdirSync('public/_astro').find((x) => x.startsWith('3d.')) + '"></script>'); } const f = path.join('public', p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise((r) => srv.once('listening', r));
const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync('public/3d/vignettes', { recursive: true });
const file = [...noms], one = async () => {
  const p = await b.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1.6, reducedMotion: 'reduce' });
  for (let n; (n = file.shift());) {
    await p.goto(url); await p.evaluate(async (id) => { const v = window.OS3DVue(document.getElementById('a'), { base: '/', label: 'x', angle: 32, marge: 1.3 }); await v.show([{ id }]); await new Promise((r) => setTimeout(r, 200)); }, n);
    const png = await p.screenshot({ omitBackground: true });
    for (const w of n === 'rhea' ? [480, 900, 1400] : [480, 900]) await sharp(png).resize(w).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/3d/vignettes/${n}-${w}.webp`);
  }
  await p.close();
};
await Promise.all([one(), one(), one(), one()]); await b.close(); srv.close(); console.log(noms.length, 'vignettes');
