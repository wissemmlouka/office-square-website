import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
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
  const box = page.locator('.filters label.fv', { hasText: '4D' }).first(); const n = +(await box.locator('.q').textContent())!;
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

test('accueil : postes, réglages, salle, cloison', async ({ page }) => {
  await page.goto('/'); const c = page.locator('[data-composer]');
  await c.getByText('6 places', { exact: true }).click(); await expect(c.locator('.seats img')).toHaveCount(6); await c.getByText('Seagull', { exact: true }).click();
  await c.locator('[data-go]').click(); await expect(page.locator('dialog#cart')).toContainText('Seagull'); await page.goto('/panier/'); await expect(page.locator('.lines li')).toHaveCount(3);
  await page.goto('/'); const s = page.locator('[data-settings]'); await s.getByText('Appui-tête', { exact: true }).click(); await expect(s.locator('[data-all]')).toContainText(/\d+/); expect(await s.locator('.card').count()).toBeGreaterThan(0);
  const href = await s.locator('[data-all]').getAttribute('href'); const n = +(await s.locator('[data-all]').textContent())!.match(/\d+/)![0]; await page.goto(href!); await expect(page.locator('.grid .card:visible')).toHaveCount(n);
  await page.goto('/'); await page.locator('[name=sl]').fill('250'); await expect(page.locator('[data-ol]')).toHaveText('2,5 m'); await expect(page.locator('[data-plan] svg')).toBeVisible();
  const bar = page.locator('.hero .bar'); await bar.focus(); const v = +(await bar.getAttribute('aria-valuenow'))!; await page.keyboard.press('ArrowLeft'); expect(+(await bar.getAttribute('aria-valuenow'))!).toBeLessThan(v);
  const box = (await bar.boundingBox())!; await page.mouse.move(box.x + 24, box.y + 200); await page.mouse.down(); await page.mouse.move(box.x - 300, box.y + 200, { steps: 6 }); await page.mouse.up(); expect(+(await bar.getAttribute('aria-valuenow'))!).toBeLessThan(55);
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
test('glisser vers le haut sur la cloison fait défiler la page', async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4411' }); const page = await c.newPage(); await page.goto('/');
  const bar = page.locator('.hero .bar'), v = await bar.getAttribute('aria-valuenow'), b = (await bar.boundingBox())!, s = await c.newCDPSession(page), x = b.x + 24, touch = (type: string, y?: number) => s.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: y == null ? [] : [{ x, y }] });
  await touch('touchStart', 650); for (let y = 640; y >= 420; y -= 20) await touch('touchMove', y); await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(80); expect(await bar.getAttribute('aria-valuenow')).toBe(v); await c.close();
});
test('la couleur filtrée suit jusqu’au panier', async ({ page }) => {
  await page.goto('/sieges/travail/?couleur=Jaune'); await page.locator('.card', { has: page.getByRole('link', { name: 'Allen', exact: true }) }).locator('.add').click();
  await expect(page.locator('#quick input[data-colour]:checked')).toHaveValue(/[Jj]aune/);
});
test('projet : les besoins restent après un rechargement, nombres vérifiés', async ({ page }) => {
  await page.goto('/projet/'); await page.locator('label', { hasText: 'Rangements' }).click(); await page.getByText('Salle de réunion', { exact: true }).click(); await page.reload();
  await expect(page.locator('.preview')).toHaveText(/Salle de réunion/); await page.fill('#f-postes', '-5'); await page.locator('[data-send=whatsapp]').click(); await expect(page.locator('#e-postes')).toBeVisible();
});
