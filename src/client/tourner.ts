import { $, $$, fam, say } from './core';
import { place3d, vue3d, webgl } from './trois';
import type { Vue } from './3d/vue';

/** « Faites-la tourner » sur une carte : le produit prend vie à la place de la photo. Une seule carte à la fois, pour rester léger. */
export function tourner() {
  let v: Vue | null = null, b: HTMLButtonElement | null = null, job = 0;
  const ferme = () => { job++; v?.destroy(); v = null; if (!b) return; const h = b.closest('[data-hote]')!; h.classList.remove('tourne'); $('.vif', h)?.remove(); b.setAttribute('aria-pressed', 'false'); b = null; };
  document.addEventListener('click', async (e) => {
    const t = (e.target as Element).closest<HTMLButtonElement>('[data-tourner]'); if (!t) return;
    e.preventDefault(); const meme = t === b; ferme(); if (meme) return;
    const f = fam(t.dataset.tourner!)!, r = f.r.find((x) => (t.dataset.m ? x.m === t.dataset.m : x.m))!, p = place3d(r, r.c[0]); if (!p) return;
    const h = t.closest<HTMLElement>('[data-hote]')!, el = document.createElement('div'), n = ++job; el.className = 'v3d vif'; h.append(el); h.classList.add('tourne'); b = t; t.setAttribute('aria-pressed', 'true');
    const x = await vue3d(el, { label: `${f.n} en 3D.`, angle: 32, marge: 1.2, entree: true });
    if (n !== job) { x?.destroy(); return; }
    if (!x) { ferme(); say('La vue 3D ne s’ouvre pas sur cet appareil.'); return; }
    v = x; await x.show([p]); say(`${f.n} : faites glisser pour tourner`);
  });
  if (!webgl()) $$('[data-tourner]').forEach((x) => (x.hidden = true));
}
