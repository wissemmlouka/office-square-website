import { buildMessage, countFor, emailError, formatPhone, imagesOf, lineLabel, matchFamily, matricule, norm, phoneError, search } from '../lib/logic';
import type { Form, Sel } from '../lib/logic';
import { cleEnvoi, envoyer, nombre, resume, texte, uuid } from '../lib/demande';
import type { Client, Demande } from '../lib/demande';
import { $, $$, cart, compare, data, demo, esc, fam, families, favs, icon, optText, page, pic, price, priceText, productUrl, resolve, say, toast } from './core';
import { cardHtml } from './card';
import { badges, cta, lineHtml, sumHtml, syncLines, wireLines } from './shop';

const emptyCart = () => `<div class="empty"><h2>Votre panier est vide</h2><p>Ajoutez un produit depuis sa fiche ou avec le bouton + des listes. Votre panier reste enregistré sur cet appareil.</p><div class="chips"><a class="chip" href="${page('/sieges/')}">Sièges</a><a class="chip" href="${page('/bureaux/')}">Bureaux</a><a class="chip" href="${page('/tables-de-reunion/')}">Tables de réunion</a><a class="chip" href="${page('/rangements/')}">Rangements</a></div></div>`;

export function cartPage(root: HTMLElement) {
  const draw = () => {
    const l = cart.all();
    if (!l.length) { root.innerHTML = emptyCart(); return; }
    root.innerHTML = `<div class="cartp"><div><ul class="lines">${l.map((x) => lineHtml(x, true)).join('')}</ul></div><aside class="sum" aria-label="Récapitulatif"><h2>Récapitulatif</h2><div data-tot>${sumHtml()}</div><a class="btn full" href="${page('/commande/')}" data-cta>${cta()}</a><p class="small">Rien n’est commandé avant que vous ayez validé le prix et la livraison avec un conseiller.</p></aside></div>`;
    wireLines(root);
  };
  const sync = () => syncLines(root, draw, true);
  draw(); for (const ev of ['os:panier', 'os:demo-prix']) document.addEventListener(ev, sync);
  window.addEventListener('storage', sync); window.addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
}

const keepFocus = (root: HTMLElement, draw: () => void) => { const had = root.contains(document.activeElement); draw(); if (had) { root.tabIndex = -1; root.focus({ preventScroll: true }); } };

export function grids(root: HTMLElement) {
  const kind = data.page;
  const draw = () => {
    if (kind === 'favoris') {
      const l = favs.all();
      root.innerHTML = l.length ? `<div class="grid">${l.map((s) => cardHtml(fam(s)!)).join('')}</div>` : `<div class="empty"><h2>Aucun favori pour l’instant</h2><p>Touchez le cœur sur un produit pour le retrouver ici. Vos favoris restent sur cet appareil.</p><a class="btn" href="${page('/sieges/')}">Voir les sièges</a></div>`;
    } else {
      const q = new URLSearchParams(location.search).get('q')?.trim() ?? '';
      const input = $<HTMLInputElement>('#q'); if (input && !input.value) input.value = q;
      const hits = search(families, q);
      $('[data-rt]')!.textContent = q ? `${hits.length ? hits.length : 'Aucun'} résultat${hits.length > 1 ? 's' : ''} pour « ${q} »` : 'Rechercher';
      document.title = `${q || 'Recherche'} | Office Square`;
      root.innerHTML = hits.length ? `<div class="grid">${hits.map((h) => cardHtml(h.f, { r: h.r })).join('')}</div>` : q ? `<div class="empty"><h2>Rien ne correspond</h2><p>Vérifiez l’orthographe, ou cherchez par usage : siège, table, caisson, formation.</p><a class="btn" href="https://wa.me/${data.wa}?text=${encodeURIComponent(`Bonjour, je cherche : ${q}`)}" rel="noopener">Demander sur WhatsApp</a></div>` : '';
    }
    badges();
  };
  draw(); document.addEventListener('os:demo-prix', draw); if (kind === 'favoris') document.addEventListener('os:favoris', () => keepFocus(root, draw));
}

