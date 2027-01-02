import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addMember, codeFor, signInAgain, signUp } from './helpers';

test('a new caregiver is walked from an empty app to a first reminder', async ({ page }) => {
  await signUp(page);
  // Nothing saved yet, so the front door leads to the setup steps.
  await page.goto('/');
  await expect(page).toHaveURL(/\/start$/);
  const guide = page.getByRole('region', { name: 'Getting set up' });
  await expect(guide.getByRole('heading', { name: 'Add someone you look after' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.screenshot({ path: 'test-results/shots/guide.png' });

  await guide.getByRole('link', { name: 'Add a family member' }).click();
  await page.getByLabel('What you call them (for example, Nanay)').fill('Miguel');
  await page.getByLabel('They are your').selectOption({ label: 'Child' });
  await page.getByLabel('Year they were born').fill('2019');
  await page.getByRole('button', { name: 'Add', exact: true }).click();

  // The page asks for this once, in its own card, not again in the guide.
  await expect(page.getByRole('heading', { name: "Are you Miguel's parent or legal guardian?" })).toBeVisible();
  await expect(guide).toHaveCount(0);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirm' }).click();

  await expect(guide.getByRole('heading', { name: 'Add the first thing to remember' })).toBeVisible();
  await page.getByText('Add a medicine').click();
  await page.getByLabel('Medicine name').fill('Sample vitamin');
  await page.getByLabel('Time 1').fill('23:59');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(guide.getByRole('heading', { name: 'Turn on reminders' })).toBeVisible();
  await guide.getByText('See all steps').click();
  await guide.getByRole('button', { name: 'Hide this guide' }).click();
  await expect(guide).toHaveCount(0);

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Show the setup guide' }).click();
  await expect(guide).toBeVisible();
});

test('sign-in is the first screen, and someone with records lands on Today', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Username or email')).toBeVisible();
  const email = await signUp(page);
  await addMember(page, 'Nanay', 'Parent', 1960);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Username or email')).toBeVisible();
  await signInAgain(page, email);
  await expect(page).toHaveURL(/\/today$/);
});

test('someone creates an account, then signs in with their username and password', async ({ page }) => {
  const id = crypto.randomUUID();
  const username = `u${id.replace(/-/g, '').slice(0, 12)}`;
  const email = `e2e-${id}@example.test`;
  await page.goto('/');
  await page.getByRole('button', { name: 'New here? Create an account' }).click();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Your email').fill(email);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('The 6-digit code from your email').fill(await codeFor(email));
  await page.getByLabel('Choose a password').fill('sample-pass-123');
  await page.getByRole('button', { name: 'Finish creating account' }).click();
  await page.getByLabel('What should we call you?').fill('Liza');
  await page.getByLabel('The year you were born').fill('1990');
  await page.getByRole('button', { name: 'I agree, start' }).click();
  await expect(page).toHaveURL(/\/start$/);

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByLabel('Username or email').fill(username);
  await page.getByLabel('Password').fill('not-the-password-1');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText("That username or password didn't match.")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.screenshot({ path: 'test-results/shots/login.png', fullPage: true });
  await page.getByLabel('Password').fill('sample-pass-123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/start$/);
});
