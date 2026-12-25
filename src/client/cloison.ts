import { $ } from './core';
/** La cloison coulissante : souris, doigt ou flèches du clavier. Les photos ne bougent pas, seule la cloison se déplace. */
export function mountCloison(el: HTMLElement) {
  const bar = $('.bar', el)!;
  let p = parseFloat(getComputedStyle(el).getPropertyValue('--p')) || 66, moved = false;
  const min = 8, max = 92;
  const set = (v: number, ease = false) => {
    p = Math.min(max, Math.max(min, v));
    el.classList.toggle('ease', ease);
    el.style.setProperty('--p', p + '%');
    bar.setAttribute('aria-valuenow', String(Math.round(p)));
    bar.setAttribute('aria-valuetext', p > 55 ? 'Surtout l’espace' : p < 45 ? 'Surtout le produit' : 'Moitié espace, moitié produit');
  };
  set(p);
  const at = (x: number) => { const r = el.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
  let x0 = 0, y0 = 0;
  bar.addEventListener('pointerdown', (e) => { bar.setPointerCapture(e.pointerId); moved = false; x0 = e.clientX; y0 = e.clientY; if (e.pointerType === 'mouse') e.preventDefault(); bar.focus({ preventScroll: true }); });
  bar.addEventListener('pointermove', (e) => { if (!bar.hasPointerCapture(e.pointerId)) return; if (Math.abs(e.clientX - x0) > 4) moved = true; if (moved) set(at(e.clientX)); });
  bar.addEventListener('pointerup', (e) => { if (bar.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId); if (!moved && Math.abs(e.clientY - y0) < 8) set(p > 50 ? 22 : 78, true); });
  bar.addEventListener('keydown', (e) => {
    const k: Record<string, number> = { ArrowLeft: p - 8, ArrowRight: p + 8, Home: min, End: max };
    if (e.key in k) { e.preventDefault(); set(k[e.key], true); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(p > 50 ? 22 : 78, true); }
  });
}
