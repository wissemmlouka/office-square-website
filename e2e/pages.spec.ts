import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
const routes = fs.readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('index.html')).map((f) => '/' + f.replace(/index\.html$/, ''));
const groups = Array.from({ length: 8 }, (_, i) => routes.filter((_, k) => k % 8 === i));
groups.forEach((g, i) => test(`toutes les pages, groupe ${i + 1}`, async ({ page }) => {
  test.setTimeout(60_000); const bad: string[] = []; let at = '';
  page.on('pageerror', (e) => bad.push(`${at} ${e.message}`)); page.on('console', (m) => m.type() === 'error' && bad.push(`${at} ${m.text()}`)); page.on('response', (r) => r.status() >= 400 && bad.push(`${at} ${r.status()} ${r.url()}`));
  for (const r of g) for (const w of [320, 768, 1280]) {
    at = `${r} (${w})`; await page.setViewportSize({ width: w, height: 800 }); await page.goto(r);
    const o = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h1: [...document.querySelectorAll('h1')].filter((h) => h.checkVisibility()).length, bad: /undefined|NaN|\[object/.test(document.body.innerText) }));
    if (o.w > w) bad.push(`${at} déborde : ${o.w}`); if (o.h1 !== 1) bad.push(`${at} h1 : ${o.h1}`); if (o.bad) bad.push(`${at} texte cassé`);
  }
  expect(bad).toEqual([]);
}));
test('aucun lien ni image cassé', () => {
  const bad = new Set<string>();
  for (const r of routes) { const h = fs.readFileSync(`dist${r}index.html`, 'utf8'); const u = [...h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]).concat([...h.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(', ').map((x) => x.split(' ')[0]))); for (const x of u) if (!fs.existsSync('dist' + x + (x.endsWith('/') ? 'index.html' : ''))) bad.add(`${r} -> ${x}`); }
  expect([...bad]).toEqual([]);
});
for (const r of ['/', '/sieges/travail/', '/produit/rhea/', '/commande/', '/projet/', '/trouver-mon-siege/', '/conseils/regler-son-siege/', '/comparer/', '/showroom/', '/commander/']) for (const w of [390, 1366])
  test(`accessibilité ${r} ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 850 }); await page.addInitScript(() => { localStorage.setItem('panier', JSON.stringify([{ s: 'rhea', r: 'RHEA-GMW', c: '', q: 2 }])); localStorage.setItem('comparer', '["rhea","arno"]'); });
    await page.goto(r); const res = await new AxeBuilder({ page: page as any }).analyze();
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
