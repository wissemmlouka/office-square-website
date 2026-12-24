import manifest from './images.json';
export interface Meta { w: number; h: number; kind: 'pack' | 'scene'; bg: string; s: number[]; f: number[] }
const all = manifest as Record<string, Meta>;
export const meta = (id: string): Meta => {
  const m = all[id];
  if (!m) throw new Error(`Photo ${id} absente du manifeste : relancez tools/images.mjs`);
  return m;
};
export const base = (import.meta as any).env?.BASE_URL?.replace(/\/?$/, '/') ?? '/';
export const srcset = (id: string, ext: 'avif' | 'webp', max = 9999) => {
  const m = meta(id), list = ext === 'avif' ? m.s : m.f;
  const kept = list.filter((s) => s <= max);
  return (kept.length ? kept : list.slice(0, 1)).map((s) => `${base}img/${id}-${s}.${ext} ${s}w`).join(', ');
};
export const url = (path: string) => base + path.replace(/^\//, '');
