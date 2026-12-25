import { matchFamily, lineLabel, search, totals, money, sameColour, imagesOf } from '../lib/logic';
import type { Line } from '../lib/logic';
import { $, $$, cart, compare, data, demo, esc, fam, families, familyPrice, favs, icon, keyOf, openDialog, optText, page, pic, price, priceText, productUrl, qtyHtml, refOf, resolve, say, toast, wireQty } from './core';
import { mountOptions } from './options';
import type { State } from './options';

// ————— Compteurs et états des boutons —————
export function badges() {
  const set = (s: string, n: number) => $$(s).forEach((el) => { el.hidden = !n; el.textContent = String(n); });
  set('[data-ncart]', cart.count()); set('[data-nfav]', favs.all().length);
  $$('.head [data-open="cart"]').forEach((a) => a.setAttribute('aria-label', `Panier, ${cart.count()} article${cart.count() > 1 ? 's' : ''}`));
  $$('[data-fav]').forEach((b) => { const on = favs.has(b.dataset.fav!); b.setAttribute('aria-pressed', String(on)); });
  $$('[data-cmp]').forEach((b) => b.setAttribute('aria-pressed', String(compare.has(b.dataset.cmp!))));
}
export function prices() {
  $$('[data-price]').forEach((el) => { const f = fam(el.dataset.price!); if (f) el.textContent = familyPrice(f); });
  $$('[data-demo]').forEach((b) => { b.setAttribute('aria-pressed', String(demo.on())); b.textContent = demo.on() ? 'Masquer les prix d’exemple' : 'Prix d’exemple'; });
}

// ————— Panier latéral —————
export function lineHtml(l: Line, big: boolean) {
  const { f, r, c, img, p, q } = resolve(l);
  const label = lineLabel(f, r, c?.n ?? '');
  return `<li class="ln" data-k="${esc(keyOf(l))}"><a href="${productUrl(f, r, c)}" tabindex="-1" aria-hidden="true">${pic(img, '', big ? '132px' : '84px', { max: 640 })}</a><div class="tx"><a href="${productUrl(f, r, c)}">${esc(f.n)}</a><p class="small mute">${esc(optText(r, c) || (f.c === 'sieges' ? f.t : r.d ?? f.t))}</p>${big ? `<p class="small mute">Réf. ${esc(r.r)}</p>` : ''}
<div class="act">${qtyHtml(q, label)}<button class="link" type="button" data-rm aria-label="Retirer ${esc(label)}">Retirer</button><span class="pr">${pricePart(p, q, big)}</span></div>
${big ? `<details${l.note ? ' open' : ''}><summary class="link small">Ajouter une note</summary><textarea aria-label="Note pour ${esc(label)}" maxlength="300" data-note placeholder="Tissu, étage, version…">${esc(l.note ?? '')}</textarea></details>` : ''}</div></li>`;
}
const pricePart = (p: number | null, q: number, big: boolean) => (p == null ? (big ? 'Prix sur demande' : '') : money(p * q) + (demo.on() ? ' (exemple)' : ''));
export function wireLines(root: HTMLElement) {
  $$('.ln', root).forEach((li) => {
    const k = li.dataset.k!;
    wireQty($('.qty', li)!, (q) => cart.set(k, q));
    $('[data-rm]', li)!.addEventListener('click', () => {
      const gone = cart.remove(k);
      ($('.ln [data-rm]', root) ?? $('a, button', root))?.focus();
      if (gone) toast('Article retiré', { label: 'Annuler', run: () => cart.restore(gone) });
    });
    $<HTMLTextAreaElement>('[data-note]', li)?.addEventListener('input', (e) => cart.note(k, (e.target as HTMLTextAreaElement).value));
  });
}
/** Met la liste à jour sans la reconstruire quand seules les quantités changent : un clic en cours n'est jamais perdu. */
export function syncLines(root: HTMLElement, redraw: () => void, big: boolean) {
  const l = cart.all(), li = $$('.ln', root);
  if (!l.length || li.length !== l.length || li.some((x, i) => x.dataset.k !== keyOf(l[i]))) return redraw();
  li.forEach((x, i) => {
    const { p, q } = resolve(l[i]), input = $<HTMLInputElement>('.qty input', x)!;
    if (+input.value !== q) input.value = String(q);
    $<HTMLButtonElement>('[data-d="-1"]', x)!.disabled = q <= 1; $('.pr', x)!.textContent = pricePart(p, q, big);
  });
  $$('[data-tot]').forEach((x) => (x.innerHTML = sumHtml())); $$('[data-cta]').forEach((x) => (x.textContent = cta()));
}
export const sumHtml = () => {
  const t = totals(cart.all().map((l) => { const x = resolve(l); return { q: x.q, p: x.p }; }));
  const ex = demo.on() ? ' (exemple)' : '';
  return `<dl><div><dt>Articles</dt><dd>${t.items}</dd></div>${t.priced ? `<div><dt>${t.toPrice ? 'Sous-total des articles avec prix' : 'Sous-total'}</dt><dd>${money(t.sum)}${ex}</dd></div>` : ''}${t.toPrice ? `<div><dt>${t.priced ? 'Articles à chiffrer' : 'Prix'}</dt><dd>${t.priced ? t.toPrice : 'Confirmé par un conseiller'}</dd></div>` : ''}<div><dt>Livraison</dt><dd>À confirmer</dd></div></dl>`;
};
export function drawCart() {
  const root = $('[data-cart]')!, foot = $('[data-cartf]')!, l = cart.all();
  if (!l.length) {
    root.innerHTML = `<p style="padding:20px 0">Votre panier est vide.</p><p class="lg">Par où commencer ?</p><div class="chips"><a class="chip" href="${page('/sieges/travail/')}">Sièges de travail</a><a class="chip" href="${page('/bureaux/')}">Bureaux</a><a class="chip" href="${page('/tables-de-reunion/')}">Tables de réunion</a><a class="chip" href="${page('/trouver-mon-siege/')}">Trouver mon siège</a></div>`;
    foot.hidden = true; return;
  }
  foot.hidden = false;
  root.innerHTML = `<ul class="lines side-lines" style="gap:24px;padding-top:8px">${l.map((x) => lineHtml(x, false)).join('')}</ul>`;
  foot.innerHTML = `<div data-tot>${sumHtml()}</div><a class="btn full" href="${page('/commande/')}" data-cta>${cta()}</a><a class="btn line full" href="${page('/panier/')}">Voir le panier</a>`;
  wireLines(root);
}
export const cta = () => (cart.all().every((l) => resolve(l).p != null) ? 'Commander' : 'Demander mon prix');

