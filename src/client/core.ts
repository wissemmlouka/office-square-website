import type { CColour, CFamily, CRef, Line } from '../lib/logic';
import { imagesOf, money, sameColour } from '../lib/logic';

type Raw = { f: CFamily[]; i: Record<string, [number, number, number, number[], number[], string]> };
export const OS = (window as unknown as { OS: Raw }).OS;
export const families = OS.f;
export const fam = (s: string) => families.find((f) => f.s === s);
export const refOf = (f: CFamily, r?: string | null) => f.r.find((x) => x.r === r) ?? f.r[0];

const offline = location.protocol === 'file:';
const script = [...document.scripts].find((s) => /\/_astro\/app\.[^/]+$/.test(s.src));
export const base = script ? script.src.replace(/_astro\/[^/]+$/, '') : '/';
/** Adresse d'une page, valable en ligne comme en ouvrant les fichiers directement. */
export const page = (path: string, q = '') => base + path.replace(/^\//, '') + (offline ? 'index.html' : '') + q;
export const productUrl = (f: CFamily, r?: CRef, c?: CColour) => {
  const q = new URLSearchParams();
  if (r && f.r.length > 1) q.set('ref', r.r);
  if (c && (r?.c.length ?? 0) > 1) q.set('coloris', c.n);
  const s = q.toString();
  return page(`/produit/${f.s}/`, s ? `?${s}` : '');
};

export const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const say = (t: string) => { const el = $('#say'); if (el) { el.textContent = ''; requestAnimationFrame(() => (el.textContent = t)); } };
export const data = document.body.dataset;

const ICON: Record<string, string> = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M5 5l14 14M19 5 5 19', check: 'M4.5 12.5l5 5 10-11',
  heart: 'M12 20.3 4.2 12.6a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.8.8.8-.8a4.9 4.9 0 0 1 7 7z', compare: 'M4 4h6v16H4zM14 4h6v16h-6z',
  film: 'M5 6.5h14a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 16V8A1.500 1.500 0 0 1 5 6.500zM10.500 9.500v5l4-2.500z',
  left: 'M14.500 6l-6 6 6 6', right: 'M9.500 6l6 6-6 6',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', turn: 'M3.500 11.500c0-2 3.800-3.700 8.500-3.700s8.500 1.700 8.500 3.700c0 1.700-2.700 3.100-6.300 3.500M3.500 11.500c0 1.400 1.800 2.600 4.400 3.200M10.800 12.300l3.400 2.700-3.400 2.800',
};
export const icon = (n: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[n]}"/></svg>`;

export const isPack = (id: string) => !!OS.i[id]?.[0];
export function pic(id: string, alt: string, sizes: string, o: { cls?: string; eager?: boolean; max?: number } = {}) {
  const [, w, h, s, f, bg] = OS.i[id];
  const set = (l: number[], e: string) => (l.filter((x) => x <= (o.max ?? 9999)).length ? l.filter((x) => x <= (o.max ?? 9999)) : l.slice(0, 1)).map((x) => `${base}img/${id}-${x}.${e} ${x}w`).join(', ');
  return `<picture${o.cls ? ` class="${o.cls}"` : ''}><source type="image/avif" srcset="${set(s, 'avif')}" sizes="${sizes}"><img src="${base}img/${id}-${f[0]}.webp" srcset="${set(f, 'webp')}" sizes="${sizes}" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async"${o.eager ? '' : ' loading="lazy"'} style="background:${bg}"></picture>`;
}

// ————— Mémoire de l'appareil (panier, favoris, comparaison) —————
/** Si le navigateur bloque l'enregistrement, on garde tout en mémoire jusqu'à la fermeture de la page. */
const memory = new Map<string, string>();
function read<T>(k: string, d: T): T {
  try { const raw = memory.get(k) ?? localStorage.getItem(k), v = raw == null ? d : JSON.parse(raw); return Array.isArray(v) === Array.isArray(d) && typeof v === typeof d && v !== null ? (v as T) : d; } catch { return d; }
}
function write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { memory.set(k, JSON.stringify(v)); say('Votre navigateur bloque l’enregistrement : le panier sera perdu en changeant de page.'); } document.dispatchEvent(new CustomEvent('os:' + k)); }
export const keyOf = (l: Line) => `${l.r}|${l.c}`;
const clamp = (q: number) => Math.min(999, Math.max(1, Math.round(q) || 1));

