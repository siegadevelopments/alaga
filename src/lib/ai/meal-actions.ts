'use server';

import { requireCaregiver } from '@/lib/db/server';
import { mealsFor, type MealState } from './meal-request';
import { suggestMeals } from './meals';

export async function askForMeals(): Promise<MealState> {
  const { db } = await requireCaregiver();
  return mealsFor(db, suggestMeals);
}
