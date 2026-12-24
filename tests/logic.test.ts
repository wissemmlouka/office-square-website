import { describe, expect, it } from 'vitest';
import { axesOf, buildMessage, countFor, emailError, formatPhone, matchFamily, matricule, money, parseDims, phoneError, pick, search, tablesFor, totals } from '../src/lib/logic';
import type { Form } from '../src/lib/logic';
import { clientFamilies as all } from '../src/lib/client-data';
import { LENGTHS } from '../src/data/categories';
const fam = (s: string) => all.find((f) => f.s === s)!;
const top = (q: string, n = 5) => search(all, q).slice(0, n).map((h) => h.f.s);

describe('recherche', () => {
  it('trouve un modèle, même mal écrit', () => { expect(top('Rhea')[0]).toBe('rhea'); expect(top('rhaea')).toContain('rhea'); expect(top('SEAGUL')[0]).toBe('seagull'); });
  it('trouve par ancienne référence', () => { const r = all.find((f) => f.r.length > 1)!.r[1].r; expect(search(all, r)[0].r?.r ?? search(all, r)[0].f.r[0].r).toBe(r); });
  it('comprend les mots courants', () => { for (const q of ['chaise', 'fauteuil', 'table', 'caisson', 'armoire', 'canapé', 'cabine', 'pliante', 'cuir', 'bibliothèque', 'bureau direction']) expect(search(all, q).length, q).toBeGreaterThan(0); });
  it('ne renvoie rien pour rien', () => { expect(search(all, '  ')).toEqual([]); expect(search(all, 'zzzzqx')).toEqual([]); });
});
describe('versions', () => {
  it('chaque choix proposé mène à une version qui existe', () => {
    for (const f of all) for (const r of f.r) for (const [k, vals] of axesOf(f)) for (const v of vals) { const p = pick(f, r, k, v); expect(f.r).toContain(p.ref); expect(p.ref.o[k], `${f.s} ${k} ${v}`).toBe(v); }
  });
});
describe('filtres', () => {
  const ranges = LENGTHS as unknown as [string, number, number][];
  it('le nombre annoncé est le nombre obtenu', () => {
    const l = all.filter((f) => f.b.includes('travail')); const n = countFor(l, {}, 'bras', '4D', ranges);
    expect(n).toBe(l.filter((f) => matchFamily(f, { bras: ['4D'] }, ranges)).length); expect(n).toBeGreaterThan(3);
  });
  it('les filtres d’un produit portent sur une même version', () => { for (const f of all) { const r = matchFamily(f, { bras: ['4D'], tete: ['Avec'] }, ranges); if (r) { expect(r.f.bras).toBe('4D'); expect(r.f.tete).toBe('Avec'); } } });
});
describe('prix', () => {
  it('écrit les montants en dinars', () => expect(money(1250).replace(/\s/g, ' ')).toBe('1 250 DT'));
  it('ne donne jamais un total complet quand un prix manque', () => { const t = totals([{ q: 2, p: 100 }, { q: 1, p: null }]) as Record<string, unknown>; expect(JSON.stringify(t)).toContain('200'); expect(Object.values(t)).toContain(1); });
});
describe('coordonnées', () => {
  it('accepte les numéros tunisiens et étrangers', () => { for (const v of ['29 754 684', '+216 29754684', '0021629754684', '+33 6 12 34 56 78']) expect(phoneError(v), v).toBe(''); expect(formatPhone('29754684')).toBe('+216 29 754 684'); });
  it('refuse les numéros incomplets', () => { for (const v of ['', '123', '2975468', 'abc']) expect(phoneError(v), v).not.toBe(''); });
  it('vérifie l’e-mail', () => { expect(emailError('')).toBe(''); expect(emailError('a@b.tn')).toBe(''); expect(emailError('a@b')).not.toBe(''); });
  it('met en forme le matricule sans bloquer', () => { expect(matricule('').warn).toBe(''); expect(matricule('123').warn).not.toBe(''); });
});
describe('table et salle', () => {
  it('lit les dimensions', () => { expect(parseDims('360 × 140 × H 75 cm')).toEqual([360, 140]); expect(parseDims(undefined)).toBeNull(); });
  it('garde le passage autour de la table', () => {
    const t = [{ s: 'a', n: '', r: '', L: 360, W: 140, round: false }, { s: 'b', n: '', r: '', L: 240, W: 120, round: false }];
    expect(tablesFor(t, 540, 320, 90).map((x) => x.s)).toContain('a'); expect(tablesFor(t, 539, 320, 90).map((x) => x.s)).not.toContain('a'); expect(tablesFor(t, 250, 250, 90)).toEqual([]);
  });
});
describe('message', () => {
  const f: Form = { type: 'entreprise', nom: 'Test', tel: '+216 29 754 684', email: '', societe: 'Société test', matricule: '', mode: 'livraison', gouvernorat: 'Sfax', ville: 'Sfax Ville', adresse: '', date: '', message: '' };
  const row = { label: 'Rhea, siège de travail', ref: 'RHEA-GMW', q: 3, p: null };
  it('contient tout ce qu’il faut pour répondre', () => { const m = buildMessage([row], f, { maquette: true }); for (const x of ['3', 'RHEA-GMW', 'Société test', 'Sfax Ville', '+216 29 754 684']) expect(m).toContain(x); expect(m).not.toMatch(/undefined|null|NaN/); });
  it('n’envoie pas les champs masqués', () => { const m = buildMessage([row], { ...f, type: 'particulier', mode: 'retrait' }, { maquette: true }); expect(m).not.toContain('Société test'); expect(m).not.toContain('Sfax Ville'); });
});
