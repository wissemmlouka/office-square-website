import { families, priceOf, refFacets, refSpecs } from '../data/catalogue';
import { TROIS, teintes } from '../data/trois-d';
import { VIDEOS } from '../data/videos';
import type { CFamily } from './logic';

export const clientFamilies: CFamily[] = families.map((f) => ({
  s: f.slug, n: f.name, t: f.type, c: f.cat, b: [f.sub, ...(f.also ?? [])].filter(Boolean) as string[], l: f.line, k: f.kin ?? [], v: f.scenes ?? [], ...(VIDEOS[f.slug] ? { y: 1 as const } : {}),
  r: f.refs.map((r) => ({
    r: r.ref, o: r.opts ?? {}, i: r.imgs ?? [], d: r.dims, p: priceOf(r.ref), f: refFacets(f, r), s: refSpecs(f, r), ...(r.unavailable ? { u: 1 as const } : {}), ...(TROIS[r.ref] ? { m: TROIS[r.ref].m } : {}),
    c: (r.colours ?? []).map((c) => ({ n: c.name, g: c.group, h: c.hex, i: c.imgs, ...(teintes(r.ref, c.name) ? { t: teintes(r.ref, c.name) } : {}) })),
  })),
}));
export const usedImages = () => new Set(clientFamilies.flatMap((f) => [...f.v, ...f.r.flatMap((r) => [...r.i, ...r.c.flatMap((c) => c.i)])]));
