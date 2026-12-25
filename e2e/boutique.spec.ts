import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
const sent = async (p: Page) => { await p.addInitScript(() => { (window as any).opened = []; window.open = ((u: string) => { (window as any).opened.push(u); return null; }) as any; }); };
const lastMessage = (p: Page) => p.evaluate(() => { const u = (window as any).opened.at(-1) as string; return { url: u, text: new URL(u).searchParams.get('text') ?? '' }; });

test('de la fiche au message WhatsApp', async ({ page }) => {
  await sent(page); await page.goto('/produit/rhea/');
  await page.getByText('Avec appui-tête', { exact: true }).first().click();
  await expect(page).toHaveURL(/ref=/);
  const ref = await page.locator('[data-ref]').first().textContent();
  await page.locator('.buy .qty button').last().click();
  await page.locator('.buy [data-buy]').click();
  await expect(page.locator('dialog#cart')).toBeVisible();
  await expect(page.locator('dialog#cart')).toContainText('Rhea');
  await page.locator('dialog#cart').getByRole('link', { name: /prix|Commander/ }).click();
  await expect(page).toHaveURL(/\/commande\//);
  await page.locator('[data-send=whatsapp]').first().click();
  await expect(page.locator('.errs')).toBeVisible(); await expect(page.locator('#f-nom')).toBeFocused();
  expect(await page.evaluate(() => (window as any).opened.length)).toBe(0);
  await page.locator('label', { hasText: 'Une entreprise' }).click();
  await page.fill('#f-nom', 'Essai Client'); await page.fill('#f-tel', '29754684'); await page.fill('#f-societe', 'Atelier Essai');
  await page.selectOption('#f-gouvernorat', 'Sfax'); await page.fill('#f-ville', 'Sakiet Ezzit'); await page.fill('#f-message', 'Troisième étage & ascenseur');
  await page.locator('[data-send=whatsapp]').first().click();
  const m = await lastMessage(page);
  expect(m.url).toContain('wa.me/21629754684');
  for (const x of [ref!, 'Atelier Essai', 'Sakiet Ezzit', '+216 29 754 684', 'Troisième étage & ascenseur']) expect(m.text).toContain(x);
  expect(m.text).toMatch(/2/); expect(m.text).not.toMatch(/undefined|null|NaN/);
  await expect(page.getByRole('heading', { name: 'Votre message est prêt' })).toBeVisible();
  await page.goto('/panier/'); await expect(page.locator('.lines li')).toHaveCount(1); // le panier reste tant que rien n'est confirmé
  await page.goto('/commande/'); await expect(page.locator('#f-nom')).toHaveValue('Essai Client');
  await page.locator('[data-send=whatsapp]').first().click(); await page.locator('[data-yes]').click();
  await page.goto('/panier/'); await expect(page.getByText('Votre panier est vide')).toBeVisible();
});

test('retrait au showroom : pas d’adresse demandée', async ({ page }) => {
  await sent(page); await page.goto('/produit/cabine-silen/'); await page.locator('.buy [data-buy]').click(); await page.goto('/commande/');
  await page.locator('label', { hasText: 'Retrait au showroom' }).click(); await expect(page.locator('#f-ville')).toBeHidden();
  await page.fill('#f-nom', 'Essai'); await page.fill('#f-tel', '+33 6 12 34 56 78'); await page.locator('[data-send=whatsapp]').first().click();
  expect((await lastMessage(page)).text).toMatch(/[Rr]etrait/);
});

test('filtres, adresse partageable et retour arrière', async ({ page }) => {
  await page.goto('/sieges/travail/'); const all = await page.locator('.grid .card:visible').count();
  await page.locator('.filters summary', { hasText: 'Accoudoirs' }).click(); const box = page.locator('.filters label.fv', { hasText: '4D' }).first(); const n = +(await box.locator('.q').textContent())!;
  await box.click(); await expect(page).toHaveURL(/bras=4D/); await expect(page.locator('.grid .card:visible')).toHaveCount(n); expect(n).toBeLessThan(all);
  await expect(page.locator('.cnt')).toContainText(String(n));
  await page.locator('.grid .card h2 a, .grid .card h3 a').first().click(); await expect(page).toHaveURL(/produit/); await page.goBack();
  await expect(page.locator('.grid .card:visible')).toHaveCount(n);
  await page.reload(); await expect(page.locator('.grid .card:visible')).toHaveCount(n);
  await page.locator('.on button').first().click(); await expect(page.locator('.grid .card:visible')).toHaveCount(all);
});

test('filtres sur téléphone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/sieges/travail/');
  await page.locator('[data-fopen]').click(); const d = page.locator('dialog#filtres'); await expect(d).toBeVisible();
  await d.locator('label.fv', { hasText: 'Réglable' }).first().click(); const t = await d.locator('[data-apply]').textContent(); const n = +t!.match(/\d+/)![0];
  await d.locator('[data-apply]').click(); await expect(d).toBeHidden(); await expect(page.locator('.grid .card:visible')).toHaveCount(n);
});

