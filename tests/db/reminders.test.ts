import { describe, expect, test } from 'vitest';
import { runReminders, type SendResult, type Subscription } from '@/lib/reminders/run';
import { admin, caregiver, grantByLink, medicine, member } from './helpers';

const subscribe = async (who: Awaited<ReturnType<typeof caregiver>>) => {
  const endpoint = `https://fcm.googleapis.com/${crypto.randomUUID()}`;
  await who.client.rpc('save_push_subscription', { new_endpoint: endpoint, new_p256dh: 'k', new_auth: 'a' });
  return endpoint;
};

// 8:00 am Manila on a day after the medicine was created.
const due = new Date('2027-03-01T00:00:00Z');

function fake(result: SendResult = 'sent') {
  const sent: string[] = [];
  return { sent, send: async (s: Subscription) => { sent.push(s.endpoint); return result; } };
}
const to = (sent: string[], endpoint: string) => sent.filter((e) => e === endpoint).length;

describe('runReminders', () => {
  test('a due reminder is sent once even if the job runs twice at the same moment', async () => {
    const who = await caregiver();
    const endpoint = await subscribe(who);
    await who.client.from('medicines').insert(medicine(who.selfId));
    const push = fake();
    await Promise.all([runReminders(admin, due, push.send), runReminders(admin, due, push.send)]);
    await runReminders(admin, due, push.send);
    expect(to(push.sent, endpoint)).toBe(1);
  });

  test('nothing is sent after consent is withdrawn or voided', async () => {
    const who = await caregiver();
    const endpoint = await subscribe(who);
    const parent = await member(who, 'parent', 60);
    await grantByLink(who, parent);
    await who.client.from('medicines').insert(medicine(parent));
    await who.client.from('profiles').update({ relation: 'child', birth_year: 2020 }).eq('id', parent);
    const push = fake();
    await runReminders(admin, due, push.send);
    expect(to(push.sent, endpoint)).toBe(0);
  });

  test('a dead subscription is removed', async () => {
    const who = await caregiver();
    const endpoint = await subscribe(who);
    await who.client.from('medicines').insert(medicine(who.selfId));
    await runReminders(admin, due, fake('gone').send);
    const left = await admin.from('push_subscriptions').select('id').eq('endpoint', endpoint);
    expect(left.data).toEqual([]);
  });

  test('a failed send is recorded', async () => {
    const who = await caregiver();
    await subscribe(who);
    await who.client.from('medicines').insert(medicine(who.selfId));
    await runReminders(admin, due, fake('failed').send);
    const log = await admin.from('reminder_log').select('status').eq('owner_id', who.userId);
    expect(log.data).toEqual([{ status: 'failed' }]);
  });
});