// ————— Ajout rapide —————
export function addAndShow(s: string, r: string, c: string, q: number) {
  cart.add([{ s, r, c, q }]); $<HTMLDialogElement>('#quick')?.close(); drawCart(); openDialog('cart');
  say(`${fam(s)!.n} ajouté au panier`);
}
function quick(s: string, ref?: string, colour?: string) {
  const f = fam(s)!, r0 = refOf(f, ref);
  if (f.r.length === 1 && r0.c.length < 2) return addAndShow(s, r0.r, r0.c[0]?.n ?? '', 1);
  const st: State = { r: r0, c: sameColour(r0, colour) };
  $('[data-qt]')!.textContent = f.n;
  const root = $('[data-quick]')!;
  root.innerHTML = '<div data-im style="max-width:230px;margin:0 auto 14px"></div><div data-op style="display:grid;gap:20px"></div>';
  const im = $('[data-im]', root)!;
  const show = () => { im.innerHTML = pic(imagesOf(st.r, st.c)[0], '', '300px', { max: 960, eager: true }); $('[data-qp]')!.textContent = priceText(st.r); $<HTMLAnchorElement>('[data-full]')!.href = productUrl(f, st.r, st.c); };
  const foot = $('[data-quickf]')!;
  foot.innerHTML = `<p class="price" data-qp></p><div class="row" style="grid-template-columns:auto 1fr">${qtyHtml(1, f.n)}<button class="btn" type="button" data-go>Ajouter au panier</button></div><a class="link" data-full href="${productUrl(f)}">Voir la fiche complète</a>`;
  const q = wireQty($('.qty', foot)!, () => {});
  mountOptions($('[data-op]', root)!, f, st, show, 'q');
  $('[data-go]', foot)!.addEventListener('click', () => addAndShow(f.s, st.r.r, st.c?.n ?? '', q.get()));
  show(); openDialog('quick');
}

// ————— Comparer —————
export function compareBar() {
  $('.cmpbar')?.remove();
  const l = compare.all();
  if (!l.length || !['liste', 'recherche', 'favoris', 'finder'].includes(data.page!)) return;
  const el = document.createElement('div');
  el.className = 'cmpbar'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Comparaison');
  el.innerHTML = `<span>${l.length === 1 ? '1 produit à comparer' : `${l.length} produits à comparer`}</span>${l.length > 1 ? `<a class="btn" href="${page('/comparer/')}">Comparer</a>` : ''}<button type="button" class="x" aria-label="Vider la comparaison">${icon('close')}</button>`;
  $('.x', el)!.addEventListener('click', () => compare.clear());
  document.body.append(el);
}

