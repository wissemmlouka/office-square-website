import { imagesOf, lineLabel, sameColour } from '../lib/logic';
import { $, $$, data, demo, esc, fam, isPack, openDialog, page, pic, price, priceText, productUrl, qtyHtml, refOf, toast, wireQty } from './core';
import { mountOptions } from './options';
import type { State } from './options';
import { addAndShow } from './shop';
import { WHY } from '../data/glossaire';

export function product(root: HTMLElement) {
  const f = fam(root.dataset.s!)!, q = new URLSearchParams(location.search), r0 = refOf(f, q.get('ref'));
  const st: State = { r: r0, c: sameColour(r0, q.get('coloris') ?? undefined) };
  let cur = 0;
  const stage = $('.stage', root)!, thumbs = $('.thumbs', root)!;
  const imgs = () => [...new Set([...imagesOf(st.r, st.c), ...f.v])];
  const label = () => lineLabel(f, st.r, st.c?.n ?? '');
  const show = (i: number) => {
    const l = imgs(); cur = Math.min(i, l.length - 1); const id = l[cur];
    stage.classList.toggle('scene', !isPack(id));
    stage.innerHTML = `${pic(id, `${label()}, vue ${cur + 1}`, '(min-width:1000px) 60vw, 100vw', { eager: true })}<button class="zoom" type="button" aria-label="Agrandir la photo"></button>${f.v.includes(id) && !imagesOf(st.r, st.c).includes(id) ? '<p class="cap">Photo d’ambiance de la gamme</p>' : ''}`;
    $$('button', thumbs).forEach((b, k) => b.setAttribute('aria-current', String(k === cur)));
  };
  const gallery = () => {
    const l = imgs();
    thumbs.hidden = l.length < 2;
    thumbs.innerHTML = l.map((id, i) => `<button type="button" aria-label="Photo ${i + 1} sur ${l.length}">${pic(id, '', '84px', { max: 480 })}</button>`).join('');
    show(0);
  };
  const text = () => {
    $('[data-pp]', root)!.innerHTML = price(st.r) == null ? 'Prix sur demande<small>Ajoutez au panier et envoyez votre liste : un conseiller confirme le prix avant tout engagement.</small>' : `${esc(priceText(st.r))}${demo.on() ? '<small>Montant fictif, pour l’aperçu uniquement.</small>' : ''}`;
    $$('[data-ref]', root).forEach((x) => (x.textContent = st.r.r));
    const dm = $('[data-dims]', root)!; dm.innerHTML = st.r.d ? esc(st.r.d) : `<a href="${wa(`Bonjour, pouvez-vous m’envoyer les dimensions de : ${label()} (réf. ${st.r.r}) ?`)}" rel="noopener">À demander sur WhatsApp</a>`;
    $('[data-specs]', root)!.innerHTML = st.r.s.map(([k, v]) => { const w = WHY.find(([re]) => re.test(`${k} ${v}`)); return `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}${w ? `<span class="why">${esc(w[1])}</span>` : ''}</td></tr>`; }).join('');
    $('[data-stock]', root)!.hidden = !st.r.u;
    $$<HTMLAnchorElement>('[data-ask]', root).forEach((a) => (a.href = wa(`Bonjour, j’ai une question sur : ${label()} (réf. ${st.r.r}).`)));
  };
  const wa = (t: string) => `https://wa.me/${data.wa}?text=${encodeURIComponent(t)}`;
  const url = () => { const u = productUrl(f, st.r, st.c); history.replaceState(null, '', new URL(u).search ? new URL(u).search : location.pathname); };
  $('[data-q]', root)!.innerHTML = qtyHtml(1, f.n);
  const qty = wireQty($('[data-q] .qty', root)!, () => {});
  let ids = '';
  const sync = () => { const now = imgs().join(); if (now !== ids) { ids = now; gallery(); } text(); };
  mountOptions($('[data-op]', root)!, f, st, () => { sync(); url(); }, 'p');
  sync();
  $$('[data-buy]', root).forEach((b) => b.addEventListener('click', () => addAndShow(f.s, st.r.r, st.c?.n ?? '', qty.get())));
  thumbs.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) show($$('button', thumbs).indexOf(b)); });
  let x0 = 0, y0 = 0;
  stage.addEventListener('touchstart', (e) => { x0 = e.touches.length > 1 ? NaN : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45 && Math.abs(d) > 1.5 * Math.abs(e.changedTouches[0].clientY - y0)) { const n = imgs().length; show((cur + (d < 0 ? 1 : n - 1)) % n); } }, { passive: true });
  stage.addEventListener('click', (e) => { if (!(e.target as Element).closest('.zoom')) return; $('#zoom .zs')!.innerHTML = pic(imgs()[cur], label(), '100vw', { eager: true }); openDialog('zoom'); });
  const bar = $('.sbar', root)!;
  new IntersectionObserver(([e]) => bar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('.buy [data-buy]', root)!);
  document.addEventListener('os:demo-prix', text);
  $('[data-share]', root)?.addEventListener('click', async () => { const u = location.href; try { if (navigator.share) await navigator.share({ title: f.n, url: u }); else { await navigator.clipboard.writeText(u); toast('Lien copié'); } } catch { /* partage annulé */ } });
  void page;
}
