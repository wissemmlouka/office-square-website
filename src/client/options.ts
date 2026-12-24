import type { CColour, CFamily, CRef } from '../lib/logic';
import { axesOf, noPhoto, pick, sameColour } from '../lib/logic';
import { esc, say } from './core';

export interface State { r: CRef; c?: CColour }
/** Choix des options d'un produit. Une combinaison qui n'existe pas est corrigée et expliquée, jamais proposée. */
export function mountOptions(root: HTMLElement, f: CFamily, st: State, on: (s: State) => void, uid = 'o') {
  let hint = '';
  const draw = (focus?: string) => {
    let h = '';
    for (const [axis, values] of axesOf(f)) {
      if (axis === 'Coloris') continue;
      h += `<fieldset class="opt"><legend><b>${esc(axis)}</b></legend><div class="opts">${values.map((v, i) => {
        const direct = f.r.some((r) => r.o[axis] === v && Object.entries(st.r.o).every(([k, x]) => k === axis || r.o[k] === x));
        return `<label class="o${direct ? '' : ' gone'}"><input type="radio" name="${uid}-${esc(axis)}" value="${esc(v)}" data-axis="${esc(axis)}" id="${uid}-${esc(axis)}-${i}"${st.r.o[axis] === v ? ' checked' : ''}>${esc(v)}</label>`;
      }).join('')}</div></fieldset>`;
    }
    const byRef = axesOf(f).has('Coloris');
    const cols = byRef ? f.r.map((r) => r.c[0]) : st.r.c;
    if (cols.length) h += `<fieldset class="opt"><legend><b>Coloris :</b> ${esc(st.c?.n ?? '')}</legend><div class="opts">${cols.map((c, i) => `<label class="o"><input type="radio" name="${uid}-coloris" value="${esc(c.n)}" data-colour id="${uid}-c-${i}"${st.c?.n === c.n ? ' checked' : ''}><span class="dot" style="background:${c.h}"></span>${esc(c.n)}</label>`).join('')}</div></fieldset>`;
    if (noPhoto(st.r, st.c)) h += `<p class="hint">Pas encore de photo en ${esc(st.c!.n.toLowerCase())} pour cette version. La photo montre un autre coloris.</p>`;
    if (hint) h += `<p class="hint">${esc(hint)}</p>`;
    root.innerHTML = h;
    if (focus) document.getElementById(focus)?.focus();
  };
  root.addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement;
    hint = '';
    if (i.dataset.axis) {
      const { ref, changed } = pick(f, st.r, i.dataset.axis, i.value);
      st.r = ref; st.c = sameColour(ref, st.c?.n);
      if (changed.length) { hint = `En ${i.dataset.axis.toLowerCase()} « ${i.value.toLowerCase()} », ce modèle existe seulement avec ${changed.map((k) => `${k.toLowerCase()} « ${ref.o[k].toLowerCase()} »`).join(' et ')}.`; say(hint); }
    } else if (axesOf(f).has('Coloris')) { st.r = f.r.find((r) => r.c[0].n === i.value)!; st.c = st.r.c[0]; } else st.c = st.r.c.find((c) => c.n === i.value);
    draw(i.id); on(st);
  });
  draw();
}