export function comparePage(root: HTMLElement) {
  let diff = false;
  const draw = () => {
    const l = compare.all().map((s) => fam(s)!);
    if (!l.length) { root.innerHTML = `<div class="empty"><h2>Rien à comparer</h2><p>Choisissez jusqu’à quatre produits du même rayon avec le bouton Comparer des listes.</p><a class="btn" href="${page('/sieges/travail/')}">Voir les sièges de travail</a></div>`; return; }
    const keys = [...new Set(l.flatMap((f) => f.r[0].s.map(([k]) => k)))];
    const val = (f: (typeof l)[number], k: string) => f.r[0].s.find(([x]) => x === k)?.[1] ?? 'Non précisé';
    const rows: [string, string[]][] = [['Type', l.map((f) => f.t)], ['Prix', l.map((f) => priceText(f.r[0]))], ['Version comparée', l.map((f) => optText(f.r[0]) || 'Version unique')], ['Dimensions', l.map((f) => f.r[0].d ?? 'À demander')], ['Coloris', l.map((f) => [...new Set(f.r.flatMap((r) => r.c.map((c) => c.n)))].join(', ') || 'Non précisé')], ...keys.map((k) => [k, l.map((f) => val(f, k))] as [string, string[]])];
    root.innerHTML = `<label class="fv" style="margin-bottom:16px;display:inline-flex"><input type="checkbox" data-diff${diff ? ' checked' : ''}>Afficher seulement les différences</label><div class="cmpt" tabindex="0" role="region" aria-label="Tableau comparatif"><table style="--n:${l.length}"><thead><tr><td></td>${l.map((f) => `<th scope="col"><a href="${productUrl(f)}" tabindex="-1" aria-hidden="true">${pic(imagesOf(f.r[0], f.r[0].c[0])[0], '', '240px', { max: 640 })}</a><a class="nm" href="${productUrl(f)}">${esc(f.n)}</a><button class="link small" type="button" data-cmp="${f.s}" aria-label="Retirer ${esc(f.n)}">Retirer</button><button class="link small" type="button" data-add="${f.s}">Ajouter au panier</button></th>`).join('')}</tr></thead><tbody>${rows.filter(([, v]) => !diff || new Set(v).size > 1).map(([k, v]) => `<tr><th scope="row"><span>${esc(k)}</span></th>${v.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    $('[data-diff]', root)!.addEventListener('change', (e) => { diff = (e.target as HTMLInputElement).checked; draw(); $('[data-diff]', root)?.focus(); });
  };
  draw(); document.addEventListener('os:comparer', () => keepFocus(root, draw)); document.addEventListener('os:demo-prix', draw);
}

export function finder(root: HTMLElement) {
  const out = $('[data-out]', root)!, title = $('[data-count]', root)!;
  const NAME: Record<string, string> = { tete: 'appui-tête', bras: 'accoudoirs', lomb: 'soutien lombaire', struct: 'structure', matiere: 'matière', haut: 'dossier', pied: 'piètement', pliante: 'pliante', tablette: 'tablette', couleur: 'couleur', coulisse: 'assise coulissante' };
  const read = () => new URLSearchParams([...new FormData($('form', root) as HTMLFormElement)].filter(([, v]) => v) as [string, string][]);
  const draw = (push = true) => {
    const q = read(), use = q.get('usage') ?? 'travail', sel: Sel = {};
    $$('[data-for]', root).forEach((x) => (x.hidden = !x.dataset.for!.split(' ').includes(use)));
    $$<HTMLElement>('[data-for]', root).forEach((x) => { if (!x.hidden) $$<HTMLInputElement>('input:checked', x).forEach((i) => { if (i.value) (sel[i.name] ??= []).push(i.value); }); });
    delete sel.usage;
    const pool = families.filter((f) => f.c === 'sieges' && f.b.includes(use));
    $$<HTMLElement>('[data-for]', root).filter((x) => !x.hidden).forEach((x) => $$<HTMLInputElement>('input', x).forEach((i) => { i.closest('label')!.hidden = !!i.value && !i.checked && !pool.some((f) => matchFamily(f, { ...sel, [i.name]: [i.value] }, [])); }));
    const hits = pool.map((f) => ({ f, r: matchFamily(f, sel, []) })).filter((x) => x.r);
    title.textContent = hits.length ? `${hits.length} siège${hits.length > 1 ? 's' : ''} pour vous` : 'Aucun siège ne réunit tout';
    if (hits.length) out.innerHTML = `<div class="grid">${hits.slice(0, 9).map(({ f, r }) => cardHtml(f, { r, c: sel.couleur ? r!.c.find((c) => sel.couleur.includes(c.g) && c.i.length) : undefined, sizes: '(min-width:1000px) 22vw, 50vw', why: Object.keys(sel).length ? `Correspond à : ${Object.entries(sel).map(([k, v]) => (v[0] === 'Oui' ? NAME[k] : `${NAME[k] ?? k} ${v[0].toLowerCase()}`)).join(', ')}` : undefined })).join('')}</div>${hits.length > 9 ? `<a class="btn line" style="margin-top:28px" href="${page(`/sieges/${use}/`, '?' + new URLSearchParams(Object.entries(sel).flatMap(([k, v]) => v.map((x) => [k, x]))).toString())}">Voir les ${hits.length} sièges</a>` : ''}`;
    else { const k = Object.keys(sel).map((x) => ({ x, n: pool.filter((f) => matchFamily(f, { ...sel, [x]: [] }, [])).length })).sort((a, b) => b.n - a.n)[0]; out.innerHTML = `<div class="empty"><p>Le critère « ${NAME[k.x] ?? k.x} » est le plus limitant. Sans lui, ${k.n ? `${k.n} siège${k.n > 1 ? 's' : ''} convien${k.n > 1 ? 'nent' : 't'}` : 'le choix reste trop étroit'}.</p><button class="btn" type="button" data-drop="${k.x}">Retirer ce critère</button></div>`; $('[data-drop]', out)!.addEventListener('click', () => { $$<HTMLInputElement>(`input[name="${k.x}"]`, root).forEach((i) => (i.checked = !i.value)); draw(); }); }
    if (push) { history.replaceState(null, '', '?' + q.toString()); say(title.textContent!); }
    badges();
  };
  const q0 = new URLSearchParams(location.search);
  if ([...q0.keys()].length) $$<HTMLInputElement>('input', root).forEach((i) => { if (q0.has(i.name)) i.checked = q0.get(i.name) === i.value; });
  root.addEventListener('change', () => draw()); draw(false);
  document.addEventListener('os:demo-prix', () => draw(false)); void countFor; void norm;
}

export function guide(root: HTMLElement) {
  const b = $$('.spot button', root), li = $$('.reg li', root);
  const set = (i: number, scroll: boolean) => { b.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); li.forEach((x, k) => x.classList.toggle('is', k === i)); if (scroll) li[i].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  b.forEach((x, i) => x.addEventListener('click', () => set(i, true)));
  li.forEach((x, i) => x.addEventListener('pointerenter', () => set(i, false)));
}

// ————— Envoi : au back-office, ou par WhatsApp et e-mail —————
type Out = { text: string; subject: string };
type Envoi = { get: () => Out | null; demande: () => Demande; cle: string; ouvert: () => void; recue: (reference: string) => void; demo: (d: Demande) => void; refuse: (e: { champ: string; message: string }[]) => boolean };
const RATE = {
  incertain: 'Office Square n’a pas confirmé la réception. Vérifiez votre connexion et réessayez : la demande ne sera pas enregistrée deux fois.',
  trop: 'Trop d’envois en peu de temps. Attendez une minute, puis réessayez.',
  refus: 'La demande n’a pas pu être enregistrée. Envoyez-la par WhatsApp ou par e-mail, elle est déjà prête.',
};
function sendPanel(el: HTMLElement, o: Envoi) {
  const alerte = (t: string) => { const a = $<HTMLElement>('[data-alerte]', el); if (a) { a.textContent = t; a.hidden = !t; } };
  let occupe = false;
  const site = async (b: HTMLElement) => {
    if (occupe) return;
    const d = o.demande();
    if (!data.api) { o.demo(d); return; }
    const corps = JSON.stringify(d), mot = $('span', b)!, avant = mot.textContent;
    let memoire: Storage | null = null; try { memoire = sessionStorage; } catch { /* sans mémoire */ }
    occupe = true; alerte(''); b.setAttribute('aria-busy', 'true'); mot.textContent = 'Envoi en cours'; say('Envoi en cours');
    const r = await envoyer(data.api, corps, cleEnvoi(corps, memoire, `envoi-${o.cle}`, uuid));
    occupe = false; b.removeAttribute('aria-busy'); mot.textContent = avant;
    if (r.etat === 'recue') { try { memoire?.removeItem(`envoi-${o.cle}`); memoire?.removeItem(o.cle); } catch { /* rien */ } o.recue(r.reference); return; }
    if (r.etat === 'champs') { if (!o.refuse(r.erreurs)) alerte(r.erreurs.map((e) => e.message).join(' ')); return; }
    alerte(RATE[r.etat]); if (r.etat === 'incertain') mot.textContent = 'Réessayer';
  };
  el.addEventListener('click', async (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-send]');
    if (!t) return;
    e.preventDefault();
    const m = o.get(); if (!m) return;
    const how = t.dataset.send!;
    if (how === 'site') { await site(t); return; }
    const copy = async () => { try { await navigator.clipboard.writeText(m.text); return true; } catch { const d = $<HTMLDetailsElement>('#apercu')!; if (d.closest('[hidden]')) $<HTMLElement>('[data-back]')?.click(); d.open = true; const p = $('.preview', d)!; getSelection()?.selectAllChildren(p); p.focus(); toast('La copie est bloquée par le navigateur. Le texte est sélectionné : copiez-le à la main.'); return false; } };
    if (how === 'copie') { if (await copy()) toast('Message copié'); return; }
    const href = how === 'whatsapp' ? `https://wa.me/${data.wa}?text=${encodeURIComponent(m.text)}` : `mailto:${data.mail}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.text.replace(/\n/g, '\r\n'))}`;
    if (href.length > (how === 'whatsapp' ? 6000 : 1900)) { if (!(await copy())) return; toast('Longue liste : le message est copié, collez-le dans la conversation.'); window.open(how === 'whatsapp' ? `https://wa.me/${data.wa}` : `mailto:${data.mail}?subject=${encodeURIComponent(m.subject)}`, '_blank', 'noopener'); } else if (how === 'whatsapp') window.open(href, '_blank', 'noopener'); else location.href = href;
    o.ouvert();
  });
}
/** Maquette : la demande telle que le back-office la recevrait, sans rien envoyer. */
const demoHtml = (d: Demande) => `<h2 tabindex="-1">Voici ce que le back-office recevra</h2><p>Ceci est une démonstration : rien n’a été envoyé ni enregistré. Une fois le back-office branché, ce bouton lui transmet la demande et le client reçoit une référence.</p><div class="apercu"><p class="apercu-t">${d.type === 'commande' ? 'Demande de commande' : 'Projet d’aménagement'}</p><dl class="recu">${resume(d).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v).replace(/\n/g, '<br>')}</dd></div>`).join('')}</dl><details><summary class="link">Voir les données techniques</summary><pre class="preview" tabindex="0">${esc(JSON.stringify(d, null, 2))}</pre></details></div><button class="btn" type="button" data-retour>Revenir à ma demande</button>`;
const recueHtml = (reference: string, tel: string) => `<h2 tabindex="-1">Demande reçue</h2><p>Votre référence : <b>${esc(reference)}</b>. Un conseiller vous répond au ${esc(tel)}. Rien n’est engagé avant votre accord sur le prix et la livraison.</p><a class="btn" href="${page('/')}">Retour à l’accueil</a>`;
/** Remplace le formulaire par un écran, et sait revenir en arrière. */
function ecran(root: HTMLElement, cacher: HTMLElement[], html: string) {
  const s = document.createElement('div'); s.className = 'empty'; s.innerHTML = html;
  cacher.forEach((x) => (x.hidden = true)); root.append(s); $('h2', s)!.focus({ preventScroll: true }); window.scrollTo({ top: 0 });
  $('[data-retour]', s)?.addEventListener('click', () => { s.remove(); cacher.forEach((x) => (x.hidden = false)); $<HTMLElement>('[data-send=site]', root)?.focus(); });
}
function wireForm(form: HTMLFormElement, rules: Record<string, (v: string) => string>) {
  const err = (n: string, msg: string) => { const i = form.elements.namedItem(n) as HTMLInputElement, e = document.getElementById('e-' + n)!; e.textContent = msg; e.hidden = !msg; i.setAttribute('aria-invalid', String(!!msg)); };
  const visible = (n: string) => { const i = form.elements.namedItem(n) as HTMLInputElement | null; return !!i && !i.closest('[hidden]'); };
  for (const n of Object.keys(rules)) { const i = form.elements.namedItem(n) as HTMLInputElement; i.addEventListener('blur', () => { if (i.value || i.getAttribute('aria-invalid') === 'true') err(n, rules[n](i.value)); }); i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') err(n, rules[n](i.value)); }); }
  const montrer = (bad: [string, string][], titre: string) => {
    const box = $('.errs', form)!; box.hidden = !bad.length;
    if (bad.length) { box.innerHTML = `<p><b>${titre}</b></p><ul>${bad.map(([n, m]) => `<li><a href="#f-${n}">${esc(m)}</a></li>`).join('')}</ul>`; (form.elements.namedItem(bad[0][0]) as HTMLElement).focus(); say(bad.map((b) => b[1]).join(' ')); }
    return !bad.length;
  };
  return {
    check: () => {
      const bad: [string, string][] = [];
      for (const [n, f] of Object.entries(rules)) { const m = visible(n) ? f((form.elements.namedItem(n) as HTMLInputElement).value) : ''; err(n, m); if (m) bad.push([n, m]); }
      return montrer(bad, bad.length > 1 ? `${bad.length} informations à compléter` : 'Une information à compléter');
    },
    /** Champs refusés par le back-office. Faux si aucun ne correspond à un champ visible. */
    refuse: (l: { champ: string; message: string }[]) => {
      const bad = l.map((e) => [CHAMPS[e.champ] ?? '', e.message] as [string, string]).filter(([n]) => n && visible(n) && document.getElementById('e-' + n));
      if (!bad.length || bad.length < l.length) return false;
      bad.forEach(([n, m]) => err(n, m)); montrer(bad, bad.length > 1 ? 'Des informations sont à corriger' : 'Une information est à corriger'); return true;
    },
  };
}
/** Champ du contrat → champ du formulaire. */
const CHAMPS: Record<string, string> = { 'client.nom': 'nom', 'client.telephone': 'tel', 'client.email': 'email', 'client.societe': 'societe', 'client.matriculeFiscal': 'matricule', 'reception.gouvernorat': 'gouvernorat', 'reception.ville': 'ville', 'reception.adresse': 'adresse', 'reception.dateSouhaitee': 'date', 'projet.postes': 'postes', 'projet.surface': 'surface', 'projet.ville': 'ville', message: 'message' };
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
const need = (t: string) => (v: string) => (v.trim() ? '' : t);
const keep = (form: HTMLFormElement, key: string) => {
  const inputs = () => ([...form.elements] as HTMLInputElement[]).filter((i) => i.name), tick = (i: HTMLInputElement) => i.type === 'radio' || i.type === 'checkbox';
  try { const v = JSON.parse(sessionStorage.getItem(key) ?? '{}') as Record<string, unknown>; for (const i of inputs()) if (Array.isArray(v?.[i.name])) { const l = v[i.name] as unknown[]; if (tick(i)) i.checked = l.includes(i.value); else if (typeof l[0] === 'string') i.value = l[0]; } } catch { /* rien à reprendre */ }
  form.addEventListener('input', () => { const v: Record<string, string[]> = {}; for (const i of inputs()) { v[i.name] ??= []; if (!tick(i) || i.checked) v[i.name].push(i.value); } try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* sans mémoire */ } });
};

export function checkout(root: HTMLElement) {
  const form = $<HTMLFormElement>('form', root)!, l = cart.all();
  if (!l.length) { root.innerHTML = emptyCart(); return; }
  keep(form, 'commande');
  const drawSum = () => {
    $('[data-sum]', root)!.innerHTML = `<ul style="display:grid;gap:12px">${cart.all().map((x) => { const { f, r, c, img, q } = resolve(x); return `<li class="found" style="grid-template-columns:64px 1fr;min-height:0">${pic(img, '', '64px', { max: 320 }).replace('<img ', '<img style="width:64px;height:64px" ')}<span><b>${esc(f.n)}</b><span class="small">${q} × ${esc(optText(r, c) || `réf. ${r.r}`)}</span></span></li>`; }).join('')}</ul>${sumHtml()}<a class="link" href="${page('/panier/')}">Modifier le panier</a>`;
    $$('[data-cta]', root).forEach((x) => (x.textContent = cta()));
  };
  const v = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | RadioNodeList | null)?.value ?? '').trim();
  const toggles = () => { $$('[data-if]', form).forEach((x) => { const [n, val] = x.dataset.if!.split('='); x.hidden = v(n) !== val; }); };
  const { check, refuse } = wireForm(form, {
    nom: need('Indiquez votre nom.'), tel: phoneError, email: (x) => emailError(x), societe: need('Indiquez le nom de l’entreprise.'),
    date: (x) => (x && x < today() ? 'Choisissez une date à venir.' : ''),
    gouvernorat: need('Choisissez un gouvernorat.'), ville: need('Indiquez la ville ou la délégation.'),
  });
  const mf = form.elements.namedItem('matricule') as HTMLInputElement;
  mf.addEventListener('blur', () => { const m = matricule(mf.value); mf.value = m.value; const w = $('#w-matricule')!; w.textContent = m.warn; w.hidden = !m.warn; });
  (form.elements.namedItem('tel') as HTMLInputElement).addEventListener('change', (e) => { const i = e.target as HTMLInputElement; if (!phoneError(i.value)) i.value = formatPhone(i.value); });
  (form.elements.namedItem('date') as HTMLInputElement).min = today();
  const message = () => buildMessage(cart.all().map((x) => { const { f, r, c, p, q } = resolve(x); return { label: lineLabel(f, r, c?.n ?? ''), ref: r.r, q, p: demo.on() ? null : p, note: x.note, unavailable: !!r.u }; }), {
    type: v('type') as Form['type'], nom: v('nom'), tel: formatPhone(v('tel')), email: v('email'), societe: v('societe'), matricule: matricule(v('matricule')).value, mode: v('mode') as Form['mode'], gouvernorat: v('gouvernorat'), ville: v('ville'), adresse: v('adresse'), date: v('date'), message: v('message'),
  }, { maquette: data.maquette === '1' });
  const prev = $('.preview', root)!, refresh = () => { toggles(); prev.textContent = message(); };
  form.addEventListener('input', refresh); form.addEventListener('change', refresh);
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!e.submitter) $<HTMLElement>('[data-send=site], [data-send=whatsapp]', root)!.click(); });
  let sent = false;
  const sync = () => { if (sent) return; if (!cart.all().length) { root.innerHTML = emptyCart(); return; } drawSum(); refresh(); };
  sync(); for (const ev of ['os:panier', 'os:demo-prix']) document.addEventListener(ev, sync);
  window.addEventListener('storage', sync); window.addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  const after = $('[data-after]', root)!;
  const entreprise = () => v('type') === 'entreprise', livre = () => v('mode') === 'livraison';
  const demande = (): Demande => ({
    type: 'commande', version: 1, maquette: data.maquette === '1',
    client: { type: v('type') as Client['type'], nom: v('nom'), telephone: formatPhone(v('tel')), email: texte(v('email')), societe: entreprise() ? texte(v('societe')) : null, matriculeFiscal: entreprise() ? texte(matricule(v('matricule')).value) : null },
    lignes: cart.all().map((x) => { const { f, r, c, p, q } = resolve(x); return { reference: r.r, produit: lineLabel(f, r, c?.n ?? ''), coloris: c?.n ?? null, quantite: q, note: texte(x.note ?? ''), prixAffiche: demo.on() ? null : p }; }),
    reception: { mode: v('mode') as Form['mode'], gouvernorat: livre() ? texte(v('gouvernorat')) : null, ville: livre() ? texte(v('ville')) : null, adresse: livre() ? texte(v('adresse')) : null, dateSouhaitee: texte(v('date')) },
    message: texte(v('message')), siteWeb: v('siteWeb'),
  });
  const cartp = $<HTMLElement>('.cartp', root)!, titre = $<HTMLElement>('main .lh')!;
  sendPanel(root, { cle: 'commande', demande, refuse,
    get: () => { if (!cart.all().length) { sync(); return null; } if (!check()) return null; refresh(); return { text: message(), subject: entreprise() ? `Demande de prix, ${v('societe')}` : `Demande de prix, ${v('nom')}` }; },
    demo: (d) => ecran(root, [cartp, titre], demoHtml(d)),
    recue: (reference) => { sent = true; const tel = formatPhone(v('tel')); cart.save([]); badges(); ecran(root, [cartp, titre], recueHtml(reference, tel)); },
    ouvert: () => { form.hidden = true; $('.cartp > aside', root)!.hidden = true; after.hidden = false; titre.hidden = true; $('h2', after)!.focus(); window.scrollTo({ top: 0 }); },
  });
  $('[data-yes]', after)!.addEventListener('click', () => { sent = true; cart.save([]); try { sessionStorage.removeItem('commande'); } catch { /* rien */ } after.innerHTML = `<h2>C’est transmis</h2><p>Vous trouverez votre message dans WhatsApp ou dans vos e-mails envoyés. Office Square vous répond pendant les heures d’ouverture, du lundi au samedi.</p><a class="btn" href="${page('/')}">Retour à l’accueil</a>`; badges(); say('Panier vidé'); });
  $('[data-back]', after)!.addEventListener('click', () => { after.hidden = true; titre.hidden = false; form.hidden = false; $('.cartp > aside', root)!.hidden = false; });
  void icon; void price;
}

const count = (v: string) => (v && !(+v > 0) ? 'Indiquez un nombre plus grand que zéro.' : '');
export function project(root: HTMLElement) {
  const form = $<HTMLFormElement>('form', root)!;
  keep(form, 'projet');
  const v = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | RadioNodeList | null)?.value ?? '').trim();
  const { check, refuse } = wireForm(form, { nom: need('Indiquez votre nom.'), tel: phoneError, email: (x) => emailError(x), postes: count, surface: count });
  const text = () => ['Bonjour Office Square,', '', 'Je souhaite présenter un projet d’aménagement.', '', `Type d’espace : ${v('espace')}`, v('postes') && `Nombre de postes : ${v('postes')}`, v('surface') && `Surface : ${v('surface')} m²`, v('ville') && `Ville : ${v('ville')}`, `Besoins : ${$$<HTMLInputElement>('input[name=besoin]:checked', form).map((i) => i.value).join(', ') || 'à définir ensemble'}`, v('message') && `\n${v('message')}`, '', `Contact : ${[v('nom'), v('societe'), formatPhone(v('tel')), v('email')].filter(Boolean).join(', ')}`, 'Je peux joindre un plan dans cette conversation.', data.maquette === '1' && '\n(Message préparé avec la maquette du nouveau site)'].filter((x) => x !== false && x !== '' || x === '').filter((x) => typeof x === 'string').join('\n').replace(/\n{3,}/g, '\n\n');
  const prev = $('.preview', root)!, refresh = () => (prev.textContent = text());
  form.addEventListener('input', refresh); form.addEventListener('submit', (e) => { e.preventDefault(); if (!e.submitter) $<HTMLElement>('[data-send=site], [data-send=whatsapp]', root)!.click(); }); refresh();
  const demande = (): Demande => ({
    type: 'projet', version: 1, maquette: data.maquette === '1',
    client: { type: v('societe') ? 'entreprise' : 'particulier', nom: v('nom'), telephone: formatPhone(v('tel')), email: texte(v('email')), societe: texte(v('societe')), matriculeFiscal: null },
    projet: { espace: v('espace'), besoins: $$<HTMLInputElement>('input[name=besoin]:checked', form).map((i) => i.value), postes: nombre(v('postes')), surface: nombre(v('surface')), ville: texte(v('ville')) },
    message: texte(v('message')), siteWeb: v('siteWeb'),
  });
  const cacher = [$<HTMLElement>('.finder', root) ?? form, $<HTMLElement>('main .lh')!];
  sendPanel(root, { cle: 'projet', demande, refuse,
    get: () => (check() ? { text: text(), subject: `Projet d’aménagement, ${v('societe') || v('nom')}` } : null),
    demo: (d) => ecran(root, cacher, demoHtml(d)),
    recue: (reference) => { const tel = formatPhone(v('tel')); form.reset(); ecran(root, cacher, recueHtml(reference, tel)); },
    ouvert: () => toast('Message prêt. Joignez votre plan, puis appuyez sur Envoyer.'),
  });
}
