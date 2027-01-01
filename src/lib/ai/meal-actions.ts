'use server';

import { requireCaregiver } from '@/lib/db/server';
import { allergyList, suggestMeals, withoutAllergens, type Meal } from './meals';

export type MealState = { meals?: Meal[]; problem?: 'setup' | 'limit' | 'unavailable' };

export async function askForMeals(): Promise<MealState> {
  const { db } = await requireCaregiver();
  const [account, profiles, restrictions] = await Promise.all([
    db.from('accounts').select('food_budget_centavos, household_size').single(),
    db.from('profiles').select('id'),
    db.from('food_restrictions').select('profile_id, allergies, other'),
  ]);
  if (account.error || profiles.error || restrictions.error) throw new Error('meal_lookup_failed');
  const { food_budget_centavos: budget, household_size: people } = account.data;
  if (budget === null || people === null) return { problem: 'setup' };

  // Only members with active consent contribute their restrictions.
  const allowed = new Set<string>();
  for (const { id } of profiles.data) {
    const consent = await db.rpc('has_active_consent', { target: id });
    if (consent.error) throw new Error('consent_lookup_failed');
    if (consent.data === true) allowed.add(id);
  }
  const rows = restrictions.data.filter((r) => allowed.has(r.profile_id));
  const allergies = [...new Set(rows.flatMap((r) => allergyList(r.allergies)))];
  const other = [...new Set(rows.map((r) => r.other).filter(Boolean))];

  const quota = await db.rpc('take_ai_request');
  if (quota.error) throw new Error('limit_lookup_failed');
  if (quota.data !== true) return { problem: 'limit' };

  const answer = await suggestMeals({ dailyBudgetPesos: budget / 100, people, allergies, other });
  if (!answer) return { problem: 'unavailable' };
  const meals = withoutAllergens(answer.meals, allergies);
  return meals.length ? { meals } : { problem: 'unavailable' };
}
