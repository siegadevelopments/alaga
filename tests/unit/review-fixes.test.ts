import { afterEach, describe, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/cron/reminders/route';
import { dueReminders, type DueInput } from '@/lib/reminders/due';
import { webPushSend } from '@/lib/reminders/push';
import { endpointSchema } from '@/lib/reminders/subscription';
import { markedOccurrences, refillDays, stopPlan } from '@/lib/records/schedule';

const send = vi.hoisted(() => vi.fn());
vi.mock('web-push', () => ({ sendNotification: send }));

afterEach(() => {
  vi.unstubAllEnvs();
  send.mockReset();
});

// Twice a day, 8 doses counted at 9:00 am Manila on 8 January: four more days.
const course = {
  id: 'm1', profile_id: 'p1', name: 'Sample', dose: '', times: ['08:00:00', '20:00:00'], start_date: '2027-01-01',
  end_date: null as string | null, supply_count: 8, supply_counted_at: '2027-01-08T01:00:00Z', created_at: '2027-01-01T00:00:00Z',
};
const now = new Date('2027-01-08T02:00:00Z');

describe('refill warning', () => {
  test('is given when the supply runs out before the course ends', () => {
    expect(refillDays(course, now)).toBe(4);
    expect(refillDays({ ...course, end_date: '2027-01-30' }, now)).toBe(4);
  });

  // From 10:00 on the 8th to the end of the 12th there are 9 doses left.
  test('is not given when the supply covers every dose left in the course', () => {
    const covered = { ...course, end_date: '2027-01-12', supply_count: 9 };
    expect(refillDays(covered, now)).toBeNull();
    const none: DueInput = { medicines: [covered], checkups: [], errands: [], marked: new Set() };
    expect(dueReminders(none, now)).toEqual([]);
  });

  test('is given when the course needs one dose more than the supply', () => {
    expect(refillDays({ ...course, end_date: '2027-01-12', supply_count: 8 }, now)).toBe(4);
  });
});

test('stopping keeps history unless the medicine had not run before today', () => {
  expect(stopPlan('2027-01-08', now)).toEqual({ remove: true });
  expect(stopPlan('2027-01-07', now)).toEqual({ remove: false, endDate: '2027-01-07' });
  expect(stopPlan('2027-01-01', now)).toEqual({ remove: false, endDate: '2027-01-07' });
});

test('a mark matches its occurrence however the time is written', () => {
  const marked = markedOccurrences(
    [{ medicine_id: 'm1', checkup_id: null, occurs_at: '2027-01-08T00:00:00+00:00' }],
    [{ errand_id: 'e1', occurs_at: '2027-01-08T15:00:00+08:00' }],
  );
  expect([...marked]).toEqual([`m1@${Date.parse('2027-01-08T00:00:00Z')}`, `e1@${Date.parse('2027-01-08T07:00:00Z')}`]);
});

test('an oversized or malformed phone address is refused', () => {
  expect(endpointSchema.safeParse('https://fcm.googleapis.com/abc').success).toBe(true);
  expect(endpointSchema.safeParse(`https://fcm.googleapis.com/${'a'.repeat(1000)}`).success).toBe(false);
  expect(endpointSchema.safeParse(undefined).success).toBe(false);
});

describe('a push service that does not accept the send', () => {
  const subscription = { id: 's', owner_id: 'o', endpoint: 'https://fcm.googleapis.com/abc', p256dh: 'k', auth: 'a' };
  const refusal = (statusCode?: number) => Object.assign(new Error('refused'), { statusCode });
  const sender = () => {
    vi.stubEnv('VAPID_PUBLIC_KEY', 'test');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'test');
    vi.stubEnv('VAPID_SUBJECT', 'mailto:test@example.test');
    return webPushSend({ retryDelayMs: 0 });
  };

  test.each([429, 503])('is tried again after a clear refusal (%i)', async (status) => {
    send.mockRejectedValueOnce(refusal(status)).mockResolvedValue({});
    expect(await sender()(subscription)).toBe('sent');
    expect(send).toHaveBeenCalledTimes(2);
  });

  test('is given up on after three tries', async () => {
    send.mockRejectedValue(refusal(503));
    expect(await sender()(subscription)).toBe('failed');
    expect(send).toHaveBeenCalledTimes(3);
  });

  // A timeout or gateway error may already have delivered, and a reminder is never sent twice.
  test.each([undefined, 500, 502, 504])('is not tried again when delivery is unknown (%s)', async (status) => {
    send.mockRejectedValue(refusal(status));
    expect(await sender()(subscription)).toBe('failed');
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe('the reminder job', () => {
  const call = (authorization?: string) =>
    POST(new Request('http://localhost/api/cron/reminders', { method: 'POST', headers: authorization ? { authorization } : {} }));

  test('refuses a caller with no secret or a wrong one', async () => {
    vi.stubEnv('CRON_SECRET', 'test-secret');
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect((await call('test-secret')).status).toBe(401);
  });

  test('refuses everyone when no secret is configured', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await call('Bearer ')).status).toBe(401);
    expect((await call()).status).toBe(401);
  });
});