test('tri par longueur', async ({ page }) => {
  await page.goto('/tables-de-reunion/'); const first = await page.locator('.grid .card a').first().textContent();
  await page.locator('[data-sort]').selectOption('court'); await expect(page.locator('.grid .card a').first()).not.toHaveText(first!);
});

test('recherche au clavier', async ({ page }) => {
  await page.goto('/'); await page.keyboard.press('/'); const i = page.locator('#find input'); await expect(i).toBeFocused();
  await i.fill('bibliotheque'); await expect(page.locator('#find .sugg a').first()).toContainText('Bibliothèque'); await i.press('Enter');
  await expect(page).toHaveURL(/recherche\/\?q=/); await expect(page.locator('h1')).toContainText('résultat'); await expect(page.locator('.card').first()).toBeVisible();
  await page.goto('/recherche/?q=<img src=x onerror=alert(1)>'); await expect(page.locator('h1')).toContainText('Aucun résultat');
});

test('favoris et comparaison', async ({ page }) => {
  await page.goto('/sieges/travail/'); const cards = page.locator('.grid .card');
  await cards.nth(0).locator('[data-fav]').click(); await expect(cards.nth(0).locator('[data-fav]')).toHaveAttribute('aria-pressed', 'true');
  for (const k of [0, 1]) { await cards.nth(k).hover(); await cards.nth(k).locator('[data-cmp]').click(); }
  await page.locator('.cmpbar a').click(); await expect(page.locator('.cmpt th[scope=col]')).toHaveCount(2);
  const rows = await page.locator('.cmpt tbody tr').count(); await page.locator('[data-diff]').check(); expect(await page.locator('.cmpt tbody tr').count()).toBeLessThanOrEqual(rows);
  await page.goto('/favoris/'); await expect(page.locator('.card')).toHaveCount(1);
});

test('panier : quantité, retrait, annulation', async ({ page }) => {
  await page.goto('/produit/caisson-h0/').catch(() => {}); if (!(await page.locator('.buy').count())) await page.goto('/produit/rhea/');
  await page.locator('.buy [data-buy]').click(); await page.goto('/panier/');
  await page.locator('.lines .qty button').last().click(); await expect(page.locator('.lines .qty input')).toHaveValue('2');
  await page.locator('.lines').getByRole("button", { name: /^Retirer/ }).click(); await expect(page.getByText('Votre panier est vide')).toBeVisible();
  await page.locator('.toast').getByRole('button', { name: 'Annuler' }).click(); await expect(page.locator('.lines li')).toHaveCount(1);
});

