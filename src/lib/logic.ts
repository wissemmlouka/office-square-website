/** Règles de la boutique, sans DOM : utilisées par les pages, le navigateur et les tests. */
export interface CColour { n: string; g: string; h: string; i: string[]; /** Teintes 3D */ t?: Record<string, string> }
export interface CRef { r: string; o: Record<string, string>; c: CColour[]; i: string[]; d?: string; p: number | null; f: Record<string, unknown>; s: [string, string][]; u?: 1; /** Modèle 3D */ m?: string }
export interface CFamily { /** Présenté en vidéo */ y?: 1; s: string; n: string; t: string; c: string; b: string[]; l: string; r: CRef[]; k: string[]; v: string[] }
export interface Line { s: string; r: string; c: string; q: number; note?: string }

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

// ————— Recherche —————
const SYN: Record<string, string[]> = {
  chaise: ['siege', 'fauteuil'], chaises: ['siege'], fauteuil: ['siege'], siege: ['chaise', 'fauteuil'], sieges: ['siege'],
  mesh: ['maille', 'resille'], resille: ['maille'], filet: ['maille'], pedestal: ['caisson'], tiroir: ['caisson'], tiroirs: ['caisson'],
  placard: ['armoire'], etagere: ['bibliotheque'], bibliotheque: ['bookcase'], box: ['cabine'], phone: ['cabine'], telephone: ['cabine'], silence: ['cabine'], insonorise: ['cabine'],
  canape: ['lounge', 'sofa'], sofa: ['canape'], pouf: ['tabouret'], banc: ['canape'], workstation: ['poste'], openspace: ['partage'], open: ['partage'], bench: ['partage'],
  cuir: ['cuir'], ergonomique: ['travail'], ergonomiques: ['travail'], orthopedique: ['travail'], gaming: ['travail'], pdg: ['direction'], patron: ['direction'], manager: ['direction', 'travail'],
  massage: ['857', 'massant'], ecole: ['formation'], conference: ['reunion', 'formation'], meeting: ['reunion'],
};
const stem = (w: string) => (w.length > 4 ? w.replace(/(s|x)$/, '') : w);
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length === b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; } else if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}
export interface Hit { f: CFamily; r?: CRef; score: number }
export function search(all: CFamily[], q: string): Hit[] {
  const nq = norm(q);
  if (!nq) return [];
  const words = nq.split(' ').map(stem);
  const compact = nq.replace(/ /g, '');
  const hits: Hit[] = [];
  for (const f of all) {
    const name = norm(f.n).split(' ').map(stem);
    const body = norm([f.t, f.l, f.c, ...f.b, ...f.r.flatMap((r) => [r.d ?? '', ...r.c.flatMap((c) => [c.n, c.g]), ...r.s.flat(), ...Object.values(r.o)])].join(' ')).split(' ').map(stem);
    let score = 0, all_ = true;
    for (const w of words) {
      let best = 0;
      const test = (x: string, k: number) => {
        if (name.includes(x)) best = Math.max(best, 10 * k);
        else if (name.some((n) => n.startsWith(x))) best = Math.max(best, 7 * k);
        if (body.includes(x)) best = Math.max(best, 4 * k);
        else if (x.length > 2 && body.some((n) => n.startsWith(x))) best = Math.max(best, 3 * k);
      };
      test(w, 1);
      if (!best) for (const s of [w, w + 's'].flatMap((x) => (Object.hasOwn(SYN, x) ? SYN[x] : [])).slice(0, 6)) test(s, 0.8);
      if (!best && (name.some((n) => near(w, n)) || body.some((n) => near(w, n)))) best = 1.5;
      if (!best) { all_ = false; break; }
      score += best;
    }
    const ref = f.r.find((r) => norm(r.r).replace(/ /g, '') === compact) ?? (compact.length >= 3 ? f.r.find((r) => norm(r.r).replace(/ /g, '').startsWith(compact)) : undefined);
    if (ref) hits.push({ f, r: ref, score: 50 + (norm(ref.r).replace(/ /g, '') === compact ? 50 : 0) });
    else if (all_) hits.push({ f, score });
  }
  return hits.sort((a, b) => b.score - a.score);
}

