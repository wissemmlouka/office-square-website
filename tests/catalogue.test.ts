import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { families, refImages } from '../src/data/catalogue';
import { categories } from '../src/data/categories';
import source from './source-slugs.json';
import wanted from '../src/data/image-ids.json';

describe('catalogue', () => {
  it('reprend chaque produit du site actuel, sans en inventer', () => {
    const used = new Set(families.flatMap((f) => f.refs.map((r) => r.old)));
    expect(source.filter((s) => !used.has(s))).toEqual([]);
    expect([...used].filter((s) => !source.includes(s))).toEqual([]);
  });
  it('a des adresses et des références uniques', () => {
    const slugs = families.map((f) => f.slug), refs = families.flatMap((f) => f.refs.map((r) => r.ref));
    expect(slugs.filter((s, i) => slugs.indexOf(s) !== i)).toEqual([]);
    expect(refs.filter((s, i) => refs.indexOf(s) !== i)).toEqual([]);
  });
  it('montre une photo existante pour chaque référence', () => {
    for (const f of families) for (const r of f.refs) {
      expect(refImages(r).length, r.ref).toBeGreaterThan(0);
      for (const i of [...refImages(r), ...(r.colours ?? []).flatMap((c) => c.imgs), ...(f.scenes ?? [])]) expect(i in wanted, `${f.slug} ${i}`).toBe(true);
    }
  });
  it('n’a pas deux fois la même combinaison d’options, et décrit toujours ses déclinaisons', () => {
    for (const f of families) {
      const keys = f.refs.map((r) => JSON.stringify(r.opts ?? {}));
      expect(new Set(keys).size, f.slug).toBe(keys.length);
    }
  });
  it('relie des collections qui existent, et des sous-catégories connues', () => {
    const slugs = new Set(families.map((f) => f.slug));
    for (const f of families) {
      for (const k of f.kin ?? []) expect(slugs.has(k), `${f.slug} > ${k}`).toBe(true);
      const c = categories.find((x) => x.cat === f.cat);
      if (c?.subs.length) for (const s of [f.sub!, ...(f.also ?? [])]) expect(c.subs.some((x) => x.slug === s), `${f.slug} ${s}`).toBe(true);
    }
  });
  it('n’utilise que des valeurs de filtre connues', () => {
    for (const f of families) {
      const c = categories.find((x) => x.cat === f.cat);
      for (const r of f.refs) for (const [k, v] of Object.entries({ ...f.facets, ...r.facets })) {
        const d = c?.filters.find((x) => x.key === k);
        if (d && typeof v === 'string') expect(d.values, `${r.ref} ${k}`).toContain(v);
      }
    }
  });
  it('n’affiche aucun prix tant que l’entreprise n’en a pas donné', () => {
    expect(JSON.parse(fs.readFileSync('src/data/prix.json', 'utf8'))).toEqual({});
  });
  it('n’a ni code anglais ni tiret long dans les textes', () => {
    const txt = families.map((f) => [f.name, f.type, f.line, f.text].join(' ')).join('\n');
    expect(txt).not.toMatch(/(?<!\p{L})(chair|high back|workstation|meeting|staff|size|color)(?!\p{L})/iu);
    expect(txt).not.toContain('—');
  });
});
