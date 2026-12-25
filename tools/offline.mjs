/** Copie du site qui s'ouvre d'un double-clic : liens relatifs, police incluse dans la feuille de style. */
import fs from 'node:fs';
import path from 'node:path';
const src = 'dist', out = 'dist-hors-ligne', base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
const font = fs.readFileSync(`${src}/fonts/instrument-sans.woff2`).toString('base64');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['img', '3d'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
for (const f of walk(out)) {
  if (f.endsWith('.css')) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/url\([^)]*instrument-sans\.woff2\)/g, `url(data:font/woff2;base64,${font})`));
  if (!f.endsWith('.html')) continue;
  const up = '../'.repeat(path.relative(out, path.dirname(f)).split(path.sep).filter(Boolean).length) || './';
  const rel = (u) => {
    if (!u.startsWith(base) || u.startsWith('//')) return u;
    const [, p, tail = ''] = u.slice(base.length).match(/^([^?#]*)(.*)$/);
    return up + p + (p === '' || p.endsWith('/') ? 'index.html' : '') + tail;
  };
  let h = fs.readFileSync(f, 'utf8');
  h = h.replace(/<link rel="preload"[^>]*as="font"[^>]*>/g, '').replace('</head>', '<style>@view-transition{navigation:none}</style></head>').replace(/<script type="speculationrules">.*?<\/script>/gs, '')
    .replace(/\b(href|src|action|poster)="([^"]*)"/g, (m, a, u) => `${a}="${rel(u)}"`)
    .replace(/\bsrcset="([^"]*)"/g, (m, s) => `srcset="${s.split(', ').map((x) => rel(x)).join(', ')}"`);
  fs.writeFileSync(f, h);
}
// Sans serveur, le navigateur refuse de lire un .glb : chaque modèle devient un fichier .js (voir src/client/trois.ts).
const d3 = `${out}/3d`;
for (const f of fs.readdirSync(d3).filter((x) => x.endsWith('.glb'))) {
  const id = f.slice(0, -4), b64 = (x) => fs.readFileSync(`${d3}/${x}`).toString('base64');
  fs.writeFileSync(`${d3}/${id}.js`, `OS3DB(${JSON.stringify(id)},"${b64(f)}","data:image/webp;base64,${b64(`${id}.webp`)}")`);
  fs.rmSync(`${d3}/${f}`); fs.rmSync(`${d3}/${id}.webp`);
}
for (const f of ['robots.txt', 'sitemap.xml']) fs.rmSync(`${out}/${f}`, { force: true });
console.log('Version hors ligne prête :', out);
