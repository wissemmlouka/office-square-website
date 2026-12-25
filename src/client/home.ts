import { imagesOf, matchFamily, parseDims, tablesFor } from '../lib/logic';
import type { Sel, TableFit } from '../lib/logic';
import { $, $$, cart, esc, fam, families, link2, openDialog, pic, productUrl, refOf, say } from './core';
import { cardHtml } from './card';
import { badges, drawCart } from './shop';

/** « Combien de postes ? » : un plateau partagé, un siège et un caisson par personne, avec de vraies références. */
export function composer(root: HTMLElement) {
  const st = { n: 4, chair: 'rhea', box: true };
  const desk = fam('poste-h0')!, box = fam('caisson-h0')!;
  const draw = () => {
    const d = desk.r.find((r) => r.o.Places === `${st.n} places`)!, ch = fam(st.chair)!, r = ch.r[0], id = imagesOf(r, r.c[0])[0];
    $('[data-desk]', root)!.innerHTML = pic(d.i[0], `Bureau partagé ${st.n} places`, '(min-width:1000px) 56vw, 100vw', { max: 960 });
    $('.seats', root)!.innerHTML = Array.from({ length: st.n }, () => pic(id, '', '122px', { max: 320 })).join('');
    $('.bill', root)!.innerHTML = `<li><b>1</b><span>Bureau partagé ${st.n} places, ${esc(d.d!)}</span></li><li><b>${st.n}</b><span>${esc(ch.n)}, ${esc(ch.t.toLowerCase())}, ${esc(r.c[0].n.toLowerCase())}</span></li>${st.box ? `<li><b>${st.n}</b><span>Caisson assise H0, avec verrouillage</span></li>` : ''}`;
    $('[data-go]', root)!.textContent = `Ajouter ces ${st.n} postes au panier`;
  };
  root.addEventListener('change', (e) => { const i = e.target as HTMLInputElement; if (i.name === 'cn') st.n = +i.value; if (i.name === 'cs') st.chair = i.value; if (i.name === 'cb') st.box = i.checked; draw(); });
  $('[data-go]', root)!.addEventListener('click', () => {
    const d = desk.r.find((r) => r.o.Places === `${st.n} places`)!, ch = fam(st.chair)!;
    cart.add([{ s: desk.s, r: d.r, c: '', q: 1 }, { s: ch.s, r: ch.r[0].r, c: ch.r[0].c[0].n, q: st.n }, ...(st.box ? [{ s: box.s, r: box.r[0].r, c: '', q: st.n }] : [])]);
    drawCart(); openDialog('cart'); say(`${st.n} postes ajoutés au panier`);
  });
}

const TOG: Record<string, Sel> = { tete: { tete: ['Avec'] }, bras: { bras: ['4D'] }, lomb: { lomb: ['Réglable'] }, coulisse: { coulisse: ['Oui'] }, claire: { struct: ['Claire'] } };
export function settings(root: HTMLElement) {
  const chairs = families.filter((f) => f.c === 'sieges' && f.b[0] === 'travail');
  const draw = () => {
    const sel: Sel = Object.assign({}, ...$$<HTMLInputElement>('input:checked', root).map((i) => TOG[i.value]));
    const hits = chairs.map((f) => ({ f, r: matchFamily(f, sel, []) })).filter((x) => x.r);
    $('.rail', root)!.innerHTML = hits.slice(0, 4).map(({ f, r }) => cardHtml(f, { r })).join('');
    const a = $<HTMLAnchorElement>('[data-all]', root)!;
    a.textContent = hits.length === 1 ? 'Voir ce siège dans le catalogue' : `Voir les ${hits.length} sièges`;
    a.href = link2('/sieges/travail/', sel); badges(); say(`${hits.length} sièges`);
  };
  root.addEventListener('change', draw);
}

export function room(root: HTMLElement) {
  const tables: (TableFit & { f: string })[] = families.filter((f) => f.c === 'tables').flatMap((f) => f.r.map((r) => { const d = parseDims(r.d); return d ? { s: f.s, f: f.n, n: f.n, r: r.r, L: d[0], W: d[1], round: d[0] === d[1] && /Ø|ronde/i.test((r.d ?? '') + f.t) } : null; }).filter((x): x is TableFit & { f: string } => !!x));
  const inL = $<HTMLInputElement>('[name=sl]', root)!, inW = $<HTMLInputElement>('[name=sw]', root)!, svg = $('[data-plan]', root)!, out = $('[data-found]', root)!;
  const P = 90, m = (v: number) => (v / 100).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m';
  const draw = () => {
    const L = +inL.value, W = +inW.value, fit = tablesFor(tables, L, W, P), t = fit[0];
    $('[data-ol]', root)!.textContent = m(L); $('[data-ow]', root)!.textContent = m(W);
    const a = Math.max(L, W), b = Math.min(L, W), wall = 14, pad = 60;
    let s = `<rect x="${-wall / 2}" y="${-wall / 2}" width="${a + wall}" height="${b + wall}" fill="#fff" stroke="#010005" stroke-width="${wall}"/><path d="M${a - 130} ${b + wall / 2}h90" stroke="#fff" stroke-width="${wall + 4}"/>`;
    if (t) {
      const x = (a - t.L) / 2, y = (b - t.W) / 2, seat = (cx: number, cy: number) => `<rect x="${cx - 22}" y="${cy - 22}" width="44" height="44" fill="#a9c7c6"/>`;
      if (t.L <= 120) s += seat(a / 2, y - 28) + seat(a / 2, y + t.W + 28) + seat(x - 28, b / 2) + seat(x + t.L + 28, b / 2);
      else { const k = Math.floor(t.L / 72), st = t.L / k; for (let i = 0; i < k; i++) s += seat(x + st * (i + 0.5), y - 28) + seat(x + st * (i + 0.5), y + t.W + 28); }
      s += t.round ? `<circle cx="${a / 2}" cy="${b / 2}" r="${t.L / 2}" fill="#1f5c6b"/>` : `<rect x="${x}" y="${y}" width="${t.L}" height="${t.W}" fill="#1f5c6b"/>`;
      s += `<text x="${a / 2}" y="${b / 2 + 10}" text-anchor="middle" font-size="${Math.min(30, t.L / 5)}" font-weight="600" fill="#fff">${t.L} × ${t.W}</text>`;
    }
    svg.innerHTML = `<svg viewBox="${-pad} ${-pad} ${a + pad * 2} ${b + pad * 2}" role="img" aria-label="Plan de la salle, ${m(a)} sur ${m(b)}${t ? `, avec une table de ${t.L} sur ${t.W} cm` : ''}" style="font-family:inherit">${s}</svg>`;
    if (!t) { out.innerHTML = '<p>Avec 90 cm entre la table et les murs, aucune table du catalogue ne tient dans cette salle.</p>'; return; }
    const f = fam(t.s)!, r = refOf(f, t.r), others = new Set(fit.filter((x) => x.s !== t.s).map((x) => x.s)).size;
    out.innerHTML = `<a class="found" href="${productUrl(f, r)}">${pic(r.i[0], '', '104px', { max: 480 })}<span><b>${esc(f.n)}</b><span class="small mute">${esc(r.d!)}</span></span></a>${others ? `<p class="small mute" style="margin-top:12px">${others} autre${others > 1 ? 's' : ''} table${others > 1 ? 's' : ''} tien${others > 1 ? 'nent' : 't'} aussi dans cette salle.</p>` : ''}`;
  };
  root.addEventListener('input', draw); draw();
}
