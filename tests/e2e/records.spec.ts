import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addMember, signUp } from './helpers';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());

test('a caregiver adds a medicine and a pick-up, then marks and undoes a dose', async ({ page }) => {
  await signUp(page);
  await page.goto('/today');
  await expect(page.getByText("Your check-up isn't scheduled yet")).toBeVisible();

  await addMember(page, 'Miguel', 'Child', 2019);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirm' }).click();

  await page.getByText('Add a medicine').click();
  await page.getByLabel('Medicine name').fill('Sample vitamin');
  await page.getByLabel('Time 1').fill('23:59');
  await page.locator('#medicine-supply').fill('3');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('About 3 days left')).toBeVisible();

  await page.getByText('Add a pick-up or errand').click();
  await page.getByLabel('What needs doing?').fill('Sundo');
  await page.locator('#errand-date').fill(today());
  await page.locator('#errand-time').fill('23:58');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Delete Sundo')).toBeVisible();

  await page.goto('/today');
  const miguel = page.getByRole('region', { name: 'Miguel' });
  await expect(miguel.getByText("Miguel's Sample vitamin may run out in about 3 days.")).toBeVisible();
  await expect(miguel.getByText('Sundo')).toBeVisible();
  await miguel.getByRole('button', { name: 'Mark as taken' }).click();
  await expect(miguel.getByText('✓ Taken')).toBeVisible();
  await miguel.getByRole('button', { name: 'Undo' }).click();
  await expect(miguel.getByRole('button', { name: 'Mark as taken' })).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.screenshot({ path: 'test-results/shots/today.png', fullPage: true });
});

test('a failed save keeps what was typed', async ({ page }) => {
  await signUp(page);
  await page.goto('/family');
  await page.getByRole('link', { name: /Liza/ }).click();
  await page.getByText('Add a medicine').click();
  await page.getByLabel('Medicine name').fill('Sample vitamin');
  await page.getByLabel('Time 1').fill('08:00');
  await page.getByLabel('Start date').fill('2027-03-10');
  await page.getByLabel('End date (optional)').fill('2027-03-01');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Please check what you entered')).toBeVisible();
  await expect(page.getByLabel('Medicine name')).toHaveValue('Sample vitamin');
  await expect(page.getByLabel('Time 1')).toHaveValue('08:00');
  await page.getByLabel('End date (optional)').fill('2027-03-20');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Delete Sample vitamin')).toBeVisible();
});

test('a guardian can keep records for an adult child who cannot decide', async ({ page }) => {
  await signUp(page);
  await addMember(page, 'Miguel', 'Child', 2003);
  await expect(page.getByText('Add a medicine')).toHaveCount(0);
  await page.getByText("Miguel can't decide this for themselves").click();
  await page.getByRole('checkbox', { name: /legal guardian/ }).check();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText('✓ Records are on.')).toBeVisible();
  await expect(page.getByText('Add a medicine')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.getByRole('button', { name: 'Miguel can decide for themselves' }).click();
  await expect(page.getByText('Miguel decides what is saved about their health.')).toBeVisible();
  await page.goto('/today');
  await expect(page.getByText('Health records and reminders for Miguel are off')).toBeVisible();
});
