import { imagesOf, lineLabel, parseDims, sameColour } from '../lib/logic';
import { $, $$, OS, data, demo, esc, fam, isPack, openDialog, pic, price, priceText, productUrl, qtyHtml, refOf, say, toast, wireQty } from './core';
import { mountOptions } from './options';
import type { State } from './options';
import { addAndShow } from './shop';
import { WHY } from '../data/glossaire';
import { place3d, vignette, vue3d, webgl } from './trois';
import type { Vue } from './3d/vue';

/** Réglages montrés sur le modèle 3D des sièges. */
const REGLAGES: Record<string, [string, string][]> = {
  rhea: [['hauteur', 'Hauteur'], ['bras', 'Accoudoirs'], ['lombaires', 'Lombaires'], ['dossier', 'Inclinaison']],
  'rhea-tete': [['hauteur', 'Hauteur'], ['bras', 'Accoudoirs'], ['lombaires', 'Lombaires'], ['dossier', 'Inclinaison'], ['tete', 'Appui-tête']],
  seagull: [['hauteur', 'Hauteur'], ['dossier', 'Inclinaison']],
  'dress-roulettes': [['hauteur', 'Hauteur']],
};

export function product(root: HTMLElement) {
  const f = fam(root.dataset.s!)!, q = new URLSearchParams(location.search), r0 = refOf(f, q.get('ref'));
  const st: State = { r: r0, c: sameColour(r0, q.get('coloris') ?? undefined) };
  let cur = 0;
  const stage = $('.stage', root)!, thumbs = $('.thumbs', root)!;
  const imgs = () => [...new Set([...imagesOf(st.r, st.c), ...f.v])];
  const label = () => lineLabel(f, st.r, st.c?.n ?? '');
  const show = (i: number) => {
    const l = imgs(); cur = Math.min(i, l.length - 1); const id = l[cur], pack = isPack(id);
    stage.classList.toggle('scene', !pack);
    stage.innerHTML = `${pic(id, `${label()}, vue ${cur + 1}`, '(min-width:1000px) 60vw, 100vw', { eager: true })}<button class="zoom" type="button" aria-label="Agrandir la photo"></button>${f.v.includes(id) && !imagesOf(st.r, st.c).includes(id) ? '<p class="cap verre">Photo d’ambiance de la gamme</p>' : ''}`;
    $$('button', thumbs).forEach((b, k) => b.setAttribute('aria-current', String(k === cur)));
  };
  const gallery = () => {
    const l = imgs();
    thumbs.hidden = l.length < 2;
    thumbs.innerHTML = l.map((id, i) => `<button type="button"${isPack(id) ? ' class="pk"' : ''} aria-label="Photo ${i + 1} sur ${l.length}">${pic(id, '', '84px', { max: 480 })}</button>`).join('');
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
  const url = () => { const s = new URL(productUrl(f, st.r, st.c)).search; history.replaceState(null, '', (s || location.pathname) + (in3d ? '#3d' : '')); };

  // ————— Vue 3D —————
  const vue = webgl() ? $('[data-vue3]', root) : null, tabs = $$('[data-vue]', root), regl = $('[data-regl]', root);
  let v: Vue | null = null, opening: Promise<void> | null = null, in3d = false, shown = '';
  /** Traits de cote autour du modèle, avec les dimensions du catalogue. */
  const cotes = () => {
    const svg = vue && $('.cotes', vue); if (!svg || !v) return;
    const dims = st.r.d ?? '', d = parseDims(dims), H = /H (\d+)/.exec(dims)?.[1], round = dims.startsWith('Ø'), { x0, x1, z0, z1, h } = v.boite, e = .09;
    // Chaque trait va du côté le plus proche de l'œil, et la hauteur au coin le plus à gauche : les étiquettes ne se croisent pas en tournant.
    const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, bas = (x: number, z: number) => v!.projette(x, 0, z)[1];
    const z = bas(xm, z1) >= bas(xm, z0) ? z1 + e : z0 - e, x = bas(x1, zm) >= bas(x0, zm) ? x1 + e : x0 - e;
    const seg: [string, number[], number[]][] = [];
    if (d) seg.push([`${round ? 'Ø ' : ''}${d[0]} cm`, [x0, 0, z], [x1, 0, z]]);
    if (d && !round) seg.push([`${d[1]} cm`, [x, 0, z1], [x, 0, z0]]);
    if (H) { const [cx, cz] = [[x0 - e, z0 - e], [x0 - e, z1 + e], [x1 + e, z0 - e], [x1 + e, z1 + e]].sort((m, n) => v!.projette(m[0], 0, m[1])[0] - v!.projette(n[0], 0, n[1])[0])[0]; seg.push([`${H} cm`, [cx, 0, cz], [cx, h, cz]]); }
    // Un trait vu de bout ne se lit plus : il attend que l'on tourne.
    const long = (m: number[], n: number[]) => { const p = v!.projette(m[0], m[1], m[2]), q = v!.projette(n[0], n[1], n[2]); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 48; };
    svg.innerHTML = seg.filter(([, m, n]) => long(m, n)).map(([t, a, b]) => {
      const [ax, ay] = v!.projette(a[0], a[1], a[2]), [bx, by] = v!.projette(b[0], b[1], b[2]), mx = (ax + bx) / 2, my = (ay + by) / 2, w = t.length * 7.6 + 18;
      return `<path d="M${ax} ${ay}L${bx} ${by}"/><circle cx="${ax}" cy="${ay}" r="3"/><circle cx="${bx}" cy="${by}" r="3"/><rect x="${mx - w / 2}" y="${my - 14}" width="${w}" height="28" rx="14"/><text x="${mx}" y="${my + 5}">${t}</text>`;
    }).join('');
  };
  const reglages = () => {
    const l = REGLAGES[st.r.m ?? ''] ?? [];
    regl!.innerHTML = `${l.length ? `<div class="curs">${l.map(([k, t]) => `<label><span>${t}</span><input type="range" min="${k === 'dossier' ? 0 : -100}" max="100" step="5" value="${Math.round((v?.get(k) ?? 0) * 100)}" data-regle="${k}"></label>`).join('')}</div>` : ''}<p class="small mute">Modèle 3D indicatif, réalisé d’après les photos${st.r.d ? ' et les dimensions du catalogue' : ''}. ${l.length ? 'Les mouvements sont montrés pour l’exemple.' : 'Les objets de décor ne sont pas compris.'}</p>`;
  };
  const draw3d = async () => {
    const p = place3d(st.r, st.c); if (!p || !vue) return;
    const key = JSON.stringify(p); if (key === shown && v) return;
    shown = key;
    if (!v) $<HTMLImageElement>('.poster', vue)!.src = vignette(p.id, 900);
    reglages(); $('[data-cotes]', vue)!.hidden = !parseDims(st.r.d) || f.c === 'sieges';
    if (!v) await (opening ??= vue3d($('[data-v3d]', vue)!, { label: `${label()}, vue en 3D.`, angle: 32, marge: 1.3, entree: true, onmove: cotes }).then((x) => { v = x; }));
    if (!v) { $('[data-astuce]', vue)!.textContent = 'La vue 3D ne s’ouvre pas sur cet appareil.'; $('.outils', vue)!.hidden = true; regl!.hidden = true; opening = null; shown = ''; return; }
    try { await v.show([place3d(st.r, st.c) ?? p]); cotes(); } catch { shown = ''; go(false); toast('La vue 3D n’a pas pu se charger. Vérifiez la connexion, puis réessayez.'); }
  };
  const go = (on: boolean) => {
    if (!vue) return;
    in3d = on && !!st.r.m;
    vue.hidden = !in3d; stage.hidden = in3d; regl!.hidden = !in3d; thumbs.classList.toggle('off', in3d);
    tabs.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.vue === '3d') === in3d)));
    if (in3d) void draw3d();
  };
  tabs.forEach((b) => b.addEventListener('click', () => { go(b.dataset.vue === '3d'); url(); say(in3d ? 'Vue 3D' : 'Photos'); }));
  regl?.addEventListener('input', (e) => { const i = e.target as HTMLInputElement; if (i.dataset.regle) v?.set(i.dataset.regle, +i.value / 100, 160); });
  vue?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-zoom],[data-cotes]'); if (!b) return;
    if (b.dataset.zoom) { v?.zoome(+b.dataset.zoom); return; }
    const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on));
    $('.cotes', vue)!.toggleAttribute('hidden', !on); cotes(); if (on) say(`Dimensions : ${st.r.d}`);
  });

  $('[data-q]', root)!.innerHTML = qtyHtml(1, f.n);
  const qty = wireQty($('[data-q] .qty', root)!, () => {});
  let ids = '';
  const sync = () => {
    const now = imgs().join(); if (now !== ids) { ids = now; gallery(); }
    text();
    const b3 = $('.bascule', root); if (b3) b3.hidden = !vue || !st.r.m;
    if (vue) { if (in3d) { if (st.r.m) void draw3d(); else go(false); } }
  };
  mountOptions($('[data-op]', root)!, f, st, () => { sync(); url(); }, 'p');
  sync();
  if (location.hash === '#3d') go(true);
  $$('[data-buy]', root).forEach((b) => b.addEventListener('click', () => addAndShow(f.s, st.r.r, st.c?.n ?? '', qty.get())));
  thumbs.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (!b) return; if (in3d) { go(false); url(); } show($$('button', thumbs).indexOf(b)); });
  let x0 = 0, y0 = 0;
  stage.addEventListener('touchstart', (e) => { x0 = e.touches.length > 1 ? NaN : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45 && Math.abs(d) > 1.5 * Math.abs(e.changedTouches[0].clientY - y0)) { const n = imgs().length; show((cur + (d < 0 ? 1 : n - 1)) % n); } }, { passive: true });
  stage.addEventListener('click', (e) => { if (!(e.target as Element).closest('.zoom')) return; $('#zoom .zs')!.innerHTML = pic(imgs()[cur], label(), '100vw', { eager: true }); openDialog('zoom'); });
  const bar = $('.sbar', root)!;
  new IntersectionObserver(([e]) => { const on = !e.isIntersecting && e.boundingClientRect.top < 0; bar.classList.toggle('show', on); document.body.classList.toggle('achat', on); }).observe($('.buy [data-buy]', root)!);
  document.addEventListener('os:demo-prix', text);
  $('[data-share]', root)?.addEventListener('click', async () => { const u = location.href; try { if (navigator.share) await navigator.share({ title: f.n, url: u }); else { await navigator.clipboard.writeText(u); toast('Lien copié'); } } catch { /* partage annulé */ } });
}
