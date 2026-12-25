import { matchFamily, parseDims, tablesFor } from '../lib/logic';
import type { CColour, CRef, Sel, TableFit } from '../lib/logic';
import type { Place, Vue } from './3d/vue';
import { $, $$, cart, esc, fam, families, link2, openDialog, pic, productUrl, refOf, say } from './core';
import { cardHtml } from './card';
import { badges, drawCart } from './shop';
import { bientot, place3d, vue3d } from './trois';

/** Couleur du plateau selon la famille de coloris du siège. */
const CHAMP: Record<string, string> = { Bleu: '#cfdedd', Vert: '#d9e2d0', Gris: '#e2e4e2', Noir: '#dcdfe1', Rouge: '#f0d8d0' };
const court = (n: string) => n.split(',')[0];

/** Plateau d'accueil : un siège que l'on tourne. Le fond prend la teinte du coloris choisi. */
export async function etude(root: HTMLElement) {
  const box = $('[data-v3d]', root)!, nu = $('[data-nuances]', root)!, link = $<HTMLAnchorElement>('[data-fiche]', root)!;
  let f = fam('rhea')!, r: CRef = f.r[0], c: CColour = r.c[0], v: Vue | null = null;
  const all = () => (f.s === 'rhea' ? [f.r[0]] : f.r).flatMap((x) => x.c.map((k) => ({ x, k })));
  const draw = (focus = -1) => {
    nu.innerHTML = all().map(({ x, k }, i) => `<label title="${esc(k.n)}"><input type="radio" name="en" value="${i}"${x === r && k === c ? ' checked' : ''} aria-label="${esc(k.n)}"><span style="background:${k.h}"></span></label>`).join('');
    root.style.setProperty('--champ', CHAMP[c.g] ?? '#e2e7e7');
    link.href = productUrl(f, r, c); link.setAttribute('aria-label', `Voir la fiche du siège ${court(f.n)}`);
    if (focus >= 0) $$<HTMLInputElement>('input', nu)[focus]?.focus();
  };
  const montre = () => { const p = place3d(r, c); if (p) void v?.show([p]); };
  root.addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement;
    if (i.name === 'es') { f = fam(i.value)!; r = f.r[0]; c = r.c[0]; draw(); montre(); say(court(f.n)); }
    if (i.name === 'en') { const { x, k } = all()[+i.value]; r = x; c = k; draw(+i.value); montre(); say(k.n); }
  });
  draw();
  await bientot(box);
  v = await vue3d(box, { label: 'Siège en 3D.', angle: 32, marge: 1.3 });
  if (!v) { $('.dock', root)!.hidden = true; $('[data-astuce]', root)!.hidden = true; return; }
  montre();
}

/** Les réglages, montrés sur le siège : le geste choisi bouge la pièce et tourne le siège du bon côté. */
export async function recit(root: HTMLElement) {
  const box = $('[data-v3d]', root)!, b = $$('[data-geste]', root), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G: Record<string, { a: number; h: number; go: [string, number][] }> = {
    bras: { a: 48, h: 16, go: [['bras', 1], ['manchettes', .9]] }, lomb: { a: 205, h: 8, go: [['lombaires', 1]] },
    dos: { a: 88, h: 6, go: [['dossier', 1]] }, tete: { a: 28, h: 8, go: [['tete', 1]] },
  };
  let v: Vue | null = null, t = 0, cur = 'bras';
  const play = (k: string, user = false) => {
    cur = k; b.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.geste === k)));
    if (!v) return;
    const g = G[k]; for (const n of ['bras', 'manchettes', 'lombaires', 'dossier', 'tete']) if (!g.go.some(([m]) => m === n)) v.set(n, 0);
    v.tourne(g.a, g.h); clearInterval(t);
    let up = true, n = 0; const beat = () => { for (const [m, z] of g.go) v!.set(m, up ? z : k === 'dos' ? 0 : -z * .7, 1100); up = !up; };
    beat(); if (!calme) t = window.setInterval(() => { beat(); if (++n > 4) clearInterval(t); }, 1700);
    if (user) say($('b', b.find((x) => x.dataset.geste === k)!)!.textContent!);
  };
  b.forEach((x) => x.addEventListener('click', () => play(x.dataset.geste!, true)));
  await bientot(box);
  v = await vue3d(box, { label: 'Siège Rhea en 3D.', angle: 32, marge: 1.3 });
  if (!v) return;
  await v.show([{ id: 'rhea-tete' }]);
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(cur); } }, { threshold: .5 }); io.observe(box);
}

