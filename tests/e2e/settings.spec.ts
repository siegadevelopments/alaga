import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addMember, signUp } from './helpers';

test('export, delete a member after typing their name, then delete the account', async ({ page }) => {
  await signUp(page);
  await addMember(page, 'Miguel', 'Child', 2019);
  await page.getByRole('link', { name: 'Settings' }).click();
  const miguel = page.getByRole('region', { name: 'Miguel' });

  const download = page.waitForEvent('download');
  await miguel.getByRole('link', { name: 'Download a copy' }).click();
  expect((await download).suggestedFilename()).toMatch(/^alaga-export-[0-9a-f-]+\.json$/);

  await miguel.getByText('Delete Miguel').click();
  await miguel.getByLabel('To confirm, type Miguel').fill('wrong');
  await miguel.getByRole('button', { name: 'Delete for good' }).click();
  await expect(miguel.getByText('Nothing was deleted.')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await miguel.getByLabel('To confirm, type Miguel').fill('Miguel');
  await miguel.getByRole('button', { name: 'Delete for good' }).click();
  await expect(page.getByRole('region', { name: 'Miguel' })).toHaveCount(0);

  await page.getByText('Delete your account').click();
  await page.getByLabel('To confirm, type Liza').fill('Liza');
  await page.getByRole('button', { name: 'Delete for good' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/today');
  await expect(page).toHaveURL(/\/login$/);
});
