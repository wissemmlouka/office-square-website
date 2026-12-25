import type { CColour, CFamily, CRef } from '../lib/logic';
import { imagesOf } from '../lib/logic';
import { compare, esc, familyPrice, favs, icon, isPack, pic, productUrl } from './core';

const LISTED = new Set(['sieges', 'lounge', 'cabine']);
export function cardHtml(f: CFamily, o: { r?: CRef; c?: CColour; sizes?: string; why?: string } = {}) {
  const r = o.r ?? f.r[0], id = imagesOf(r, o.c)[0];
  const two = isPack(id) ? [...f.v, ...imagesOf(r, o.c).slice(1)][0] : undefined;
  const cols = new Map(f.r.flatMap((x) => x.c.map((c) => [c.n, c.h] as const)));
  const sizes = o.sizes ?? '(min-width:1000px) 25vw, (min-width:700px) 33vw, 50vw';
  return `<article class="card" data-s="${f.s}"><div class="im${isPack(id) ? ' pk' : ''}" data-hote>${pic(id, '', sizes, { max: 1000 })}${two ? pic(two, '', sizes, { cls: 'two', max: 1000 }) : ''}${f.y || f.r.some((x) => x.m) ? `<span class="d3s">${f.r.some((x) => x.m) ? `<button class="d3" type="button" data-tourner="${f.s}" aria-pressed="false">${icon('turn')}<span class="lg">Faites-la tourner</span><span class="ct">3D</span><span class="ph2">Photo</span><span class="vh"> : ${esc(f.n)}</span></button>` : ''}${f.y ? `<span class="d3">${icon('film')}Vidéo</span>` : ''}</span>` : ''}</div>
<button class="cmp" type="button" data-cmp="${f.s}" aria-pressed="${compare.has(f.s)}" aria-label="Comparer ${esc(f.n)}">${icon('compare')}</button>
<button class="fav" type="button" data-fav="${f.s}" aria-pressed="${favs.has(f.s)}" aria-label="Ajouter ${esc(f.n)} aux favoris">${icon('heart')}</button>
<div class="in"><h3><a href="${productUrl(f, r, o.c)}">${esc(f.n)}</a></h3><p class="ty">${esc(LISTED.has(f.c) ? f.l.replace(/\.$/, '') : r.d ?? f.t)}</p>
${cols.size ? `<p class="sw">${[...cols.values()].slice(0, 5).map((h) => `<span class="dot" style="background:${h}"></span>`).join('')}<span>${cols.size > 1 ? `${cols.size} coloris` : esc([...cols.keys()][0])}</span></p>` : ''}
${o.why ? `<p class="why">${esc(o.why)}</p>` : ''}
<div class="ft"><span data-price="${f.s}">${familyPrice(f)}</span><button class="add" type="button" data-add="${f.s}" data-r="${esc(r.r)}" data-c="${esc(o.c?.n ?? '')}" aria-label="Ajouter ${esc(f.n)} au panier">${icon('plus')}</button></div></div></article>`;
}
