// Regroupe, quantifie et compresse les GLB sortis de Blender, et encode l'ombre au sol. node tools/3d/compresser.mjs <dossier> <nom…>
import fs from 'node:fs';
import sharp from 'sharp';
import { Logger, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, join, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [dir, ...names] = process.argv.slice(2);
fs.mkdirSync('public/3d', { recursive: true });
const file = 'src/data/modeles3d.json', index = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
for (const n of names) {
  const d = await io.read(`${dir}/${n}.glb`); d.setLogger(new Logger(Logger.Verbosity.ERROR));
  // Les repères de texture ne servent qu'aux matières texturées ; ramenés de mètres à [0, 1] (6 m) pour la quantification.
  for (const me of d.getRoot().listMeshes()) for (const p of me.listPrimitives()) {
    const uv = p.getAttribute('TEXCOORD_0'); if (!uv) continue;
    if (!/^(tissu|maille|bois|cuir)/.test(p.getMaterial()?.getName() ?? '')) { p.setAttribute('TEXCOORD_0', null); continue; }
    const c = uv.clone(); for (let i = 0, e = [0, 0]; i < c.getCount(); i++) { c.getElement(i, e); c.setElement(i, [e[0] / 6 + .5, e[1] / 6 + .5]); } p.setAttribute('TEXCOORD_0', c);
  }
  await d.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .6, error: .0006 }), join({ keepNamed: false, keepMeshes: false }), prune({ keepLeaves: false, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeTexcoord: 16, quantizeNormal: 8, quantizeColor: 8 }));
  await io.write(`public/3d/${n}.glb`, d);
  const o = fs.readFileSync(`${dir}/${n}-ombre.npy`).subarray(-256 * 256), rgba = Buffer.alloc(256 * 256 * 4);
  for (let i = 0; i < o.length; i++) { const x = (i % 256) / 127.5 - 1, y = Math.floor(i / 256) / 127.5 - 1, f = Math.max(0, Math.min(1, (1 - Math.hypot(x, y)) / .35)); rgba[i * 4 + 3] = Math.max(0, o[i] - 5) * f * f * (3 - 2 * f); }
  await sharp(rgba, { raw: { width: 256, height: 256, channels: 4 } }).blur(1.2).webp({ quality: 60, alphaQuality: 100 }).toFile(`public/3d/${n}.webp`);
  const m = JSON.parse(fs.readFileSync(`${dir}/${n}.json`, 'utf8')), r = (x) => Math.round(x * 1000) / 1000;
  index[n] = { o: r(m.ombre), c: [r((m.min[0] + m.max[0]) / 2), r((m.max[2] + m.min[2]) / 2), r(-(m.min[1] + m.max[1]) / 2)], t: [r(m.max[0] - m.min[0]), r(m.max[2] - m.min[2]), r(m.max[1] - m.min[1])] };
  let tri = 0; for (const me of d.getRoot().listMeshes()) for (const p of me.listPrimitives()) tri += p.getIndices().getCount() / 3;
  console.log(n, Math.round(fs.statSync(`public/3d/${n}.glb`).size / 1024), 'Ko', tri, 'triangles', d.getRoot().listNodes().length, 'noeuds');
}
fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(index).sort())));