test('prix d’exemple : visibles, signalés, jamais envoyés', async ({ page }) => {
  await sent(page); await page.goto('/produit/rhea/'); await page.locator('[data-demo]').click();
  await expect(page.locator('[data-pp]')).toContainText('exemple'); await page.locator('.buy [data-buy]').click(); await page.goto('/commande/');
  await expect(page.locator('.sum')).toContainText('exemple'); await page.locator('label', { hasText: 'Retrait au showroom' }).click(); await page.fill('#f-nom', 'Essai'); await page.fill('#f-tel', '29754684');
  await page.locator('[data-send=whatsapp]').first().click(); expect((await lastMessage(page)).text).not.toMatch(/1.?000/);
  await page.locator('[data-demo]').click(); await page.goto('/sieges/'); await expect(page.locator('.card').first()).toContainText('Prix sur demande');
});

test('accueil : postes, réglages, salle', async ({ page }) => {
  await page.goto('/'); const c = page.locator('[data-composer]');
  await c.getByText('6 places', { exact: true }).click(); await expect(c.locator('[data-places]')).toHaveAttribute('data-places', '6'); await c.getByText('Seagull', { exact: true }).click();
  await c.locator('[data-go]').click(); await expect(page.locator('dialog#cart')).toContainText('Seagull'); await page.goto('/panier/'); await expect(page.locator('.lines li')).toHaveCount(3);
  await page.goto('/'); const s = page.locator('[data-settings]'); await s.getByText('Appui-tête', { exact: true }).click(); await expect(s.locator('[data-all]')).toContainText(/\d+/); expect(await s.locator('.card').count()).toBeGreaterThan(0);
  const href = await s.locator('[data-all]').getAttribute('href'); const n = +(await s.locator('[data-all]').textContent())!.match(/\d+/)![0]; await page.goto(href!); await expect(page.locator('.grid .card:visible')).toHaveCount(n);
  await page.goto('/'); await page.locator('[name=sl]').fill('250'); await expect(page.locator('[data-ol]')).toHaveText('2,5 m'); const r = page.locator('[data-room]');
  await expect(r.locator('.v3d.on').or(r.locator('[data-plan] svg'))).toBeVisible({ timeout: 20000 });
  await page.locator('[name=sl]').fill('600'); await expect(r.locator('[data-found]')).toContainText('Table 1 sur'); const nom = await r.locator('h3').textContent();
  await r.getByRole('button', { name: 'Table suivante' }).click(); await expect(r.locator('[data-found]')).toContainText('Table 2 sur'); await expect(r.locator('h3')).not.toHaveText(nom!);
  await expect(r.getByRole('button', { name: 'Table suivante' })).toBeFocused(); await r.locator('h3 a').click(); await expect(page).toHaveURL(/\/produit\//);
});

test('« Faites-la tourner » : la carte devient une vue 3D, une seule à la fois', async ({ page }) => {
  await page.goto('/'); const b = page.locator('[data-rail="3d"] [data-tourner]'); await b.nth(0).click(); await expect(page.locator('.vif.on')).toHaveCount(1, { timeout: 20000 }); await expect(page).toHaveURL(/\/$/);
  await b.nth(1).click(); await expect(b.nth(0)).toHaveAttribute('aria-pressed', 'false'); await expect(b.nth(1)).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('.vif')).toHaveCount(1);
  await page.locator('[data-rail="3d"] .p3 > a').nth(0).click(); await expect(page).toHaveURL(/#3d$/);
  await page.goto('/sieges/'); const c = page.locator('.card [data-tourner]').first(); await c.click(); await expect(page.locator('.card .vif.on')).toHaveCount(1, { timeout: 20000 }); await expect(page).toHaveURL(/\/sieges\/$/); await c.click(); await expect(page.locator('.vif')).toHaveCount(0);
});

test('trouver mon siège', async ({ page }) => {
  await page.goto('/trouver-mon-siege/'); const n0 = await page.locator('[data-count]').textContent();
  await page.getByText('Réglables partout (4D)').click(); await expect(page.locator('[data-count]')).not.toHaveText(n0!);
  await page.getByText('Une salle de formation').click(); await expect(page.locator('legend', { hasText: 'Pour prendre des notes' })).toBeVisible(); expect(await page.locator('.card').count()).toBeGreaterThan(0);
  await page.reload(); await expect(page.locator('legend', { hasText: 'Pour prendre des notes' })).toBeVisible();
});

test('projet : message complet', async ({ page }) => {
  await sent(page); await page.goto('/projet/'); await page.getByText('Salle de réunion', { exact: true }).click(); await page.fill('#f-postes', '12'); await page.fill('#f-nom', 'Essai'); await page.fill('#f-tel', '29754684');
  await page.locator('[data-send=whatsapp]').click(); const { text } = await lastMessage(page); for (const x of ['Salle de réunion', '12', 'Essai']) expect(text).toContain(x);
});

test('menu du téléphone et clavier', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/'); await page.locator('.burger').click(); await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.locator('#menu')).toBeHidden(); await expect(page.locator('.burger')).toBeFocused();
  await page.locator('.burger').click(); await page.locator('#menu').getByRole('link', { name: 'Rangements' }).click(); await expect(page.locator('h1')).toHaveText('Rangements');
});
test('galerie et photo agrandie', async ({ page }) => {
  await page.goto('/produit/arno/'); await page.locator('.thumbs button').nth(1).click(); await expect(page.locator('.thumbs button').nth(1)).toHaveAttribute('aria-current', 'true');
  await page.locator('.stage .zoom').click(); await expect(page.locator('#zoom img')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('#zoom')).toBeHidden();
});

