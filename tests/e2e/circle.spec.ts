import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addMember, signUp } from './helpers';

test('the family circle draws in 3D, and a name opens that person after a swipe', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await signUp(page);
  await addMember(page, 'Nanay', 'Parent', 1960);
  await addMember(page, 'Miguel', 'Child', 2019);
  await page.goto('/today');

  const circle = page.getByRole('region', { name: 'Your family circle' });
  await expect(circle.locator('.circle-ready')).toBeVisible();
  const nanay = circle.getByRole('link', { name: 'Nanay' });
  await page.waitForTimeout(700);
  await circle.screenshot({ path: 'test-results/shots/circle-rest.png' });
  await circle.locator('.circle-stage').evaluate((node) => node.scrollIntoView({ block: 'center' }));
  const before = (await nanay.boundingBox())!;
  const stage = (await circle.locator('.circle-stage').boundingBox())!;
  await page.mouse.move(stage.x + 60, stage.y + 40);
  await page.mouse.down();
  await page.mouse.move(stage.x + 220, stage.y + 40, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(600);
  const after = (await nanay.boundingBox())!;
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(20);
  expect(page.url()).toContain('/today');

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.screenshot({ path: 'test-results/shots/circle.png' });
  // The orbs sway gently, so the target never holds perfectly still.
  await nanay.click({ force: true });
  await expect(page.getByRole('heading', { level: 1, name: 'Nanay' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('with reduced motion the circle holds still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signUp(page);
  await page.goto('/today');
  const stage = page.locator('.circle-ready');
  await expect(stage).toBeVisible();
  const first = await stage.screenshot();
  await page.waitForTimeout(800);
  expect((await stage.screenshot()).equals(first)).toBe(true);
});
