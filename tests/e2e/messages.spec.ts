import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addMember, signUp } from './helpers';

async function ownPage(page: import('@playwright/test').Page) {
  await signUp(page);
  await page.goto('/family');
  await page.getByRole('link', { name: /Liza/ }).click();
}
const send = async (page: import('@playwright/test').Page, text: string) => {
  await page.getByLabel(/Type it the way/).fill(text);
  await page.getByRole('button', { name: 'Make a draft' }).click();
};

test('a draft asks for the missing time and saves only what was confirmed', async ({ page }) => {
  await ownPage(page);
  await send(page, 'Sundo sa Friday');
  const draft = page.getByRole('form', { name: "Here's what I understood" });
  await expect(draft.getByText('What time?')).toBeVisible();
  await expect(draft.getByLabel('Time', { exact: true })).toHaveValue('');
  await draft.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Delete Sundo')).toHaveCount(0);

  await draft.getByLabel('What needs doing?').fill('Edited pick-up');
  await draft.getByLabel('Time', { exact: true }).fill('15:00');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await draft.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('✓ Saved.')).toBeVisible();
  await expect(page.getByText('Delete Edited pick-up')).toBeVisible();
  await expect(page.getByText('Delete Sundo kay Miguel')).toHaveCount(0);
});

test('a medical question gets no dosing advice', async ({ page }) => {
  await ownPage(page);
  await send(page, 'Should I double the dose?');
  await expect(page.getByText('Please ask a doctor or pharmacist.')).toBeVisible();
});

test('the emergency warning shows while the AI is still working', async ({ page }) => {
  await ownPage(page);
  await send(page, 'slow: chest pain');
  await expect(page.getByRole('link', { name: 'Call 911' })).toBeVisible({ timeout: 1500 });
  await expect(page.getByText('Reading your message.')).toBeVisible();
});

test('a locked page warns and sends nothing', async ({ page }) => {
  await signUp(page);
  await addMember(page, 'Nanay', 'Parent', 1960);
  const posts: string[] = [];
  page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
  await send(page, 'nahihirapan huminga');
  await expect(page.getByRole('link', { name: 'Call 911' })).toBeVisible();
  await expect(page.getByText('messages are not sent')).toBeVisible();
  expect(posts).toEqual([]);
});
