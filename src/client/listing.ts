import { countFor, matchFamily, norm, sameColour } from '../lib/logic';
import type { CFamily, Ranges, Sel } from '../lib/logic';
import { COLOURS, LENGTHS } from '../data/categories';
import { $, $$, esc, fam, openDialog, price, productUrl, say, pic, icon, refOf } from './core';
import { imagesOf } from '../lib/logic';
import { cardHtml } from './card';
import { badges } from './shop';

const RANGES = LENGTHS as Ranges;
const STEP = 24;

export function listing(root: HTMLElement) {
  const list = $$('.card', root).map((c) => fam(c.dataset.s!)!), keys = $$('[data-facet]', root).map((x) => x.dataset.facet!).filter((k, i, a) => a.indexOf(k) === i);
  const grid = $('.grid', root)!, sort = $<HTMLSelectElement>('[data-sort]', root)!, on = $('.on', root)!, cnt = $('.cnt', root)!, more = $<HTMLButtonElement>('[data-moreb]', root)!, none = $('.none', root)!;
  const form = $('.filters', root)!, sheet = $<HTMLDialogElement>('#filtres')!;
  const names = new Map($$('[data-facet]', form).map((x) => [x.dataset.facet!, x.dataset.label!]));
  let sel: Sel = {}, n = STEP, order = 'choix';

  const readUrl = () => { const q = new URLSearchParams(location.search); sel = {}; for (const k of keys) { const v = q.getAll(k); if (v.length) sel[k] = v; } order = q.get('tri') ?? 'choix'; if (![...sort.options].some((o) => o.value === order)) order = 'choix'; n = Math.max(STEP, +(q.get('n') ?? STEP) || STEP); };
  const writeUrl = (push: boolean) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(sel)) v.forEach((x) => q.append(k, x)); if (order !== 'choix') q.set('tri', order); if (n > STEP) q.set('n', String(n)); const s = q.toString(); history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + (s ? '?' + s : '')); };
  const lens = (f: CFamily) => f.r.map((r) => (r.f.longueur as number) ?? 0).filter(Boolean), len = (f: CFamily) => Math.max(0, ...lens(f)), short = (f: CFamily) => Math.min(9999, ...lens(f));
  const sorted = (l: CFamily[]) => {
    const a = [...l];
    if (order === 'nom') a.sort((x, y) => norm(x.n).localeCompare(norm(y.n), 'fr', { numeric: true }));
    if (order === 'court') a.sort((x, y) => short(x) - short(y));
    if (order === 'long') a.sort((x, y) => len(y) - len(x));
    const p = (f: CFamily) => Math.min(...f.r.map((r) => price(r) ?? 1e9));
    if (order === 'prix') a.sort((x, y) => p(x) - p(y));
    return a;
  };
  const drawForms = () => {
    for (const box of [form, $('[data-sheet]', sheet)!]) $$<HTMLInputElement>('input', box).forEach((i) => {
      const k = i.name.replace(/^m-/, ''), c = countFor(list, sel, k, i.value, RANGES);
      i.checked = !!sel[k]?.includes(i.value); i.disabled = !c && !i.checked;
      i.closest('.fv')!.querySelector('.q')!.textContent = String(c);
      i.closest<HTMLElement>('.fv')!.hidden = countFor(list, {}, k, i.value, RANGES) === 0;
    });
  };
  const draw = (announce = false) => {
    const hits = sorted(list).map((f) => ({ f, r: matchFamily(f, sel, RANGES) })).filter((x) => x.r), shown = hits.slice(0, n), active = Object.values(sel).some((v) => v.length);
    grid.innerHTML = shown.map(({ f, r }) => { const col = sel.couleur?.length ? r!.c.find((c) => sel.couleur.includes(c.g)) : undefined; return cardHtml(f, { r: active ? r : undefined, c: col, sizes: '(min-width:1240px) 24vw, (min-width:700px) 33vw, 50vw' }); }).join('');
    cnt.textContent = `${hits.length} produit${hits.length > 1 ? 's' : ''}`;
    more.hidden = hits.length <= n; more.textContent = `Afficher ${Math.min(STEP, hits.length - n)} produits de plus (${Math.min(n, hits.length)} sur ${hits.length})`;
    on.innerHTML = Object.entries(sel).flatMap(([k, vs]) => vs.map((v) => `<button class="chip" type="button" data-k="${k}" data-v="${esc(v)}" aria-label="Retirer le filtre ${esc(names.get(k) ?? k)} ${esc(v)}">${esc(v === 'Oui' || /^(Avec|Sans|Réglable|Fixes?|\d)$/.test(v) ? `${names.get(k)} : ${v.toLowerCase()}` : v)}${icon('close')}</button>`)).join('') + (active ? '<button class="link" type="button" data-clear>Tout effacer</button>' : '');
    none.hidden = hits.length > 0;
    if (!hits.length) {
      const relax = Object.keys(sel).map((k) => ({ k, c: list.filter((f) => matchFamily(f, { ...sel, [k]: [] }, RANGES)).length })).sort((a, b) => b.c - a.c)[0];
      none.innerHTML = `<h2>Aucun produit ne réunit ces choix</h2><p>Le filtre « ${esc(names.get(relax.k) ?? relax.k)} » est le plus limitant.</p><button class="btn" type="button" data-relax="${relax.k}">Le retirer${relax.c ? ` (${relax.c} produit${relax.c > 1 ? 's' : ''})` : ''}</button>`;
    }
    $$('.fd', form).forEach((d) => { const c = sel[d.dataset.facet!]?.length ?? 0, b = $('[data-n]', d)!; b.hidden = !c; b.textContent = String(c); });
    const nsel = Object.values(sel).flat().length;
    $$('[data-nf]', root).forEach((x) => (x.textContent = nsel ? ` (${nsel})` : ''));
    $('[data-apply]', sheet)!.textContent = hits.length ? `Voir ${hits.length} produit${hits.length > 1 ? 's' : ''}` : 'Aucun produit';
    sort.value = order;
    drawForms(); badges();
    if (announce) say(`${hits.length} produit${hits.length > 1 ? 's' : ''}`);
  };
  const shut = () => $$<HTMLDetailsElement>('.fd[open]', form).forEach((d) => { d.open = false; });
  document.addEventListener('click', (e) => { if (!(e.target as Element).closest('.fd')) shut(); });
  form.addEventListener('keydown', (e) => { const d = $<HTMLDetailsElement>('.fd[open]', form); if (e.key === 'Escape' && d) { shut(); $('summary', d)!.focus(); } });
  const toggle = (k: string, v: string, yes: boolean) => { const s = new Set(sel[k]); if (yes) s.add(v); else s.delete(v); if (s.size) sel[k] = [...s]; else delete sel[k]; n = STEP; writeUrl(true); draw(true); };
  const clear = () => { sel = {}; n = STEP; writeUrl(true); draw(true); };
  root.addEventListener('change', (e) => { const i = e.target as HTMLInputElement; if (i.matches('.fv input')) toggle(i.name.replace(/^m-/, ''), i.value, i.checked); });
  sort.addEventListener('change', () => { order = sort.value; writeUrl(true); draw(true); });
  root.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-k],[data-clear],[data-relax],[data-fopen],[data-apply]');
    if (!t) return;
    if (t.dataset.k) { toggle(t.dataset.k, t.dataset.v!, false); ($('.on button', root) ?? sort).focus(); }
    else if (t.dataset.clear !== undefined) { clear(); if (!sheet.open) sort.focus(); }
    else if (t.dataset.relax) { delete sel[t.dataset.relax]; writeUrl(true); draw(true); sort.focus(); }
    else if (t.dataset.fopen !== undefined) openDialog('filtres');
    else sheet.close();
  });
  more.addEventListener('click', () => { const i = n; n += STEP; writeUrl(false); draw(); $$('.card h3 a', grid)[i]?.focus({ preventScroll: true }); });
  window.addEventListener('popstate', () => { readUrl(); draw(); });
  document.addEventListener('os:demo-prix', () => { prixOpt(); draw(); });
  const prixOpt = () => { const ok = list.filter((f) => f.r.some((r) => price(r) != null)).length >= list.length * 0.8; let o = $<HTMLOptionElement>('option[value=prix]', sort); if (ok && !o) { o = new Option('Prix croissant', 'prix'); sort.add(o); } if (!ok && o) { o.remove(); if (order === 'prix') { order = 'choix'; writeUrl(false); } } };
  prixOpt(); readUrl();
  if (location.search) draw(); else { drawForms(); more.hidden = list.length <= n; if (list.length > n) draw(); }
}
export { COLOURS, sameColour, imagesOf, productUrl, pic, refOf };