// ————— Pannes déjà rencontrées —————
const fill = (p: Page, l: unknown) => p.addInitScript((v) => { if (!sessionStorage.getItem('deja')) { localStorage.setItem('panier', JSON.stringify(v)); sessionStorage.setItem('deja', '1'); } }, l);
const TWO = [{ s: 'rhea', r: 'RHEA-GMW', c: 'Bleu-gris', q: 1 }, { s: 'caisson-h0', r: 'H0-C2', c: '', q: 2 }];
test('taper une quantité puis cliquer tout de suite', async ({ page }) => {
  await fill(page, TWO); await page.goto('/panier/'); await page.locator('.lines .qty input').first().fill('5');
  await page.locator('.sum a[data-cta]').click(); await expect(page).toHaveURL(/commande/); await expect(page.locator('.sum')).toContainText('7');
  await page.goto('/panier/'); await page.locator('.lines .qty input').first().fill('3'); await page.locator('.lines [data-rm]').first().click(); await expect(page.locator('.lines .ln')).toHaveCount(1);
});
test('panier vidé ailleurs : la commande et la page suivent', async ({ page, context }) => {
  await sent(page); await fill(page, TWO); await page.goto('/commande/'); const other = await context.newPage(); await other.goto('/panier/');
  await other.locator('.lines [data-rm]').first().click(); await expect(page.locator('[data-sum] li')).toHaveCount(1);
  await page.locator('[data-open=cart]').first().click(); await page.locator('dialog#cart [data-rm]').click(); await page.keyboard.press('Escape'); await expect(page.locator('main')).toContainText('Votre panier est vide');
  await expect(other.getByText('Votre panier est vide')).toBeVisible();
});
for (const v of ['null', '{}', '[null]', '[{"s":"rhea","r":"RHEA-GMW","c":"Bleu-gris","q":"3"}]', 'x'])
  test(`mémoire abîmée ${v}`, async ({ page }) => {
    const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.addInitScript((x) => { for (const k of ['panier', 'favoris', 'comparer']) localStorage.setItem(k, x); }, v);
    for (const u of ['/', '/panier/', '/favoris/', '/comparer/']) await page.goto(u); expect(bad).toEqual([]); await expect(page.locator('body')).not.toContainText('NaN');
  });