// ————— Déclinaisons —————
export const axesOf = (f: CFamily) => { const m = new Map<string, string[]>(); for (const r of f.r) for (const [k, v] of Object.entries(r.o)) { if (!m.has(k)) m.set(k, []); if (!m.get(k)!.includes(v)) m.get(k)!.push(v); } return m; };
/** Référence qui respecte le choix (axe, valeur) en gardant le plus possible des autres options. */
export function pick(f: CFamily, current: CRef, axis: string, value: string): { ref: CRef; changed: string[] } {
  const cands = f.r.filter((r) => r.o[axis] === value);
  const score = (r: CRef) => Object.entries(current.o).filter(([k, v]) => k !== axis && r.o[k] === v).length;
  const ref = cands.sort((a, b) => score(b) - score(a))[0] ?? current;
  const changed = Object.entries(current.o).filter(([k, v]) => k !== axis && ref.o[k] !== v).map(([k]) => k);
  return { ref, changed };
}
export const sameColour = (r: CRef, name?: string) => r.c.find((c) => c.n === name) ?? r.c[0];
export const imagesOf = (r: CRef, c?: CColour): string[] => (r.i.length ? r.i : c?.i.length ? c.i : r.c.find((x) => x.i.length)?.i ?? []);
export const noPhoto = (r: CRef, c?: CColour) => !r.i.length && !!c && !c.i.length;

// ————— Filtres —————
export type Sel = Record<string, string[]>;
export type Ranges = [string, number, number][];
const hit = (facet: unknown, key: string, v: string, ranges: Ranges) => {
  if (facet == null) return false;
  if (typeof facet === 'number') { const r = ranges.find((x) => x[0] === v); return !!r && facet >= r[1] && facet <= r[2]; }
  return Array.isArray(facet) ? facet.includes(v) : facet === v;
};
export const refMatches = (r: CRef, sel: Sel, ranges: Ranges) => Object.entries(sel).every(([k, vs]) => !vs.length || vs.some((v) => hit(r.f[k], k, v, ranges)));
/** Première référence de la famille qui respecte tous les filtres à la fois. */
export const matchFamily = (f: CFamily, sel: Sel, ranges: Ranges) => f.r.find((r) => refMatches(r, sel, ranges));
export const countFor = (list: CFamily[], sel: Sel, key: string, v: string, ranges: Ranges) => list.filter((f) => matchFamily(f, { ...sel, [key]: [v] }, ranges)).length;

// ————— Panier, prix, message —————
export const money = (n: number) => `${n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0')}\u00a0DT`;
export function totals(lines: { q: number; p: number | null }[]) {
  const priced = lines.filter((l) => l.p != null);
  return { items: lines.reduce((s, l) => s + l.q, 0), sum: priced.reduce((s, l) => s + l.q * (l.p as number), 0), toPrice: lines.filter((l) => l.p == null).length, priced: priced.length };
}
export const lineLabel = (f: CFamily, r: CRef, colour: string) => [f.c === 'sieges' ? `${f.n}, ${f.t.toLowerCase()}` : f.n, ...Object.entries(r.o).map(([k, v]) => (k === 'Coloris' ? '' : k === 'Places' ? v.toLowerCase() : `${k.toLowerCase()} ${v.toLowerCase()}`)), colour ? `coloris ${colour.toLowerCase()}` : ''].filter(Boolean).join(', ');