export const cart = {
  all(): Line[] { return read<Line[]>('panier', []).filter((l) => l && typeof l === 'object' && fam(l.s)?.r.some((r) => r.r === l.r)).map((l) => ({ ...l, c: String(l.c ?? ''), q: clamp(Number(l.q)) })); },
  save(l: Line[]) { write('panier', l); },
  add(list: { s: string; r: string; c: string; q: number }[]) {
    const now = cart.all();
    for (const a of list) { const x = now.find((l) => l.r === a.r && l.c === a.c); if (x) x.q = clamp(x.q + a.q); else now.push({ ...a, q: clamp(a.q) }); }
    cart.save(now);
  },
  set(k: string, q: number) { const l = cart.all(), x = l.find((y) => keyOf(y) === k); if (x && x.q !== clamp(q)) { x.q = clamp(q); cart.save(l); } },
  note(k: string, note: string) { const l = cart.all(), x = l.find((y) => keyOf(y) === k); if (x) { x.note = note.trim().slice(0, 300) || undefined; try { localStorage.setItem('panier', JSON.stringify(l)); } catch { memory.set('panier', JSON.stringify(l)); } } },
  remove(k: string) { const l = cart.all(), i = l.findIndex((y) => keyOf(y) === k); if (i < 0) return null; const [line] = l.splice(i, 1); cart.save(l); return { line, i }; },
  restore(x: { line: Line; i: number }) { const l = cart.all(), y = l.find((z) => keyOf(z) === keyOf(x.line)); if (y) y.q = clamp(y.q + x.line.q); else l.splice(x.i, 0, x.line); cart.save(l); },
  count: () => cart.all().reduce((s, l) => s + l.q, 0),
};
const list = (k: string, max: number) => ({
  all: () => read<string[]>(k, []).filter((s) => typeof s === 'string' && fam(s)),
  has: (s: string) => read<string[]>(k, []).includes(s),
  toggle(s: string) { const l = this.all(); const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); else { if (l.length >= max) return false; l.push(s); } write(k, l); return true; },
  clear: () => write(k, []),
});
export const favs = list('favoris', 200);
export const compare = list('comparer', 4);

// ————— Prix —————
export const demo = {
  on: () => read<boolean>('demo-prix', false) && data.maquette === '1',
  set: (v: boolean) => write('demo-prix', v),
  value: 1000,
};
/** Prix d'une référence. En aperçu, le même montant fictif partout, toujours signalé comme exemple. */
export const price = (r: CRef) => r.p ?? (demo.on() ? demo.value : null);
export const priceText = (r: CRef) => { const p = price(r); return p == null ? 'Prix sur demande' : money(p) + (r.p == null ? ' (exemple)' : ''); };
export const familyPrice = (f: CFamily) => { const p = f.r.map(price).filter((x): x is number => x != null); return p.length ? `${new Set(p).size > 1 ? 'Dès ' : ''}${money(Math.min(...p))}${f.r[0].p == null ? ' (exemple)' : ''}` : 'Prix sur demande'; };

export const resolve = (l: Line) => { const f = fam(l.s)!; const r = refOf(f, l.r); const c = r.c.find((x) => x.n === l.c) ?? undefined; return { f, r, c, img: imagesOf(r, c)[0], p: price(r), q: l.q }; };
export const optText = (r: CRef, c?: CColour) => [...Object.entries(r.o).map(([k, v]) => (k === 'Coloris' ? '' : k === 'Places' ? v : `${k} : ${v.toLowerCase()}`)), c ? `Coloris : ${c.n.toLowerCase()}` : ''].filter(Boolean).join(', ');
export const best = (r: CRef, name?: string) => sameColour(r, name);

// ————— Fenêtres —————
export function openDialog(id: string) {
  const d = $<HTMLDialogElement>('#' + id);
  if (!d || d.open) return d;
  const w = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.overflow = 'hidden';
  if (w) document.body.style.paddingRight = w + 'px';
  d.showModal();
  return d;
}
export function wireDialogs() {
  for (const d of $$<HTMLDialogElement>('dialog')) {
    d.addEventListener('click', (e) => { if (e.target === d || (e.target as Element).closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => { if (!$('dialog[open]')) { document.documentElement.style.overflow = ''; document.body.style.paddingRight = ''; } });
  }
}
let toastT = 0;
export function toast(text: string, action?: { label: string; run: () => void }) {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(text)}</span>`;
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.onclick = () => { action.run(); el.remove(); }; el.append(b); }
  ($('dialog[open]') ?? document.body).append(el);
  say(text);
  clearTimeout(toastT); toastT = window.setTimeout(() => el.remove(), 6000);
}

// ————— Quantité —————
export const qtyHtml = (q: number, label: string) => `<div class="qty"><button type="button" data-d="-1" aria-label="Diminuer la quantité, ${esc(label)}"${q <= 1 ? ' disabled' : ''}>${icon('minus')}</button><input type="number" inputmode="numeric" min="1" max="999" value="${q}" aria-label="Quantité, ${esc(label)}"><button type="button" data-d="1" aria-label="Augmenter la quantité, ${esc(label)}">${icon('plus')}</button></div>`;
export function wireQty(el: Element, on: (q: number) => void) {
  const input = $<HTMLInputElement>('input', el)!, minus = $<HTMLButtonElement>('[data-d="-1"]', el)!;
  const set = (v: number) => { const q = clamp(v); input.value = String(q); minus.disabled = q <= 1; on(q); };
  $$<HTMLButtonElement>('button', el).forEach((b) => b.addEventListener('click', () => set((+input.value || 1) + +b.dataset.d!)));
  input.addEventListener('change', () => set(+input.value));
  return { get: () => clamp(+input.value) };
}
/** Lien vers une liste déjà filtrée. */
export const link2 = (path: string, sel: Record<string, string[]>) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(sel)) v.forEach((x) => q.append(k, x)); const s = q.toString(); return page(path, s ? '?' + s : ''); };
