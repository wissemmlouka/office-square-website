/** Vues 3D : le moteur (public/_astro/3d.*.js) n'est chargé que lorsqu'une vue est demandée. Sans WebGL, les photos restent en place. */
import type { Vue } from './3d/vue';
import type { Reglages } from './3d/index';
import type { CColour, CRef } from '../lib/logic';
import { base, data } from './core';

type W = Window & { OS3DVue?: (el: HTMLElement, o: Reglages) => Vue; OS3DB?: (id: string, glb: string, ombre: string) => void; OS3D?: (id: string) => Promise<ArrayBuffer>; OS3DS?: Record<string, string> };
const w = window as W;
const script = (src: string) => new Promise<void>((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => { s.remove(); ko(new Error(src)); }; document.head.append(s); });

// Site ouvert sans serveur : les modèles arrivent par des fichiers .js, seuls autorisés par le navigateur.
if (location.protocol === 'file:') {
  const got = new Map<string, ArrayBuffer>(); w.OS3DS = {};
  w.OS3DB = (id, glb, ombre) => { const s = atob(glb), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); got.set(id, u.buffer); w.OS3DS![id] = ombre; };
  w.OS3D = async (id) => { if (!got.has(id)) await script(`${base}3d/${id}.js`); return got.get(id)!.slice(0); };
}
let engine: Promise<void> | null = null;
const load = () => (engine ??= script(base + data.moteur).catch((e) => { engine = null; throw e; }));
export const webgl = (() => { let ok: boolean | undefined; return () => { if (ok === undefined) { try { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { ok = false; } } return ok; }; })();

/** Ouvre une vue 3D dans « el ». Renvoie null quand l'appareil ne sait pas l'afficher. */
export async function vue3d(el: HTMLElement, o: Omit<Reglages, 'base'>): Promise<Vue | null> {
  if (!webgl()) { el.classList.add('sans3d'); return null; }
  try { await load(); return w.OS3DVue!(el, { base, ...o }); } catch { el.classList.add('sans3d'); return null; }
}
export const place3d = (r: CRef, c?: CColour) => (r.m ? { id: r.m, ...(c?.t ? { tints: { ...c.t } } : {}) } : null);
export const vignette = (m: string, w = 480) => `${base}3d/vignettes/${m}-${w}.webp`;

/** Attend que l'élément approche de l'écran et que la page soit chargée. */
export const bientot = (el: Element, marge = '300px') => new Promise<void>((ok) => {
  const go = () => { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); ok(); } }, { rootMargin: marge }); io.observe(el); };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
});
