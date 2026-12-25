import { expect, test } from '@playwright/test';
import path from 'node:path';
const at = (p: string) => 'file://' + path.resolve('dist-hors-ligne', p);
test('le site s’ouvre d’un double-clic, sans serveur', async ({ page }) => {
  test.setTimeout(60_000);
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => m.type() === 'error' && bad.push(m.text())); page.on('requestfailed', (r) => bad.push('échec ' + r.url()));
  await page.goto(at('index.html')); expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px "Instrument Sans"') && [...document.fonts].some((f) => f.status === 'loaded')))).toBe(true);
  await page.getByRole('link', { name: 'Voir les sièges', exact: true }).click(); await expect(page.locator('.grid .card').first()).toBeVisible();
  await page.locator('.filters summary', { hasText: 'Accoudoirs' }).click(); await page.locator('.filters label.fv', { hasText: '4D' }).first().click(); await page.keyboard.press('Escape'); await expect(page).toHaveURL(/bras=4D/);
  await page.locator('.grid .card h2 a, .grid .card h3 a').first().click(); await page.getByText('Avec appui-tête', { exact: true }).first().click(); await page.locator('.buy [data-buy]').click();
  await page.locator('dialog#cart').getByRole('link', { name: /prix|Commander/ }).click(); await expect(page.locator('#f-nom')).toBeVisible(); await expect(page.locator('.sum')).toContainText('Rhea');
  await page.goto(at('produit/table-ms/index.html') + '#3d'); await expect(page.locator('.vue3 canvas')).toBeVisible({ timeout: 20_000 });
  await page.goto(at('index.html')); await page.keyboard.press('/'); await page.keyboard.type('caisson'); await page.locator('#find .sugg a').first().click(); await expect(page.locator('h1')).toContainText(/caisson/i);
  expect(bad).toEqual([]);
});
