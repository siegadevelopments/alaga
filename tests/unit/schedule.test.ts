import { describe, expect, test } from 'vitest';
import { buildToday, daysLeft, type Records } from '@/lib/records/schedule';

// 10:00 on Friday 8 January 2027 in Manila.
const now = new Date('2027-01-08T02:00:00Z');
const none: Records = { medicines: [], checkups: [], errands: [], healthMarks: [], errandMarks: [] };
const med = {
  id: 'm1', profile_id: 'p1', name: 'Sample', dose: '', times: ['08:00:00', '20:00:00'],
  start_date: '2027-01-01', end_date: null, supply_count: null, supply_counted_at: null,
  created_at: '2027-01-01T00:00:00Z',
};
const on = (records: Partial<Records>, date = '2027-01-08', at = now) =>
  buildToday({ ...none, ...records }, at).filter((item) => item.date === date);

describe('medicines', () => {
  test('a twice-daily medicine gives two entries today in Manila time', () => {
    expect(on({ medicines: [med] }).map((i) => i.occursAt)).toEqual([
      '2027-01-08T00:00:00.000Z',
      '2027-01-08T12:00:00.000Z',
    ]);
  });

  test('marking one dose leaves the other unmarked', () => {
    const items = on({ medicines: [med], healthMarks: [{ medicine_id: 'm1', checkup_id: null, occurs_at: '2027-01-08T00:00:00+00:00' }] });
    expect(items.map((i) => i.done)).toEqual([true, false]);
  });

  test('an unmarked dose from yesterday stays visible as missed', () => {
    const yesterday = on({ medicines: [med] }, '2027-01-07');
    expect(yesterday).toHaveLength(2);
    expect(yesterday.every((i) => i.missed)).toBe(true);
  });

  test('a marked dose from yesterday drops off', () => {
    const marks = ['2027-01-07T00:00:00Z', '2027-01-07T12:00:00Z'].map((occurs_at) => ({ medicine_id: 'm1', checkup_id: null, occurs_at }));
    expect(on({ medicines: [med], healthMarks: marks }, '2027-01-07')).toEqual([]);
  });

  test('doses before the medicine was added are not called missed', () => {
    const items = buildToday({ ...none, medicines: [{ ...med, created_at: '2027-01-08T01:00:00Z' }] }, now);
    expect(items.map((i) => i.occursAt)).toEqual(['2027-01-08T12:00:00.000Z']);
  });

  test('an ended medicine gives nothing today', () => {
    expect(on({ medicines: [{ ...med, end_date: '2027-01-07' }] })).toEqual([]);
  });

  test('just after midnight in Manila belongs to the new day', () => {
    const late = new Date('2027-01-08T16:30:00Z');
    expect(on({ medicines: [med] }, '2027-01-09', late)).toHaveLength(2);
  });
});

describe('supply', () => {
  const counted = { ...med, supply_count: 10, supply_counted_at: now.toISOString() };
  test('10 doses at 2 a day is 5 days', () => {
    expect(daysLeft(counted, now)).toBe(5);
  });
  test('doses scheduled since the count are taken off', () => {
    expect(daysLeft(counted, new Date('2027-01-10T02:00:00Z'))).toBe(3);
  });
  test('no count means no estimate', () => {
    expect(daysLeft(med, now)).toBeNull();
  });
});

describe('check-ups and errands', () => {
  const checkup = { id: 'c1', profile_id: 'p1', title: 'Check-up', due_at: '2027-01-08T06:00:00Z', place: '' };
  const errand = { id: 'e1', profile_id: 'p1', title: 'Pick up', place: 'School', starts_at: '2027-01-01T07:00:00Z', weekly: true };

  test("today's check-up is listed and a far past one is not", () => {
    expect(on({ checkups: [checkup] })).toHaveLength(1);
    expect(buildToday({ ...none, checkups: [{ ...checkup, due_at: '2026-11-01T06:00:00Z' }] }, now)).toEqual([]);
  });

  test('a weekly pick-up appears on its weekday only', () => {
    expect(on({ errands: [errand] })).toHaveLength(1);
    expect(buildToday({ ...none, errands: [errand] }, new Date('2027-01-07T02:00:00Z')).filter((i) => i.date === '2027-01-07')).toEqual([]);
  });

  test('a one-time errand appears on its date only', () => {
    expect(on({ errands: [{ ...errand, weekly: false }] })).toEqual([]);
  });
});
