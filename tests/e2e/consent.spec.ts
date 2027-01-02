import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addMember, signUp } from './helpers';

async function checkScreen(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
}

test('a signed-out visitor is sent to sign in', async ({ page }) => {
  for (const path of ['/today', '/family', '/family/00000000-0000-0000-0000-000000000000', '/welcome']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test('a parent agrees on their own phone and records turn on', async ({ page, browser }) => {
  await signUp(page);
  await addMember(page, 'Nanay', 'Parent', 1960);
  await checkScreen(page);
  // One request for consent on this screen, not a second one in the setup guide.
  await expect(page.getByRole('region', { name: 'Getting set up' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Make a consent link' }).click();
  const url = await page.getByLabel('Consent link').inputValue();

  const parentPhone = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const parent = await parentPhone.newPage();
  const response = await parent.goto(url);
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  await expect(parent.getByText('Liza would like to use Alaga')).toBeVisible();
  await checkScreen(parent);
  await parent.getByRole('button', { name: 'I agree' }).click();
  await expect(parent.getByText('Your answer is saved')).toBeVisible();

  await parent.goto(url);
  await expect(parent.getByText('This link no longer works')).toBeVisible();
  await parentPhone.close();

  await page.reload();
  await expect(page.getByText('Records are on.')).toBeVisible();
});

test('a child unlocks after the guardian confirms', async ({ page }) => {
  await signUp(page);
  await addMember(page, 'Miguel', 'Child', 2019);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText('Records are on.')).toBeVisible();
});
