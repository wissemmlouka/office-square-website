/**
 * Récepteur d'essai pour développer et tester l'envoi des demandes, sans back-office.
 * Il vérifie la demande comme le contrat docs/api/openapi.yaml, l'affiche, et ne garde rien après l'arrêt.
 *   npm run api:essai
 *   PUBLIC_API_URL=http://localhost:4500/api npm run dev
 */
import { createServer } from 'node:http';
const port = Number(process.env.PORT ?? 4500), recues = new Map();
let n = 0;
const texte = (v, max = 200) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
const vide = (v) => v == null || v === '';
export function verifier(d) {
  const e = [], faux = (champ, message) => e.push({ champ, message });
  if (!d || typeof d !== 'object') return [{ champ: '', message: 'Demande illisible.' }];
  if (!texte(d.client?.nom)) faux('client.nom', 'Indiquez votre nom.');
  if (!texte(d.client?.telephone, 30) || d.client.telephone.replace(/\D/g, '').length < 8) faux('client.telephone', 'Indiquez un numéro de téléphone valide.');
  if (!vide(d.client?.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.client.email)) faux('client.email', 'Vérifiez l’adresse e-mail.');
  if (d.type === 'commande') {
    if (!Array.isArray(d.lignes) || !d.lignes.length || d.lignes.length > 200) faux('lignes', 'Le panier est vide.');
    else if (d.lignes.some((l) => !texte(l?.reference, 80) || !Number.isInteger(l.quantite) || l.quantite < 1 || l.quantite > 999)) faux('lignes', 'Une ligne du panier est incorrecte.');
    if (!['livraison', 'retrait'].includes(d.reception?.mode)) faux('reception.mode', 'Choisissez la livraison ou le retrait.');
    if (d.reception?.mode === 'livraison') { if (!texte(d.reception.gouvernorat)) faux('reception.gouvernorat', 'Choisissez un gouvernorat.'); if (!texte(d.reception.ville)) faux('reception.ville', 'Indiquez la ville ou la délégation.'); }
  } else if (d.type === 'projet') { if (!texte(d.projet?.espace)) faux('projet.espace', 'Choisissez un type d’espace.'); } else faux('type', 'Type de demande inconnu.');
  return e;
}
const serveur = createServer((q, s) => {
  const o = q.headers.origin ?? '';
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) s.setHeader('Access-Control-Allow-Origin', o);
  s.setHeader('Vary', 'Origin'); s.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key'); s.setHeader('Access-Control-Allow-Methods', 'POST');
  const dire = (code, j) => { s.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); s.end(j ? JSON.stringify(j) : ''); };
  if (q.method === 'OPTIONS') return dire(204);
  if (q.method !== 'POST' || q.url !== '/api/demandes') return dire(404, { message: 'Adresse inconnue.' });
  let corps = '';
  q.on('data', (c) => { corps += c; if (corps.length > 200_000) q.destroy(); });
  q.on('end', () => {
    const cle = q.headers['idempotency-key'];
    if (!cle) return dire(400, { message: 'En-tête Idempotency-Key manquant.' });
    if (recues.has(cle)) return dire(200, recues.get(cle));
    let d; try { d = JSON.parse(corps); } catch { return dire(400, { message: 'JSON illisible.' }); }
    const erreurs = verifier(d);
    if (erreurs.length) return dire(422, { erreurs });
    const r = { reference: `ESSAI-${String(++n).padStart(4, '0')}` };
    recues.set(cle, r);
    console.log(`\n${r.reference}${d.siteWeb ? ' (champ piège rempli : à traiter comme suspect)' : ''}\n${JSON.stringify(d, null, 2)}`);
    dire(201, r);
  });
});
if (process.argv[1]?.endsWith('api-essai.mjs')) serveur.listen(port, () => console.log(`Récepteur d'essai : http://localhost:${port}/api/demandes. Rien n'est enregistré.`));