test('navigateur qui bloque la mémoire', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqué'); } }); });
  await page.goto('/produit/rhea/'); await page.locator('.buy [data-buy]').click(); await expect(page.locator('dialog#cart')).toContainText('Rhea');
});
test('la couleur filtrée suit jusqu’au panier', async ({ page }) => {
  await page.goto('/sieges/travail/?couleur=Jaune'); await page.locator('.card', { has: page.getByRole('link', { name: 'Allen', exact: true }) }).locator('.add').click();
  await expect(page.locator('#quick input[data-colour]:checked')).toHaveValue(/[Jj]aune/);
});
test('projet : les besoins restent après un rechargement, nombres vérifiés', async ({ page }) => {
  await page.goto('/projet/'); await page.locator('label', { hasText: 'Rangements' }).click(); await page.getByText('Salle de réunion', { exact: true }).click(); await page.reload();
  await expect(page.locator('.preview')).toHaveText(/Salle de réunion/); await page.fill('#f-postes', '-5'); await page.locator('[data-send=whatsapp]').click(); await expect(page.locator('#e-postes')).toBeVisible();
});

// ————— Vue 3D —————
test('vue 3D : s’ouvre, tourne, montre les cotes, revient aux photos', async ({ page }) => {
  await page.goto('/produit/table-ms/'); await page.getByRole('button', { name: 'Vue 3D' }).click();
  const v = page.locator('.vue3'); await expect(v.locator('canvas')).toBeVisible({ timeout: 20_000 }); await expect(page).toHaveURL(/#3d/);
  await expect.poll(() => v.locator('canvas').screenshot().then((b) => b.length), { timeout: 15_000 }).toBeGreaterThan(6000);
  const avant = await v.locator('canvas').screenshot(), b = (await v.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 - 220, b.y + b.height / 2, { steps: 8 }); await page.mouse.up();
  await expect.poll(async () => Buffer.compare(avant, await v.locator('canvas').screenshot())).not.toBe(0);
  await page.locator('[data-cotes]').click(); await expect(v).toContainText(/360/);
  await page.getByRole('button', { name: 'Photos' }).click(); await expect(v).toBeHidden();
});
test('vidéo : se lit, saute à un moment, laisse la place à la 3D et aux photos', async ({ page }) => {
  // Le petit serveur des tests ne sait pas envoyer un morceau de fichier, ce qu'un vrai hébergement fait : on le fait ici.
  await page.route('**/videos/*.mp4', async (r) => {
    const b = fs.readFileSync(`dist${new URL(r.request().url()).pathname}`), [, x = '0', y] = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range ?? '') ?? [], fin = y ? +y : b.length - 1;
    await r.fulfill({ status: 206, contentType: 'video/mp4', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${x}-${fin}/${b.length}` }, body: b.subarray(+x, fin + 1) });
  });
  await page.goto('/produit/rhea/'); await page.getByRole('button', { name: 'Vidéo', exact: true }).click(); await expect(page).toHaveURL(/#video/);
  const v = page.locator('[data-film] video'), t = () => v.evaluate((x: HTMLVideoElement) => x.currentTime);
  await expect.poll(t).toBeGreaterThan(.2); await expect(page.locator('[data-lire]')).toBeHidden(); await expect(page.locator('.stage')).toBeHidden();
  await page.getByRole('button', { name: /Inclinaison/ }).click(); await expect.poll(t).toBeGreaterThan(13.3); await expect(page.locator('.moments [aria-current]')).toContainText('Inclinaison');
  await page.getByRole('button', { name: 'Vue 3D' }).click(); await expect(page.locator('.vue3 canvas')).toBeVisible({ timeout: 20_000 }); await expect(page.locator('[data-film]')).toBeHidden(); expect(await v.evaluate((x: HTMLVideoElement) => x.paused)).toBe(true);
  await page.locator('.thumbs button').nth(1).click(); await expect(page.locator('.stage')).toBeVisible(); await expect(page).not.toHaveURL(/#/);
});

test('vidéo seule : pas de bouton 3D, et retour aux photos si le fichier manque', async ({ page }) => {
  await page.route('**/videos/*.mp4', (r) => r.abort()); await page.goto('/produit/ara/#video');
  await expect(page.locator('[data-film]')).toBeVisible(); await expect(page.getByRole('button', { name: 'Vue 3D' })).toHaveCount(0);
  await page.locator('[data-lire]').click(); await expect(page.locator('.stage')).toBeVisible(); await expect(page.locator('#say')).toContainText('La vidéo n’a pas pu se charger');
});

test('accueil : 3D ou vidéo au choix, partenaires et témoignages', async ({ page }) => {
  await page.goto('/'); const z = page.locator('[data-voir]'); await expect(z.locator('[data-rail="3d"]')).toBeVisible();
  await z.locator('label', { hasText: 'Vidéo' }).click(); await expect(z.locator('[data-rail="3d"]')).toBeHidden(); await expect(z.locator('[data-rail=video] a')).toHaveCount(4);
  await z.locator('[data-rail=video] a', { hasText: 'Rhea' }).click(); await expect(page).toHaveURL(/produit\/rhea\/#video/); await expect(page.locator('[data-film]')).toBeVisible();
});

test('rangées : flèches, glisser à la souris, avis entier, listes complètes', async ({ page }) => {
  await page.goto('/'); const x = (l: Locator) => l.locator('[data-piste]').evaluate((e) => e.scrollLeft);
  /* Avec PUBLIC_EXEMPLES=1, les marques et les avis débordent aussi. */
  const bcp = await page.locator('#toutes-marques').count() > 0;
  for (const r of ['[data-voir] [data-rail="3d"]', ...(bcp ? ['[data-marques] .rangee', '[data-avis] .rangee'] : [])]) {
    const l = page.locator(r); await l.scrollIntoViewIfNeeded(); const [av, ap] = [l.locator('[data-va="-1"]'), l.locator('[data-va="1"]')];
    await expect(av).toBeDisabled(); await ap.click(); await expect.poll(() => x(l)).toBeGreaterThan(400); await expect(av).toBeEnabled();
    for (let i = 0; i < 6 && await ap.isEnabled(); i++) await ap.click(); await expect(ap).toBeDisabled();
    await expect.poll(() => l.locator('[data-piste]').evaluate((e) => e.scrollWidth - e.clientWidth - e.scrollLeft)).toBeLessThan(4);
    for (let i = 0; i < 8 && await av.isEnabled(); i++) await av.click(); await expect.poll(() => x(l)).toBeLessThan(4);
  }
  const m = page.locator(bcp ? '[data-marques] .rangee' : '[data-voir] [data-rail="3d"]'); await m.scrollIntoViewIfNeeded(); const b = (await m.boundingBox())!, y = b.y + b.height * .5;
  await page.mouse.move(b.x + 200, y); await page.mouse.down(); await page.mouse.move(b.x + 120, y, { steps: 4 }); await page.mouse.move(b.x - 20 + 40, y, { steps: 6 }); await page.mouse.up();
  await expect.poll(() => x(m)).toBeGreaterThan(100); await expect(page).toHaveURL(/\/$/);
  if (bcp) await page.getByRole('button', { name: 'Voir les 15 marques' }).click(); if (bcp) await expect(page.locator('.mur li:visible')).toHaveCount(15); else await expect(page.locator('[data-marques] .cde')).toBeHidden(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Lire la suite de l’avis de Mohamed Njeh' }).click(); await expect(page.locator('#tous-avis [data-a="0"]')).toBeInViewport(); await page.keyboard.press('Escape');
  if (bcp) await page.getByRole('button', { name: 'Lire les 14 avis' }).click(); if (bcp) await expect(page.locator('#tous-avis figure')).toHaveCount(14);
});

for (const width of [1280, 1920]) test(`accueil : toutes les sections ont la même largeur (${width})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 }); await page.goto('/');
  const l = await page.locator('main > section').evaluateAll((e) => [...new Set(e.map((x) => { const r = (x.querySelector('.rangee, .plan, .duel, .compo, .booth, .salle, .steps, .duo, .rail') ?? x).getBoundingClientRect(); return x.matches('[data-avis]') ? '' : `${Math.round(r.left)} ${Math.round(r.right)}`; }).filter(Boolean))]);
  expect(l).toHaveLength(1); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('panier latéral : « Voir le panier » ouvre une page complète, avec ses styles', async ({ page }) => {
  await page.goto('/produit/cabine-silen/'); await page.getByRole('button', { name: 'Ajouter au panier' }).first().click(); await expect(page.locator('#cart')).toBeVisible(); await page.goto('/commande/');
  await page.locator('.cartl').click(); await page.getByRole('link', { name: 'Voir le panier' }).click(); await expect(page).toHaveURL(/\/panier\/$/);
  await expect(page.locator('.lines .ln')).toHaveCount(1); await expect(page.locator('.head .logo')).toHaveJSProperty('clientHeight', await page.locator('.head .logo').evaluate((e) => Math.min(60, e.clientHeight)));
  const f = await page.locator('link[rel=stylesheet], script[src]').evaluateAll((e) => e.map((x) => (x as HTMLLinkElement).href || (x as HTMLScriptElement).src));
  for (const u of f) { expect(u).toMatch(/_astro\/\w+\.[\w-]{8}\.(css|js)$/); expect((await page.request.get(u)).status()).toBe(200); }
});

test('contenu fictif : toujours signalé, jamais compté dans la note', async ({ page }) => {
  await page.goto('/'); const n = await page.locator('.lus .ex').count(); expect([0, 12]).toContain(n); await expect(page.locator('.lus figure')).toHaveCount(2 + n); await expect(page.locator('.marques li')).toHaveCount(3 + n); await expect(page.locator('.marques .ex')).toHaveCount(n);
  await expect(page.locator('.note')).toContainText('Moyenne de 2 avis clients'); await expect(page.locator('.proto')).toHaveCount(0);
});

test('partenaire : ouvre les produits de la marque', async ({ page }) => {
  await page.goto('/'); await page.locator('.marques a').first().click(); await expect(page).toHaveURL(/q=Diemme/); await expect(page.locator('.card')).toHaveCount(9);
});

test('sans WebGL : les photos restent, pas de bouton 3D mort', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: any[]) { return /webgl/.test(t) ? null : (g as any).call(this, t, ...a); } as any; });
  await page.goto('/produit/rhea/#3d'); await expect(page.locator('.stage img').first()).toBeVisible(); await expect(page.getByRole('button', { name: 'Vue 3D' })).toBeHidden();
  await page.goto('/'); await expect(page.locator('.etude img').first()).toBeVisible();
});

