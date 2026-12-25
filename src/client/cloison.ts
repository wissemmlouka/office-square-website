import { $, $$ } from './core';
/** Avant / après : souris, doigt ou clavier. On peut glisser depuis n’importe quel point de l’image ; un geste vertical fait défiler la page. */
export function mountCloison(el: HTMLElement) {
  const bar = $('.bar', el)!, cotes = $$('.cote', el);
  let p = parseFloat(getComputedStyle(el).getPropertyValue('--p')) || 50;
  let drag: { id: number; x: number; y: number; p: number; moved: boolean; onBar: boolean } | null = null, hint: Animation | undefined;
  const [seul, situ] = cotes.map((c) => c.textContent!);
  const labels = () => {
    const x = (p / 100) * el.clientWidth;
    // Sur téléphone, les noms sont en bas : la poignée ne les touche pas.
    const m = cotes[0].offsetTop > 60 ? 6 : 42;
    // Le nom d’une vue disparaît quand la poignée ou le bord de la vue l’atteint.
    for (const c of cotes) c.classList.toggle('cache', c.dataset.vers === '100' ? x < c.offsetLeft + c.offsetWidth + m : x > c.offsetLeft - m);
  };
  const set = (v: number, ease = false) => {
    p = Math.min(100, Math.max(0, v));
    el.classList.toggle('ease', ease);
    el.classList.toggle('bout', p === 0 || p === 100);
    el.style.setProperty('--p', p.toFixed(2));
    bar.setAttribute('aria-valuenow', String(Math.round(p)));
    bar.setAttribute('aria-valuetext', p >= 99 ? seul : p <= 1 ? situ : `${seul} ${Math.round(p)} %, ${situ.toLowerCase()} ${Math.round(100 - p)} %`);
    labels();
  };
  const other = () => set(p > 50 ? 0 : 100, true);
  set(p);
  new ResizeObserver(labels).observe(el);

  el.addEventListener('pointerdown', (e) => {
    hint?.cancel();
    const t = e.target as Element;
    if (e.button || drag || t.closest('.cote')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p, moved: false, onBar: !!t.closest('.poignee') };
    if (e.pointerType === 'mouse') { e.preventDefault(); bar.focus({ preventScroll: true }); }
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.moved = true; el.setPointerCapture(e.pointerId); el.classList.add('tient');
    }
    set(drag.p + (dx / el.clientWidth) * 100);
  });
  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; el.classList.remove('tient');
    if (d.moved || e.type !== 'pointerup' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    if (d.onBar) other(); else set(((e.clientX - el.getBoundingClientRect().left) / el.clientWidth) * 100, true);
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  // Souris relâchée hors de l’image avant le début du geste
  addEventListener('pointerup', (e) => { if (drag?.id === e.pointerId && !el.contains(e.target as Node)) end(e); });

  bar.addEventListener('keydown', (e) => {
    const k: Record<string, number> = { ArrowLeft: p - 5, ArrowDown: p - 5, ArrowRight: p + 5, ArrowUp: p + 5, PageDown: p - 20, PageUp: p + 20, Home: 0, End: 100 };
    if (e.key in k) { e.preventDefault(); hint?.cancel(); set(k[e.key], true); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hint?.cancel(); other(); }
  });
  for (const c of cotes) c.addEventListener('click', () => { hint?.cancel(); if (c.contains(document.activeElement)) bar.focus({ preventScroll: true }); set(+c.dataset.vers!, true); });

  // Une seule fois, à l’arrivée à l’écran : la cloison bouge un peu pour montrer qu’elle glisse.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('registerProperty' in (window.CSS ?? {}))) return;
  const seen = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return;
    seen.disconnect();
    if (!drag && !el.style.transition) hint = el.animate([{ '--p': p }, { '--p': p - 9, offset: .4 }, { '--p': p }] as unknown as Keyframe[], { duration: 1500, delay: 500, easing: 'ease-in-out' });
  }, { threshold: .6 });
  seen.observe(el);
}
