import { matchFamily, parseDims, tablesFor } from '../lib/logic';
import type { CColour, CRef, Sel, TableFit } from '../lib/logic';
import type { Place, Vue } from './3d/vue';
import { $, $$, cart, esc, fam, families, icon, link2, openDialog, pic, productUrl, refOf, say } from './core';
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

/** « Une table à la taille de votre salle » : la pièce en 3D, avec les tables du catalogue qui y tiennent. */
const TEINTE: Record<string, string> = { 'table-kono': '#4a4d50', 'table-hype': '#7a5237', 'table-bold58': '#6d4a35', 'table-bold58-carree': '#8a5f43' };
export async function room(root: HTMLElement) {
  type T = TableFit & { m?: string };
  const tables: T[] = families.filter((f) => f.c === 'tables').flatMap((f) => f.r.map((r) => { const d = parseDims(r.d); return d ? { s: f.s, n: f.n, r: r.r, m: r.m, L: d[0], W: d[1], round: d[0] === d[1] && /Ø|ronde/i.test((r.d ?? '') + f.t) } : null; }).filter((x): x is NonNullable<typeof x> => !!x));
  const inL = $<HTMLInputElement>('[name=sl]', root)!, inW = $<HTMLInputElement>('[name=sw]', root)!, box = $('[data-v3d]', root)!, plan = $('[data-plan]', root)!, out = $('[data-found]', root)!, svg = $('.cotes', root)!;
  const P = 90, m = (v: number) => (v / 100).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m';
  let v: Vue | null = null, fit: T[] = [], i = 0, vu: string | null = null;
  const dims = () => [Math.max(+inL.value, +inW.value), Math.min(+inL.value, +inW.value)];
  /** Chaises autour de la table, en cm depuis le centre : une tous les 72 cm, et une à chaque bout des grandes tables. */
  const chaises = (t: T) => {
    if (t.L <= 120) { const d = t.L / 2 + 26; return [{ x: 0, z: -d, r: 0 }, { x: 0, z: d, r: 180 }, { x: -d, z: 0, r: 90 }, { x: d, z: 0, r: -90 }]; }
    const k = Math.floor(t.L / 72), st = t.L / k, l = Array.from({ length: k }, (_, n) => (n - (k - 1) / 2) * st);
    return [...l.flatMap((x) => [{ x, z: -t.W / 2 - 24, r: 0 }, { x, z: t.W / 2 + 24, r: 180 }]), ...(t.L >= 240 ? [{ x: -t.L / 2 - 26, z: 0, r: 90 }, { x: t.L / 2 + 26, z: 0, r: -90 }] : [])];
  };
  const trait = (a: readonly [number, number], b: readonly [number, number], t: string) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, w = t.length * 8.4 + 20; return `<path d="M${a} L${b}"/><rect x="${x - w / 2}" y="${y - 14}" width="${w}" height="28" rx="14"/><text x="${x}" y="${y + 5}">${t}</text>`; };
  const cotes = () => {
    if (!v) return; const [a, b] = dims(), L = a / 200, W = b / 200, sz = Math.cos(v.az) >= 0 ? 1 : -1, sx = Math.sin(v.az) >= 0 ? 1 : -1, z = sz * (W + .42), x = sx * (L + .42);
    svg.innerHTML = trait(v.projette(-L, 0, z), v.projette(L, 0, z), m(a)) + trait(v.projette(x, 0, -W), v.projette(x, 0, W), m(b));
  };
  const scene = () => {
    if (!v) return; const [a, b] = dims(), t = fit[i]; v.piece(a / 100, b / 100); cotes();
    const cle = t ? t.r : ''; if (cle === vu) return; vu = cle;
    const ch = fam('dress-pivotante')!, r = ch.r.find((x) => x.m)!, c = r.c.find((x) => x.n === 'Bleu') ?? r.c[0], seat = place3d(r, c)!;
    void v.show(t ? [t.m ? { id: t.m } : { id: 'table-ms-36', v: { L: t.L / 100, W: t.W / 100, round: t.round, c: TEINTE[t.s] ?? '#8a6a50' } }, ...chaises(t).map((p) => ({ ...seat, x: p.x / 100, z: p.z / 100, r: p.r }))] : []);
  };
  /** Sans 3D, la même chose vue de dessus. */
  const dessin = () => {
    const [a, b] = dims(), t = fit[i], pad = 40; let s = `<rect x="-7" y="-7" width="${a + 14}" height="${b + 14}" rx="6" fill="#f3e9da" stroke="#fff" stroke-width="14"/>`;
    if (t) { for (const p of chaises(t)) s += `<rect x="${a / 2 + p.x - 23}" y="${b / 2 + p.z - 23}" width="46" height="46" rx="15" fill="#66869a"/>`; s += t.round ? `<circle cx="${a / 2}" cy="${b / 2}" r="${t.L / 2}" fill="#fff"/>` : `<rect x="${(a - t.L) / 2}" y="${(b - t.W) / 2}" width="${t.L}" height="${t.W}" rx="8" fill="#fff"/>`; }
    plan.innerHTML = `<svg viewBox="${-pad} ${-pad} ${a + pad * 2} ${b + pad * 2}" role="img" aria-label="Plan de la salle, ${m(a)} sur ${m(b)}${t ? `, avec une table de ${t.L} sur ${t.W} cm` : ''}">${s}</svg>`;
  };
  const carte = () => {
    const t = fit[i]; if (!t) { out.innerHTML = '<p class="vide">Aucune table du catalogue ne tient dans cette salle avec 90 cm de passage. Agrandissez la pièce, ou demandez conseil à un conseiller.</p>'; return; }
    const f = fam(t.s)!, r = refOf(f, t.r), href = productUrl(f, r), n = chaises(t).length;
    out.innerHTML = `<a class="ph" href="${href}" tabindex="-1" aria-hidden="true">${pic(r.i[0], '', '(min-width:1000px) 34vw, 100vw', { max: 1400 })}</a><div class="tx"><div><h3><a href="${href}">${esc(f.n)}</a></h3><p>${esc(r.d!)}. ${n} chaises sur ce plan.</p></div>${fit.length > 1 ? `<div class="fleches"><button class="rond alt" type="button" data-pas="-1" aria-label="Table précédente">${icon('left')}</button><button class="rond" type="button" data-pas="1" aria-label="Table suivante">${icon('right')}</button></div>` : ''}</div><p class="small mute">${fit.length > 1 ? `Table ${i + 1} sur ${fit.length} qui tiennent dans cette salle.` : 'La seule table du catalogue qui tient dans cette salle.'}${t.m ? '' : ' En 3D : volume simplifié.'}</p>`;
  };
  const draw = () => {
    const [a, b] = dims(); $('[data-ol]', root)!.textContent = m(+inL.value); $('[data-ow]', root)!.textContent = m(+inW.value);
    // Une table par modèle, dans sa plus grande longueur possible. Celles qui existent en 3D d'abord.
    const vus = new Set<string>();
    fit = tablesFor(tables, a, b, P).filter((t) => !vus.has(t.s) && vus.add(t.s)) as T[]; fit.sort((x, y) => +!!y.m - +!!x.m);
    i = 0; carte(); if (v) scene(); else dessin();
  };
  root.addEventListener('input', draw);
  out.addEventListener('click', (e) => { const p = (e.target as Element).closest<HTMLElement>('[data-pas]'); if (!p) return; const d = p.dataset.pas!; i = (i + +d + fit.length) % fit.length; carte(); $<HTMLElement>(`[data-pas="${d}"]`, out)?.focus(); say(fam(fit[i].s)!.n); if (v) scene(); else dessin(); });
  draw();
  await bientot(box);
  v = await vue3d(box, { label: 'Salle de réunion en 3D.', angle: 26, hauteur: 36, marge: 1.02, salle: true, onmove: cotes });
  if (!v) return; plan.hidden = true; scene();
}