/** « Combien de postes ? » : un plateau partagé, un siège et un caisson par personne, avec de vraies références, posés en 3D. */
export async function composer(root: HTMLElement) {
  const st = { n: 4, chair: 'rhea', box: true };
  const desk = fam('poste-h0')!, box = fam('caisson-h0')!, el = $('[data-v3d]', root)!;
  let v: Vue | null = null;
  const bench = () => desk.r.find((r) => r.o.Places === `${st.n} places`)!;
  const plan = () => {
    const ch = fam(st.chair)!, k = st.n / 2, seat = place3d(ch.r[0], ch.r[0].c[0])!, out: Place[] = [{ id: bench().m! }];
    for (let i = 0; i < k; i++) for (const s of [1, -1]) {
      const x = (i - (k - 1) / 2) * 1.4;
      out.push({ ...seat, x: x - s * .12, z: s * 1.02, r: s > 0 ? 180 + (i % 2 ? 14 : -10) : i % 2 ? -12 : 9 });
      if (st.box) out.push({ id: box.r[0].m!, x: x + s * .4, z: s * .3, r: s > 0 ? 0 : 180 });
    }
    return out;
  };
  const draw = () => {
    const d = bench(), ch = fam(st.chair)!, r = ch.r[0];
    $('.bill', root)!.innerHTML = `<li><b>1</b><span>Bureau partagé ${st.n} places, ${esc(d.d!)}</span></li><li><b>${st.n}</b><span>${esc(ch.n)}, ${esc(ch.t.toLowerCase())}, ${esc(r.c[0].n.toLowerCase())}</span></li>${st.box ? `<li><b>${st.n}</b><span>Caisson assise H0, avec verrouillage</span></li>` : ''}`;
    $('[data-go]', root)!.textContent = `Ajouter ces ${st.n} postes au panier`;
    el.dataset.places = String(st.n); void v?.show(plan());
  };
  root.addEventListener('change', (e) => { const i = e.target as HTMLInputElement; if (i.name === 'cn') st.n = +i.value; if (i.name === 'cs') st.chair = i.value; if (i.name === 'cb') st.box = i.checked; draw(); });
  $('[data-go]', root)!.addEventListener('click', () => {
    const d = bench(), ch = fam(st.chair)!;
    cart.add([{ s: desk.s, r: d.r, c: '', q: 1 }, { s: ch.s, r: ch.r[0].r, c: ch.r[0].c[0].n, q: st.n }, ...(st.box ? [{ s: box.s, r: box.r[0].r, c: '', q: st.n }] : [])]);
    drawCart(); openDialog('cart'); say(`${st.n} postes ajoutés au panier`);
  });
  el.dataset.places = '4';
  await bientot(el, '500px');
  v = await vue3d(el, { label: 'Îlot de bureaux en 3D.', angle: 28, hauteur: 20, marge: 1.02 });
  void v?.show(plan());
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
    let s = `<rect x="${-wall / 2}" y="${-wall / 2}" width="${a + wall}" height="${b + wall}" fill="#fff" stroke="#0b0c0e" stroke-width="${wall}" stroke-linejoin="round"/><path d="M${a - 130} ${b + wall / 2}h90" stroke="#dfe7e7" stroke-width="${wall + 4}"/>`;
    if (t) {
      const x = (a - t.L) / 2, y = (b - t.W) / 2, seat = (cx: number, cy: number) => `<rect x="${cx - 22}" y="${cy - 22}" width="44" height="44" rx="13" fill="#a9c7c6"/>`;
      if (t.L <= 120) s += seat(a / 2, y - 28) + seat(a / 2, y + t.W + 28) + seat(x - 28, b / 2) + seat(x + t.L + 28, b / 2);
      else { const k = Math.floor(t.L / 72), st = t.L / k; for (let i = 0; i < k; i++) s += seat(x + st * (i + 0.5), y - 28) + seat(x + st * (i + 0.5), y + t.W + 28); }
      s += t.round ? `<circle cx="${a / 2}" cy="${b / 2}" r="${t.L / 2}" fill="#1f5c6b"/>` : `<rect x="${x}" y="${y}" width="${t.L}" height="${t.W}" rx="10" fill="#1f5c6b"/>`;
      s += `<text x="${a / 2}" y="${b / 2 + 10}" text-anchor="middle" font-size="${Math.min(30, t.L / 5)}" font-weight="600" fill="#fff">${t.L} × ${t.W}</text>`;
    }
    svg.innerHTML = `<svg viewBox="${-pad} ${-pad} ${a + pad * 2} ${b + pad * 2}" role="img" aria-label="Plan de la salle, ${m(a)} sur ${m(b)}${t ? `, avec une table de ${t.L} sur ${t.W} cm` : ''}" style="font-family:inherit">${s}</svg>`;
    if (!t) { out.innerHTML = '<p>Avec 90 cm entre la table et les murs, aucune table du catalogue ne tient dans cette salle.</p>'; return; }
    const f = fam(t.s)!, r = refOf(f, t.r), others = new Set(fit.filter((x) => x.s !== t.s).map((x) => x.s)).size;
    out.innerHTML = `<a class="found" href="${productUrl(f, r)}">${pic(r.i[0], '', '104px', { max: 480 })}<span><b>${esc(f.n)}</b><span class="small mute">${esc(r.d!)}</span></span></a>${others ? `<p class="small mute" style="margin-top:12px">${others} autre${others > 1 ? 's' : ''} table${others > 1 ? 's' : ''} tien${others > 1 ? 'nent' : 't'} aussi dans cette salle.</p>` : ''}`;
  };
  root.addEventListener('input', draw); draw();
}

