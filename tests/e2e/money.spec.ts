import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signUp } from './helpers';

async function checkScreen(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
}

test('spending over the budget is shown plainly', async ({ page }) => {
  await signUp(page);
  await page.goto('/money');
  await page.getByLabel('Monthly health budget in pesos').fill('1000');
  await page.getByRole('button', { name: 'Save budget' }).click();
  await expect(page.getByText('Budget: ₱1,000.00')).toBeVisible();
  await page.getByLabel('Amount in pesos').fill('1500');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Health spending is ₱500.00 over your budget this month.')).toBeVisible();
  await checkScreen(page);
});

test('meal ideas come with an allergy reminder', async ({ page }) => {
  await signUp(page);
  await page.goto('/meals');
  await page.getByRole('button', { name: 'Suggest meals' }).click();
  await expect(page.getByText('Save your food budget and household size first.')).toBeVisible();
  await page.getByLabel('Food budget for one day, in pesos').fill('400');
  await page.getByLabel('How many people eat at home?').fill('4');
  await page.getByRole('button', { name: 'Save', exact: true }).first().click();
  await page.locator('summary').filter({ hasText: 'Liza' }).click();
  await page.getByLabel('Allergies (separate with commas)').fill('peanuts');
  await page.getByRole('button', { name: 'Save', exact: true }).last().click();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Suggest meals' }).click();
  await expect(page.getByRole('heading', { name: 'Tinola' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kare-kare' })).toHaveCount(0);
  await expect(page.getByText('Check every ingredient and label for allergies')).toBeVisible();
  await checkScreen(page);
});