// ————— Recherche —————
const POP: [string, string][] = [['Sièges avec appui-tête', '/sieges/travail/?tete=Avec'], ['Bureaux 4 places', '/bureaux/partages/?places=4'], ['Tables de 360 cm', '/tables-de-reunion/?longueur=320 à 380 cm'], ['Chaises pliantes', '/sieges/formation/?pliante=Oui'], ['Caissons', '/rangements/?genre=Caisson']];
export const link = (p: string) => { const [a, q] = p.split('?'); return page(a, q ? '?' + q.split('&').map((x) => x.split('=').map(encodeURIComponent).join('=')).join('&') : ''); };
export function wireSearch() {
  const d = $<HTMLDialogElement>('#find')!, input = $<HTMLInputElement>('input', d)!, out = $('[data-results]', d)!, status = $('[data-rstatus]', d)!;
  const draw = () => {
    const q = input.value.trim();
    if (!q) { out.innerHTML = `<p class="lg">Souvent cherché</p><div class="chips">${POP.map(([t, h]) => `<a class="chip" href="${link(h)}">${t}</a>`).join('')}</div>`; status.textContent = ''; return; }
    const hits = search(families, q);
    status.textContent = hits.length ? `${hits.length} résultat${hits.length > 1 ? 's' : ''}` : 'Aucun résultat';
    out.innerHTML = hits.length
      ? `<div class="sugg">${hits.slice(0, 9).map(({ f, r }) => `<a href="${productUrl(f, r)}">${pic(imagesOf(r ?? f.r[0], (r ?? f.r[0]).c[0])[0], '', '76px', { max: 320, eager: true })}<span><b>${esc(f.n)}</b><span class="small mute">${esc(r ? `Réf. ${r.r}` : f.t)}</span></span></a>`).join('')}</div>${hits.length > 9 ? `<a class="btn line" style="margin-top:20px" href="${page('/recherche/', '?q=' + encodeURIComponent(q))}">Voir les ${hits.length} résultats</a>` : ''}`
      : `<p style="padding-bottom:14px">Rien pour « ${esc(q)} ». Essayez un nom de modèle, un usage ou une dimension.</p><div class="chips"><a class="chip" href="${page('/sieges/')}">Tous les sièges</a><a class="chip" href="${page('/bureaux/')}">Tous les bureaux</a><a class="chip" href="https://wa.me/${data.wa}?text=${encodeURIComponent(`Bonjour, je cherche : ${q}`)}" rel="noopener">Demander sur WhatsApp</a></div>`;
  };
  input.addEventListener('input', draw);
  $('form', d)!.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim()) location.href = page('/recherche/', '?q=' + encodeURIComponent(input.value.trim())); });
  return { open() { openDialog('find'); draw(); input.focus(); input.select(); } };
}

export function wireShop() {
  const find = wireSearch();
  document.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-open],[data-add],[data-fav],[data-cmp],[data-demo],[data-more]');
    if (!t) return;
    if (t.dataset.open) {
      if ((e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
      e.preventDefault();
      if (t.dataset.open === 'find') find.open(); else { if (t.dataset.open === 'cart') drawCart(); openDialog(t.dataset.open); }
    } else if (t.dataset.add) quick(t.dataset.add, t.dataset.r, t.dataset.c);
    else if (t.dataset.fav) { favs.toggle(t.dataset.fav); say(favs.has(t.dataset.fav) ? 'Ajouté aux favoris' : 'Retiré des favoris'); }
    else if (t.dataset.cmp) {
      const f = fam(t.dataset.cmp)!, other = compare.all().map((s) => fam(s)!).find((x) => x.c !== f.c);
      if (!compare.has(f.s) && other) { compare.clear(); compare.toggle(f.s); toast('Nouvelle comparaison : on compare des produits du même rayon.'); } else if (!compare.toggle(f.s)) toast('Quatre produits au maximum. Retirez-en un pour continuer.');
      else if (data.page === 'produit' || data.page === 'accueil') toast(compare.has(f.s) ? `${f.n} ajouté à la comparaison` : `${f.n} retiré de la comparaison`, compare.all().length > 1 ? { label: 'Comparer', run: () => { location.href = page('/comparer/'); } } : undefined);
    } else if (t.dataset.demo !== undefined) { demo.set(!demo.on()); toast(demo.on() ? 'Aperçu : tous les prix affichés sont fictifs, à 1 000 DT.' : 'Les prix sont de nouveau sur demande.'); } else if (t.dataset.more !== undefined) { const on = t.getAttribute('aria-expanded') !== 'true'; $$('[data-more]').forEach((b) => b.setAttribute('aria-expanded', 'false')); t.setAttribute('aria-expanded', String(on)); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $$('[data-more]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((e.target as Element).tagName) && !$('dialog[open]')) { e.preventDefault(); find.open(); }
  });
  document.addEventListener('focusin', (e) => { if (!(e.target as Element).closest?.('.nav')) $$('[data-more]').forEach((b) => b.setAttribute('aria-expanded', 'false')); });
  for (const ev of ['panier', 'favoris', 'comparer']) document.addEventListener('os:' + ev, badges);
  const drawer = () => { if ($<HTMLDialogElement>('#cart')?.open) syncLines($('[data-cart]')!, drawCart, false); };
  for (const ev of ['os:panier', 'os:demo-prix']) document.addEventListener(ev, drawer);
  document.addEventListener('os:comparer', compareBar);
  document.addEventListener('os:demo-prix', () => { prices(); badges(); });
  window.addEventListener('storage', () => { badges(); compareBar(); prices(); drawer(); });
  window.addEventListener('pageshow', () => { badges(); compareBar(); prices(); });
}
export { matchFamily, sameColour, price };