/** « Vue 3D » ou « Vidéo » : deux façons de découvrir un produit, une rangée à la fois. */
export function voir(root: HTMLElement) {
  const mot = $('[data-mot]', root)!, r = $$('[data-rail]', root), dit: Record<string, string> = { '3d': mot.textContent!, video: 'Le produit en situation, détail par détail.' };
  const draw = (k: string) => { r.forEach((x) => (x.hidden = x.dataset.rail !== k)); mot.textContent = dit[k]; };
  root.addEventListener('change', (e) => draw((e.target as HTMLInputElement).value));
  draw($<HTMLInputElement>('input:checked', root)!.value);
}

/** Avis : flèches seulement si la rangée déborde, « Lire la suite » seulement si le texte est coupé. */
export function avis(root: HTMLElement) {
  const p = $('[data-piste]', root)!, fl = $('[data-fleches]', root)!, b = $$<HTMLButtonElement>('[data-va]', root), doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const etat = () => { const max = p.scrollWidth - p.clientWidth; fl.hidden = max < 4; b[0].disabled = p.scrollLeft < 4; b[1].disabled = p.scrollLeft > max - 4; };
  const coupe = () => $$('figure', p).forEach((f) => { const s = $('.suite', f); $('[data-lire-avis]', f)!.hidden = !s || s.scrollHeight <= s.clientHeight + 2; });
  b.forEach((x) => x.addEventListener('click', () => p.scrollBy({ left: +x.dataset.va! * (p.clientWidth + 14), behavior: doux ? 'smooth' : 'auto' })));
  p.addEventListener('scroll', etat, { passive: true }); new ResizeObserver(() => { etat(); coupe(); }).observe(p);
  root.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-tous],[data-lire-avis]'); if (!t) return;
    const d = openDialog('tous-avis'), f = t.dataset.lireAvis && d && $(`[data-a="${t.dataset.lireAvis}"]`, d); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); }
  });
}
export function marques(b: HTMLElement) {
  b.addEventListener('click', () => { const m = $('[data-mur]', b.parentElement!)!; m.classList.add('tout'); b.hidden = true; $('.plus a, .plus span', m)?.scrollIntoView({ block: 'nearest' }); say('Toutes les marques sont affichées'); });
}
