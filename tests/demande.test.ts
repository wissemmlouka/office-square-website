import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cleEnvoi, envoyer, nombre, resume, uuid } from '../src/lib/demande';
import type { Demande } from '../src/lib/demande';
import { verifier } from '../tools/api-essai.mjs';

const exemple = (n: string) => JSON.parse(fs.readFileSync(`docs/api/exemple-${n}.json`, 'utf8')) as Demande;
const rep = (status: number, body: unknown) => vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })) as unknown as typeof fetch;
const memoire = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe('contrat', () => {
  it('les exemples de la documentation passent la vérification', () => { for (const n of ['commande', 'projet']) expect(verifier(exemple(n))).toEqual([]); });
  it('une demande vide est refusée', () => { expect(verifier({ type: 'commande' }).map((e: { champ: string }) => e.champ)).toEqual(['client.nom', 'client.telephone', 'lignes', 'reception.mode']); expect(verifier(null)).toHaveLength(1); });
  it('le résumé ne montre que ce qui est rempli', () => { const r = Object.fromEntries(resume(exemple('projet'))); expect(r).toMatchObject({ Postes: '12', Surface: '200 m²', Ville: 'Tunis' }); expect(r).not.toHaveProperty('Message'); });
});
describe('envoi', () => {
  const e = (f: typeof fetch, delai?: number) => envoyer('https://x.invalid', '{}', 'cle', { fetch: f, delai });
  it('reçue seulement avec une référence', async () => { expect(await e(rep(201, { reference: 'A1' }))).toEqual({ etat: 'recue', reference: 'A1' }); expect((await e(rep(200, {}))).etat).toBe('incertain'); expect((await e(rep(200, '<html>portail wifi</html>'))).etat).toBe('incertain'); });
  it('pannes, refus, limites', async () => { expect((await e(rep(500, {}))).etat).toBe('incertain'); expect((await e(rep(429, {}))).etat).toBe('trop'); expect((await e(rep(409, {}))).etat).toBe('refus'); expect(await e(rep(422, { erreurs: [{ champ: 'client.nom', message: 'x' }, 3] }))).toEqual({ etat: 'champs', erreurs: [{ champ: 'client.nom', message: 'x' }] }); });
  it('réseau coupé ou trop lent', async () => { expect((await e((async () => { throw new TypeError(); }) as typeof fetch)).etat).toBe('incertain'); expect((await e(((_: unknown, o: RequestInit) => new Promise((_ok, ko) => o.signal!.addEventListener('abort', () => ko(new Error())))) as typeof fetch, 20)).etat).toBe('incertain'); });
});
describe('clé d’envoi', () => {
  it('stable pour le même contenu, neuve après une modification', () => { const m = memoire(); let n = 0; const t = () => `k${++n}`; expect(cleEnvoi('a', m, 'x', t)).toBe('k1'); expect(cleEnvoi('a', m, 'x', t)).toBe('k1'); expect(cleEnvoi('b', m, 'x', t)).toBe('k2'); expect(cleEnvoi('b', null, 'x', t)).toBe('k3'); });
  it('forme correcte même sans randomUUID', () => { const c = crypto.randomUUID; Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true }); try { expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); } finally { Object.defineProperty(crypto, 'randomUUID', { value: c, configurable: true }); } });
  it('nombres', () => { expect(nombre('')).toBeNull(); expect(nombre('12')).toBe(12); expect(nombre('x')).toBeNull(); });
});
