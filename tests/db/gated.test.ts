import { expect, test } from 'vitest';
import { mealsFor } from '@/lib/ai/meal-request';
import type { MealRequest } from '@/lib/ai/meals';
import { admin, caregiver, grantByLink, medicine, member, year } from './helpers';

const rows = (id: string) => ({
  medicines: medicine(id),
  checkups: { profile_id: id, title: 'x', due_at: '2027-02-01T00:00:00Z' },
  health_marks: null as null | Record<string, string>,
  spending: { profile_id: id, amount_centavos: 100, spent_on: '2027-01-01' },
  food_restrictions: { profile_id: id, allergies: 'shrimp' },
});

test('every health table refuses writes without consent and is emptied on withdrawal', async () => {
  const who = await caregiver();
  const parent = await member(who, 'parent', 60);
  const write = async (table: string, row: Record<string, unknown>) => (await who.client.from(table).insert(row)).error?.message;
  const mark = async () => {
    const med = await admin.from('medicines').select('id').eq('profile_id', parent).maybeSingle();
    return { profile_id: parent, medicine_id: med.data?.id ?? crypto.randomUUID(), occurs_at: '2027-01-02T00:00:00Z' };
  };
  const all = rows(parent);

  for (const [table, row] of Object.entries(all)) {
    expect(await write(table, row ?? (await mark())), table).toBe('consent_required');
  }
  await grantByLink(who, parent);
  for (const [table, row] of Object.entries(all)) {
    expect(await write(table, row ?? (await mark())), table).toBeUndefined();
  }
  expect((await admin.rpc('withdraw_consent', { target: parent })).error).toBeNull();
  for (const table of Object.keys(all)) {
    expect((await admin.from(table).select('profile_id').eq('profile_id', parent)).data, table).toEqual([]);
  }
});

test('a meal request carries no restrictions of a member whose consent lapsed, and no names', async () => {
  const who = await caregiver('Liza Sample');
  const child = await member(who, 'child', 7, 'Migz');
  await who.client.rpc('confirm_guardian', { target: child, version: 'test' });
  await who.client.from('food_restrictions').insert({ profile_id: child, allergies: 'shrimp', other: 'no pork' });
  await who.client.from('food_restrictions').insert({ profile_id: who.selfId, allergies: 'peanut' });
  await who.client.rpc('save_household', { health_budget: null, food_budget: 30000, size: 3 });
  await who.client.from('profiles').update({ birth_year: year - 40 }).eq('id', child);

  const sent: MealRequest[] = [];
  await mealsFor(who.client, async (request) => { sent.push(request); return null; });
  expect(sent).toEqual([{ dailyBudgetPesos: 300, people: 3, allergies: ['peanut'], other: [] }]);
  expect(JSON.stringify(sent)).not.toMatch(/Liza|Migz/);
});
