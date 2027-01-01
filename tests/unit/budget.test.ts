import { describe, expect, test } from 'vitest';
import { allergyList, withoutAllergens } from '@/lib/ai/meals';
import { messages } from '@/lib/messages';
import { formatPesos, monthOf, monthSummary, toCentavos } from '@/lib/money/money';

const rows = [
  { amount_centavos: 10_010, spent_on: '2027-01-31' },
  { amount_centavos: 20_020, spent_on: '2027-02-01' },
];

describe('money', () => {
  test('the month changes at midnight in Manila', () => {
    expect(monthOf(new Date('2027-01-31T15:59:00Z'))).toBe('2027-01');
    expect(monthOf(new Date('2027-01-31T16:00:00Z'))).toBe('2027-02');
  });
  test('totals cover one month only', () => {
    expect(monthSummary(rows, '2027-01', null)).toEqual({ total: 10_010, over: 0 });
    expect(monthSummary(rows, '2027-02', 10_000)).toEqual({ total: 20_020, over: 10_020 });
  });
  test('amounts become whole centavos', () => {
    expect(toCentavos('1,250.5')).toBe(125_050);
    expect(toCentavos('₱0.29')).toBe(29);
    expect(toCentavos('-5')).toBeNull();
    expect(toCentavos('abc')).toBeNull();
    expect(formatPesos(125_000)).toBe('₱1,250.00');
  });
  test('over budget is stated plainly', () => {
    expect(messages.money.over('₱500.00')).toBe('Health spending is ₱500.00 over your budget this month.');
  });
});

test('a meal naming a listed allergen is dropped', () => {
  const meal = (ingredients: string[]) => ({ name: 'Dish', ingredients, estimatedPesos: 100, steps: '' });
  const allergies = allergyList('No peanuts, shrimp');
  expect(allergies).toEqual(['peanuts', 'shrimp']);
  expect(withoutAllergens([meal(['Peanut butter']), meal(['Shrimps']), meal(['Chicken'])], allergies)).toEqual([meal(['Chicken'])]);
});
