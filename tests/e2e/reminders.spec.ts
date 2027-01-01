import { expect, test } from '@playwright/test';
import { signUp } from './helpers';

test('a phone is not shown as having reminders when the server holds no subscription', async ({ page }) => {
  // The browser believes it is subscribed, but nothing was ever saved on the server.
  await page.addInitScript(() => {
    const subscription = { endpoint: 'https://fcm.googleapis.com/never-saved' };
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
    navigator.serviceWorker.getRegistration = async () =>
      ({ pushManager: { getSubscription: async () => subscription } }) as unknown as ServiceWorkerRegistration;
  });
  await signUp(page);
  await page.goto('/today');
  await expect(page.getByRole('button', { name: 'Turn on reminders' })).toBeVisible();
  await expect(page.getByText('Reminders are on for this phone.')).toHaveCount(0);
});
