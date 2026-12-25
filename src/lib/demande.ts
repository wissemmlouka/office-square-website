/** Demandes envoyées au back-office (commande ou projet). Contrat complet : docs/api/openapi.yaml. */
export interface Client { type: 'particulier' | 'entreprise'; nom: string; telephone: string; email: string | null; societe: string | null; matriculeFiscal: string | null }
export interface Ligne { reference: string; produit: string; coloris: string | null; quantite: number; note: string | null; /** Prix unitaire vu par le client, en dinars. Le back-office garde le sien. */ prixAffiche: number | null }
interface Commun { version: 1; maquette: boolean; client: Client; message: string | null; /** Champ piège, toujours vide pour une personne. */ siteWeb: string }
export interface Commande extends Commun { type: 'commande'; lignes: Ligne[]; reception: { mode: 'livraison' | 'retrait'; gouvernorat: string | null; ville: string | null; adresse: string | null; dateSouhaitee: string | null } }
export interface Projet extends Commun { type: 'projet'; projet: { espace: string; besoins: string[]; postes: number | null; surface: number | null; ville: string | null } }
export type Demande = Commande | Projet;

export type Resultat =
  | { etat: 'recue'; reference: string }
  /** Le back-office refuse des champs : à corriger par la personne. */
  | { etat: 'champs'; erreurs: { champ: string; message: string }[] }
  | { etat: 'trop' }
  | { etat: 'refus' }
  /** Aucune confirmation reçue. La même clé rend un nouvel essai sans doublon. */
  | { etat: 'incertain' };

export const texte = (v: string) => v.trim() || null;
export const nombre = (v: string) => (v.trim() && Number.isFinite(+v) ? +v : null);

/** Une clé par contenu : renvoyer la même demande ne crée pas deux commandes, la modifier en crée une nouvelle. */
export function cleEnvoi(corps: string, memoire: Pick<Storage, 'getItem' | 'setItem'> | null, nom: string, tirer: () => string): string {
  try { const m = JSON.parse(memoire?.getItem(nom) ?? 'null') as { corps?: string; cle?: string } | null; if (m?.corps === corps && m.cle) return m.cle; } catch { /* mémoire illisible */ }
  const cle = tirer();
  try { memoire?.setItem(nom, JSON.stringify({ corps, cle })); } catch { /* sans mémoire */ }
  return cle;
}
export function uuid(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}

/** Envoie la demande. Seule une réponse 2xx avec une référence compte comme reçue. */
export async function envoyer(api: string, corps: string, cle: string, opt: { fetch?: typeof fetch; delai?: number } = {}): Promise<Resultat> {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), opt.delai ?? 15_000);
  try {
    const r = await (opt.fetch ?? fetch)(`${api}/demandes`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'Idempotency-Key': cle }, body: corps, credentials: 'omit', signal: stop.signal });
    const j = (await r.json().catch(() => null)) as { reference?: unknown; erreurs?: unknown } | null;
    if (r.ok) return typeof j?.reference === 'string' && j.reference ? { etat: 'recue', reference: j.reference } : { etat: 'incertain' };
    if (r.status === 429) return { etat: 'trop' };
    if (r.status >= 500 || r.status === 408) return { etat: 'incertain' };
    const erreurs = (Array.isArray(j?.erreurs) ? j.erreurs : []).filter((e): e is { champ: string; message: string } => typeof e?.champ === 'string' && typeof e?.message === 'string');
    return erreurs.length ? { etat: 'champs', erreurs } : { etat: 'refus' };
  } catch { return { etat: 'incertain' }; } finally { clearTimeout(t); }
}

/** La demande en lignes lisibles, pour l'aperçu de la maquette. */
export function resume(d: Demande): [string, string][] {
  const c = d.client, l: [string, string | null][] = [
    ['Client', [c.nom, c.societe, c.matriculeFiscal && `matricule ${c.matriculeFiscal}`].filter(Boolean).join(', ')],
    ['Contact', [c.telephone, c.email].filter(Boolean).join(', ')],
  ];
  if (d.type === 'commande') {
    const r = d.reception;
    l.push(['Articles', d.lignes.map((x) => `${x.quantite} × ${x.produit} (réf. ${x.reference})${x.note ? `, note : ${x.note}` : ''}`).join('\n')]);
    l.push(['Réception', r.mode === 'retrait' ? 'Retrait au showroom' : ['Livraison', r.adresse, r.ville, r.gouvernorat].filter(Boolean).join(', ')], ['Date souhaitée', r.dateSouhaitee && r.dateSouhaitee.split('-').reverse().join('/')]);
  } else {
    const p = d.projet;
    l.push(['Espace', p.espace], ['Besoins', p.besoins.join(', ')], ['Postes', p.postes ? String(p.postes) : null], ['Surface', p.surface ? `${p.surface} m²` : null], ['Ville', p.ville]);
  }
  l.push(['Message', d.message]);
  return l.filter((x): x is [string, string] => !!x[1]);
}
