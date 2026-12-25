import type { Cat, Colour, Family, Ref } from './types';
import { travail, direction, accueil, formation } from './sieges';
import { bureaux, tables, rangements, lounge, cabine } from './mobilier';
import prices from './prix.json';

export const families: Family[] = [...travail, ...direction, ...accueil, ...formation, ...bureaux, ...tables, ...rangements, ...lounge, ...cabine];
const map = new Map(families.map((f) => [f.slug, f]));
export const family = (slug: string) => map.get(slug);
export const inCategory = (cat: Cat, sub?: string) => families.filter((f) => f.cat === cat && (!sub || f.sub === sub || f.also?.includes(sub)));

export const refImages = (r: Ref, colour?: Colour): string[] => {
  if (r.imgs?.length) return r.imgs;
  if (colour?.imgs.length) return colour.imgs;
  return r.colours?.find((c) => c.imgs.length)?.imgs ?? [];
};
/** Prix TTC en dinars, ou null tant que l'entreprise ne l'a pas communiqué. */
export const priceOf = (ref: string): number | null => (prices as Record<string, number>)[ref] ?? null;

export const refSpecs = (f: Family, r: Ref) => {
  const own = new Map(r.specs ?? []);
  const base = (f.specs ?? []).map(([k, v]) => [k, own.has(k) ? own.get(k)! : v] as [string, string]);
  const extra = (r.specs ?? []).filter(([k]) => !base.some(([b]) => b === k));
  return [...extra, ...base].filter(([, v]) => v !== '');
};
export const refFacets = (f: Family, r: Ref) => ({ ...f.facets, ...r.facets, couleur: [...new Set((r.colours ?? []).map((c) => c.group))] });
export const listName = (f: Family) => (f.cat === 'sieges' || f.cat === 'lounge' ? f.name : f.name);
export const fullName = (f: Family) => (f.cat === 'sieges' ? `${f.name}, ${f.type.toLowerCase()}` : f.name);