export interface Form { type: 'particulier' | 'entreprise'; nom: string; tel: string; email: string; societe: string; matricule: string; mode: 'livraison' | 'retrait'; gouvernorat: string; ville: string; adresse: string; date: string; message: string }
export function buildMessage(rows: { label: string; ref: string; q: number; p: number | null; note?: string; unavailable?: boolean }[], f: Form, opt: { maquette: boolean; demo?: boolean }) {
  const t = totals(rows);
  const out = ['Bonjour Office Square,', '', t.toPrice ? 'Je souhaite recevoir un prix pour cette sélection :' : 'Je souhaite commander :', ''];
  for (const r of rows) {
    out.push(`${r.q} × ${r.label} (réf. ${r.ref})${r.p != null && !opt.demo ? `, ${money(r.p * r.q)}` : ''}${r.unavailable ? ', disponibilité à confirmer' : ''}`);
    if (r.note) out.push(`   Note : ${r.note}`);
  }
  if (t.priced && !opt.demo) out.push('', `${t.toPrice ? 'Sous-total des articles avec prix' : 'Total'} : ${money(t.sum)}`);
  out.push('', f.type === 'entreprise' ? `Entreprise : ${f.societe}${f.matricule ? ` (matricule fiscal ${f.matricule})` : ''}` : 'Client particulier', [f.nom, f.tel, f.email].some(Boolean) ? `Contact : ${[f.nom, f.tel, f.email].filter(Boolean).join(', ')}` : '');
  out.push(f.mode === 'livraison' ? `Livraison : ${[f.adresse, f.ville, f.gouvernorat].filter(Boolean).join(', ') || 'adresse à préciser'}` : 'Retrait au showroom, Route de La Marsa');
  if (f.date) out.push(`Date souhaitée : ${f.date.split('-').reverse().join('/')}`);
  if (f.message) out.push('', f.message);
  if (opt.maquette) out.push('', '(Message préparé avec la maquette du nouveau site)');
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

// ————— Formulaire —————
export const cleanPhone = (v: string) => v.replace(/[\s.\-()]/g, '').replace(/^00/, '+');
export function phoneError(v: string): string {
  const p = cleanPhone(v);
  if (!p) return 'Indiquez un numéro de téléphone.';
  if (/^\+(?!216)\d{8,15}$/.test(p)) return '';
  if (/^(\+216|216)?[2-57-9]\d{7}$/.test(p)) return '';
  return 'Ce numéro semble incomplet. Un numéro tunisien compte 8 chiffres, par exemple 29 754 684.';
}
export const formatPhone = (v: string) => { const p = cleanPhone(v).replace(/^(\+?216)(?=\d{8}$)/, ''); return /^\d{8}$/.test(p) ? `+216 ${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5)}` : v.trim(); };
export const emailError = (v: string, required = false) => (!v.trim() ? (required ? 'Indiquez une adresse e-mail.' : '') : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Vérifiez l’adresse : il manque un @ ou la fin, comme .tn ou .com.');
/** Renvoie le matricule mis en forme et un avertissement qui n'empêche jamais d'envoyer. */
export function matricule(v: string): { value: string; warn: string } {
  const s = v.toUpperCase().replace(/[\s.\-/]/g, '');
  if (!s) return { value: '', warn: '' };
  const m = /^(\d{7})([A-Z])(?:([A-Z])([A-Z])(\d{3}))?$/.exec(s);
  if (!m) return { value: v.trim().toUpperCase(), warn: 'Format inhabituel. Exemple : 1234567A/A/M/000. Vous pouvez quand même envoyer.' };
  return { value: m[3] ? `${m[1]}${m[2]}/${m[3]}/${m[4]}/${m[5]}` : `${m[1]}${m[2]}`, warn: '' };
}

// ————— Salle de réunion —————
export interface TableFit { s: string; n: string; r: string; L: number; W: number; round: boolean }
export const parseDims = (d?: string): [number, number] | null => {
  if (!d) return null;
  const m = /(\d+(?:,\d+)?) × (\d+(?:,\d+)?)/.exec(d);
  if (d.startsWith('Ø')) { const v = +/Ø (\d+)/.exec(d)![1]; return [v, v]; }
  return m ? [parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.'))] : null;
};
/** Tables qui laissent « passage » cm libres sur les quatre côtés, de la plus grande à la plus petite. */
export const tablesFor = (tables: TableFit[], L: number, W: number, passage: number) => {
  const a = Math.max(L, W) - 2 * passage, b = Math.min(L, W) - 2 * passage;
  return tables.filter((t) => t.L <= a && t.W <= b).sort((x, y) => y.L * y.W - x.L * x.W);
};
