import { expect, test } from 'vitest';
import { caregiver } from './helpers';

const save = (who: Awaited<ReturnType<typeof caregiver>>, endpoint: string) =>
  who.client.rpc('save_push_subscription', { new_endpoint: endpoint, new_p256dh: 'k', new_auth: 'a' });

test('the database itself refuses an address that is not a push service', async () => {
  const who = await caregiver();
  for (const bad of [
    'http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evil.example/x',
    'https://fcm.googleapis.com.evil.example/x', 'https://fcm.googleapis.com@evil.example/x',
  ]) expect((await save(who, bad)).error, bad).not.toBeNull();
  for (const good of ['https://web.push.apple.com/', 'https://updates.push.services.mozilla.com/', 'https://wns.notify.windows.com/']) {
    expect((await save(who, good + crypto.randomUUID())).error, good).toBeNull();
  }
});

test('a caregiver keeps at most 10 phones', async () => {
  const who = await caregiver();
  for (let i = 0; i < 12; i++) await save(who, `https://fcm.googleapis.com/${crypto.randomUUID()}`);
  expect((await who.client.from('push_subscriptions').select('id')).data).toHaveLength(10);
});