/** « Vue 3D » ou « Vidéo » : deux façons de découvrir un produit, une rangée à la fois. */
export function voir(root: HTMLElement) {
  const mot = $('[data-mot]', root)!, r = $$('[data-rail]', root), dit: Record<string, string> = { '3d': mot.textContent!, video: 'Le produit en situation, détail par détail.' };
  const draw = (k: string) => { r.forEach((x) => (x.hidden = x.dataset.rail !== k)); mot.textContent = dit[k]; };
  root.addEventListener('change', (e) => draw((e.target as HTMLInputElement).value));
  draw($<HTMLInputElement>('input:checked', root)!.value);
}

/** Rangée : flèches, glisser à la souris avec un peu d'élan, jauge de position. Le doigt, le pavé tactile et le clavier gardent le défilement du navigateur. */
export function rangee(root: HTMLElement) {
  const p = $('[data-piste]', root)!, cde = $('[data-cde]', root)!, j = $('[data-jauge]', root)!, b = $$<HTMLButtonElement>('[data-va]', root), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cartes = () => [...p.firstElementChild!.children] as HTMLElement[], max = () => p.scrollWidth - p.clientWidth;
  const debut = () => parseFloat(getComputedStyle(cartes()[0]).scrollMarginLeft) || 0;
  /* Position de chaque carte une fois calée au début de la rangée. */
  const arrets = () => { const x0 = p.getBoundingClientRect().left + debut() - p.scrollLeft; return cartes().map((c) => Math.max(0, Math.min(max(), c.getBoundingClientRect().left - x0))); };
  let but: number | null = null, fin = 0;
  const va = (x: number) => { but = x; p.classList.add('libre'); p.scrollTo({ left: x, behavior: calme ? 'auto' : 'smooth' }); clearTimeout(fin); fin = window.setTimeout(pose, 900); etat(); };
  const pose = () => { clearTimeout(fin); but = null; p.classList.remove('libre'); etat(); };
  const etat = () => {
    const m = max(), x = but ?? p.scrollLeft; cde.hidden = m < 4; p.classList.toggle('glisse', m >= 4);
    b[0].disabled = x < 4; b[1].disabled = x > m - 4;
    const w = p.clientWidth / p.scrollWidth; j.style.width = `${w * 100}%`; j.style.transform = `translateX(${m > 0 ? (p.scrollLeft / m) * (1 / w - 1) * 100 : 0}%)`;
  };
  b.forEach((x) => x.addEventListener('click', () => {
    const s = +x.dataset.va!, a = arrets(), ici = but ?? p.scrollLeft, large = p.clientWidth - debut() * 2;
    /* Une page à la fois, en gardant entière la carte qui dépassait. */
    const c = s > 0 ? a.filter((v) => v > ici + 4 && v <= ici + large + 4).pop() : a.find((v) => v >= ici - large - 4 && v < ici - 4);
    va(c ?? (s > 0 ? max() : 0));
  }));
  p.addEventListener('scroll', etat, { passive: true });
  p.addEventListener('scrollend', () => { if (but !== null && Math.abs(p.scrollLeft - but) < 3) pose(); });
  /* Glisser à la souris */
  let x0 = 0, s0 = 0, vx = 0, dx = 0, t = 0, tient = false, bouge = false;
  p.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || max() < 4 || (e.target as Element).closest('button, canvas')) return; tient = true; bouge = false; x0 = dx = e.clientX; s0 = p.scrollLeft; vx = 0; t = e.timeStamp; });
  addEventListener('pointermove', (e) => {
    if (!tient) return;
    if (!bouge && Math.abs(e.clientX - x0) < 6) return;
    if (!bouge) { bouge = true; clearTimeout(fin); but = null; p.classList.add('libre', 'tient'); }
    const dt = Math.max(1, e.timeStamp - t); vx = vx * .6 + ((dx - e.clientX) / dt) * .4; dx = e.clientX; t = e.timeStamp; p.scrollLeft = s0 - (e.clientX - x0);
  });
  const lache = (e: PointerEvent) => {
    if (!tient) return; tient = false; if (!bouge) return; p.classList.remove('tient'); setTimeout(() => (bouge = false));
    const vise = p.scrollLeft + (e.timeStamp - t > 90 ? 0 : vx * 260); va(arrets().reduce((m, v) => (Math.abs(v - vise) < Math.abs(m - vise) ? v : m)));
  };
  addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
  p.addEventListener('click', (e) => { if (bouge) { e.preventDefault(); e.stopPropagation(); bouge = false; } }, true);
  p.addEventListener('dragstart', (e) => e.preventDefault());
  p.addEventListener('wheel', () => { if (but !== null) pose(); }, { passive: true }); p.addEventListener('touchstart', () => { if (but !== null) pose(); }, { passive: true });
  new ResizeObserver(etat).observe(p); etat();
}

/** Avis : « Lire la suite » seulement si le texte est coupé ; le panneau s'ouvre sur l'avis choisi. */
export function avis(root: HTMLElement) {
  const p = $('[data-piste]', root)!;
  const coupe = () => $$('figure', p).forEach((f) => { const s = $('.suite', f); $('[data-lire-avis]', f)!.hidden = !s || s.scrollHeight <= s.clientHeight + 2; });
  new ResizeObserver(coupe).observe(p);
  root.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-tous],[data-lire-avis]'); if (!t) return;
    const d = openDialog('tous-avis'), f = t.dataset.lireAvis && d && $(`[data-a="${t.dataset.lireAvis}"]`, d); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); }
  });
}
export const marques = (b: HTMLElement) => b.addEventListener('click', () => openDialog('toutes-marques'));
