import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const now = async (page: Page) => +(await page.locator('.cloison .bar').getAttribute('aria-valuenow'))!;
const box = async (page: Page) => { const c = page.locator('.cloison'); await c.scrollIntoViewIfNeeded(); return (await c.boundingBox())!; };

for (const url of ['/', '/produit/wave/']) {
  test(`avant / après à la souris : ${url}`, async ({ page }) => {
    await page.goto(url); const b = await box(page), y = b.y + b.height / 2, v = await now(page);
    // Glisser depuis l’image, pas seulement depuis la poignée
    await page.mouse.move(b.x + b.width * .7, y); await page.mouse.down(); await page.mouse.move(b.x + b.width * .5, y, { steps: 6 }); await page.mouse.up();
    expect(Math.abs((await now(page)) - (v - 20))).toBeLessThanOrEqual(1);
    // Jusqu’au bout, même en sortant de l’image
    await page.mouse.move(b.x + b.width * .5, y); await page.mouse.down(); await page.mouse.move(b.x + b.width + 900, y, { steps: 6 }); await page.mouse.up(); expect(await now(page)).toBe(100);
    await page.mouse.move(b.x + 50, y); expect(await now(page)).toBe(100);
    await page.mouse.click(b.x + b.width * .3, y); expect(Math.abs((await now(page)) - 30)).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: 'En situation' }).click(); expect(await now(page)).toBe(0);
    await page.locator('.cloison .poignee').click(); expect(await now(page)).toBe(100);
  });
}
test('avant / après au clavier', async ({ page }) => {
  await page.goto('/'); const bar = page.locator('.cloison .bar'), v = await now(page); await bar.focus();
  await page.keyboard.press('ArrowLeft'); expect(await now(page)).toBe(v - 5);
  await page.keyboard.press('Home'); expect(await now(page)).toBe(0); await expect(bar).toHaveAttribute('aria-valuetext', 'En situation');
  await page.keyboard.press('Enter'); expect(await now(page)).toBe(100); await expect(bar).toHaveAttribute('aria-valuetext', 'Le siège seul');
});
test('la fiche n’est jamais cachée et tout tient dans l’écran', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); expect((await page.locator('.duel').boundingBox())!.height).toBeLessThanOrEqual(height - 120);
    for (const k of ['Home', 'End']) {
      await page.locator('.cloison .bar').press(k); const c = (await page.locator('.cloison').boundingBox())!, f = (await page.locator('.duel .facts').boundingBox())!;
      expect(f.x >= c.x + c.width - 1 || f.y >= c.y + c.height - 1).toBe(true); await expect(page.locator('.duel .facts li')).toHaveCount(4);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
test('avant / après au doigt : horizontal compare, vertical fait défiler', async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4411' }), page = await c.newPage(); await page.goto('/');
  await page.locator('.cloison').evaluate((e) => e.scrollIntoView({ block: 'center' })); const b = (await page.locator('.cloison').boundingBox())!, s = await c.newCDPSession(page), v = await now(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) => s.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: y! }] });
  const x = b.x + 200, y = b.y + b.height * .6;
  await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) await touch('touchMove', x + i * 12, y); await touch('touchEnd'); const moved = await now(page); expect(moved).toBeGreaterThan(v + 15);
  const top = await page.evaluate(() => scrollY); await touch('touchStart', x, y); for (let i = 1; i <= 10; i++) await touch('touchMove', x, y - i * 20); await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 80); expect(await now(page)).toBe(moved); await c.close();
});
test('avant / après accessible', async ({ page }) => {
  await page.goto('/'); expect((await new AxeBuilder({ page: page as never }).include('.duel').analyze()).violations.map((v) => v.id)).toEqual([]);
});
