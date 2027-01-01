import { describe, expect, test } from 'vitest';
import { dueReminders, type DueInput } from '@/lib/reminders/due';
import { subscriptionSchema } from '@/lib/reminders/subscription';

const none: DueInput = { medicines: [], checkups: [], errands: [], marked: new Set() };
const errand = { id: 'e1', profile_id: 'p1', title: 'Pick up', place: '', starts_at: '2027-01-08T07:00:00Z', weekly: false, remind_minutes: 30 };
const medicine = {
  id: 'm1', profile_id: 'p1', name: 'Sample', dose: '', times: ['08:00:00', '20:00:00'], start_date: '2027-01-01', end_date: null,
  supply_count: null, supply_counted_at: null, created_at: '2027-01-01T00:00:00Z',
};
const at = (input: Partial<DueInput>, time: string) => dueReminders({ ...none, ...input }, new Date(time)).map((d) => d.key);

describe('dueReminders', () => {
  test('a 3:00 pm pick-up is due at 2:30 pm Manila time, not before', () => {
    expect(at({ errands: [errand] }, '2027-01-08T06:29:00Z')).toEqual([]);
    expect(at({ errands: [errand] }, '2027-01-08T06:30:00Z')).toHaveLength(1);
  });

  test('a run a few minutes late still catches it, but not hours later', () => {
    expect(at({ errands: [errand] }, '2027-01-08T06:35:00Z')).toHaveLength(1);
    expect(at({ errands: [errand] }, '2027-01-08T09:00:00Z')).toEqual([]);
  });

  test('a dose already marked is not reminded', () => {
    expect(at({ medicines: [medicine] }, '2027-01-08T00:00:00Z')).toHaveLength(1);
    const marked = new Set([`m1@${Date.parse('2027-01-08T00:00:00Z')}`]);
    expect(at({ medicines: [medicine], marked }, '2027-01-08T00:00:00Z')).toEqual([]);
  });

  test('reaching 5 days of supply gives the same alert key every day until the count changes', () => {
    const counted = { ...medicine, supply_count: 12, supply_counted_at: '2027-01-08T01:00:00Z' };
    const refills = (time: string, value = counted) => at({ medicines: [value] }, time).filter((k) => k.startsWith('refill:'));
    expect(refills('2027-01-08T02:00:00Z')).toEqual([]);
    const first = refills('2027-01-09T02:00:00Z');
    expect(first).toHaveLength(1);
    expect(refills('2027-01-10T02:00:00Z')).toEqual(first);
    expect(refills('2027-01-10T02:00:00Z', { ...counted, supply_count: 4, supply_counted_at: '2027-01-10T01:00:00Z' })).not.toEqual(first);
  });

  test('a check-up is reminded a day before and two hours before', () => {
    const checkup = { id: 'c1', profile_id: 'p1', title: 'x', due_at: '2027-01-10T06:00:00Z', place: '' };
    expect(at({ checkups: [checkup] }, '2027-01-09T06:00:00Z')).toHaveLength(1);
    expect(at({ checkups: [checkup] }, '2027-01-10T04:00:00Z')).toHaveLength(1);
  });
});

test('only known push services are accepted as an address', () => {
  const keys = { p256dh: 'k', auth: 'a' };
  const ok = (endpoint: string) => subscriptionSchema.safeParse({ endpoint, keys }).success;
  expect(ok('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
  expect(ok('https://web.push.apple.com/abc')).toBe(true);
  expect(ok('https://127.0.0.1/abc')).toBe(false);
  expect(ok('https://fcm.googleapis.com.example.test/abc')).toBe(false);
  expect(ok('http://fcm.googleapis.com/abc')).toBe(false);
});