// ————— Envoi au back-office —————
const API = 'https://api.exemple.invalid';
/** Branche le site sur un faux back-office, comme le ferait PUBLIC_API_URL. */
async function api(page: Page, rep: (n: number, corps: any, cle: string) => { status: number; json?: unknown } | null) {
  const vus: { corps: any; cle: string }[] = [];
  await page.route(/\.html$|\/$|\/(\?.*)?$/, async (r) => { if (r.request().resourceType() !== 'document') return r.fallback(); const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('<body ', `<body data-api="${API}" `) }); });
  await page.route(`${API}/**`, async (r) => {
    const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
    const corps = r.request().postDataJSON(), cle = r.request().headers()['idempotency-key']; vus.push({ corps, cle });
    const o = rep(vus.length, corps, cle); if (!o) return r.abort(); await r.fulfill({ status: o.status, headers: h, json: o.json ?? {} });
  });
  return vus;
}
const remplir = async (p: Page) => { await p.locator('label', { hasText: 'Retrait au showroom' }).click(); await p.fill('#f-nom', 'Essai Client'); await p.fill('#f-tel', '29754684'); };

test('commande envoyée au back-office : référence affichée, panier vidé', async ({ page }) => {
  const vus = await api(page, () => ({ status: 201, json: { reference: 'OS-77' } })); await fill(page, TWO); await page.goto('/commande/'); await remplir(page);
  await page.getByRole('button', { name: 'Envoyer ma demande' }).click(); await expect(page.getByRole('heading', { name: 'Demande reçue' })).toBeFocused(); await expect(page.locator('main')).toContainText('OS-77');
  expect(vus).toHaveLength(1); expect(vus[0].cle).toMatch(/^[0-9a-f-]{36}$/); expect(vus[0].corps).toMatchObject({ type: 'commande', client: { nom: 'Essai Client', telephone: '+216 29 754 684', email: null }, reception: { mode: 'retrait', ville: null }, siteWeb: '', lignes: [{ reference: 'RHEA-GMW', quantite: 1, prixAffiche: null }, { reference: 'H0-C2', quantite: 2 }] });
  await page.goto('/panier/'); await expect(page.getByText('Votre panier est vide')).toBeVisible();
});
test('panne puis nouvel essai : même clé, panier gardé, pas de faux succès', async ({ page }) => {
  const vus = await api(page, (n) => (n === 1 ? { status: 503 } : n === 2 ? null : n === 3 ? { status: 200 } : { status: 201, json: { reference: 'OS-78' } })); await fill(page, TWO); await page.goto('/commande/'); await remplir(page);
  const b = page.locator('[data-send=site]');
  for (let i = 1; i <= 3; i++) { await b.click(); await expect.poll(() => vus.length).toBe(i); await expect(page.locator('[data-alerte]')).toContainText('n’a pas confirmé'); await expect(b).toHaveText('Réessayer'); await expect(page.locator('[data-sum] li')).toHaveCount(2); }
  await b.click(); await expect(page.locator('main')).toContainText('OS-78'); expect(new Set(vus.map((x) => x.cle)).size).toBe(1);
});
test('champ refusé par le back-office : montré sur le champ, nouvelle clé après correction', async ({ page }) => {
  const vus = await api(page, (n) => (n === 1 ? { status: 422, json: { erreurs: [{ champ: 'client.telephone', message: 'Ce numéro n’existe pas.' }] } } : { status: 201, json: { reference: 'OS-79' } })); await fill(page, TWO); await page.goto('/commande/'); await remplir(page);
  await page.locator('[data-send=site]').click(); await expect(page.locator('#e-tel')).toHaveText('Ce numéro n’existe pas.'); await expect(page.locator('#f-tel')).toBeFocused();
  await page.fill('#f-tel', '20123456'); await page.keyboard.press('Enter'); await expect(page.locator('main')).toContainText('OS-79'); expect(vus).toHaveLength(2); expect(vus[0].cle).not.toBe(vus[1].cle);
});
test('double clic : une seule demande', async ({ page }) => {
  const vus = await api(page, () => ({ status: 201, json: { reference: 'OS-80' } })); await fill(page, TWO); await page.goto('/commande/'); await remplir(page);
  await page.locator('[data-send=site]').dblclick(); await expect(page.locator('main')).toContainText('OS-80'); expect(vus).toHaveLength(1);
});
test('projet envoyé au back-office', async ({ page }) => {
  const vus = await api(page, () => ({ status: 201, json: { reference: 'OS-81' } })); await page.goto('/projet/'); await page.getByText('Salle de réunion', { exact: true }).click(); await page.fill('#f-postes', '12'); await page.fill('#f-nom', 'Essai'); await page.fill('#f-tel', '29754684');
  await page.locator('[data-send=site]').click(); await expect(page.locator('main')).toContainText('OS-81'); expect(vus[0].corps).toMatchObject({ type: 'projet', projet: { besoins: ['Salle de réunion'], postes: 12, surface: null } });
});
test('maquette sans back-office : la demande est montrée, rien ne part, le panier reste', async ({ page }) => {
  const dehors: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') dehors.push(r.url()); }); await fill(page, TWO); await page.goto('/commande/'); await remplir(page);
  await page.locator('[data-send=site]').click(); await expect(page.locator('main')).toContainText('rien n’a été envoyé ni enregistré'); await expect(page.locator('.recu')).toContainText('RHEA-GMW'); expect(dehors).toEqual([]);
  await page.getByRole('button', { name: 'Revenir à ma demande' }).click(); await expect(page.locator('#f-nom')).toHaveValue('Essai Client'); await expect(page.locator('[data-sum] li')).toHaveCount(2);
});
