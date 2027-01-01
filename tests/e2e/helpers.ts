import { expect, type Page } from '@playwright/test';

const mail = 'http://127.0.0.1:54324/api/v1';

export async function codeFor(email: string, not = ''): Promise<string> {
  let code = '';
  await expect
    .poll(async () => {
      const list = (await (await fetch(`${mail}/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as { messages: { ID: string }[] };
      if (!list.messages[0]) return '';
      const message = (await (await fetch(`${mail}/message/${list.messages[0].ID}`)).json()) as { Text: string };
      code = /\b(\d{6})\b/.exec(message.Text)?.[1] ?? '';
      return code === not ? '' : code;
    })
    .not.toBe('');
  return code;
}

export async function signUp(page: Page, name = 'Liza') {
  const email = `e2e-${crypto.randomUUID()}@example.test`;
  await page.goto('/login');
  await page.getByRole('button', { name: 'Email me a code instead' }).click();
  await page.getByLabel('Your email').fill(email);
  await page.getByRole('button', { name: 'Email me a code', exact: true }).click();
  await page.getByLabel('The 6-digit code from your email').fill(await codeFor(email));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('What should we call you?').fill(name);
  await page.getByLabel('The year you were born').fill('1990');
  await page.getByRole('button', { name: 'I agree, start' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your family' })).toBeVisible();
  await page.goto('/today');
  return email;
}

export async function signInAgain(page: Page, email: string) {
  const old = await codeFor(email);
  // The local login service allows one code per address per second.
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Email me a code instead' }).click();
  await page.getByLabel('Your email').fill(email);
  await page.getByRole('button', { name: 'Email me a code' }).click();
  await page.getByLabel('The 6-digit code from your email').fill(await codeFor(email, old));
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function addMember(page: Page, nickname: string, relation: string, birthYear: number) {
  await page.goto('/family');
  await page.getByLabel('What you call them (for example, Nanay)').fill(nickname);
  await page.getByLabel('They are your').selectOption({ label: relation });
  await page.getByLabel('Year they were born').fill(String(birthYear));
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: nickname })).toBeVisible();
}
