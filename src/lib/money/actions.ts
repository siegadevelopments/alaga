'use server';

import { revalidatePath } from 'next/cache';
import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';
import type { FormState } from '@/lib/records/actions';
import { householdSchema, restrictionSchema, spendingSchema } from './money';

const refresh = () => revalidatePath('/', 'layout');

export async function addSpending(state: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireCaregiver();
  const input = spendingSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: messages.states.formProblem };
  const s = input.data;
  const result = await db.from('spending').insert({ profile_id: s.profileId, amount_centavos: s.amount, spent_on: s.date, note: s.note });
  if (result.error) return { error: messages.states.error };
  refresh();
  return { saved: (state.saved ?? 0) + 1 };
}

export async function removeSpending(id: string) {
  const { db } = await requireCaregiver();
  const result = await db.from('spending').delete().eq('id', idSchema.parse(id));
  if (result.error) throw new Error('delete_failed');
  refresh();
}

export async function saveHousehold(state: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireCaregiver();
  const current = await db.from('accounts').select('health_budget_centavos, food_budget_centavos, household_size').single();
  if (current.error) return { error: messages.states.error };
  // Each screen sends only its own fields; the others stay as they are.
  const keep = (v: number | null) => (v === null ? '' : String(v / 100));
  const input = householdSchema.safeParse({
    healthBudget: form.get('healthBudget') ?? keep(current.data.health_budget_centavos),
    foodBudget: form.get('foodBudget') ?? keep(current.data.food_budget_centavos),
    size: form.get('size') ?? String(current.data.household_size ?? ''),
  });
  if (!input.success) return { error: messages.states.formProblem };
  const result = await db.rpc('save_household', {
    health_budget: input.data.healthBudget, food_budget: input.data.foodBudget, size: input.data.size,
  });
  if (result.error) return { error: messages.states.error };
  refresh();
  return { saved: (state.saved ?? 0) + 1 };
}

export async function saveRestrictions(profileId: string, state: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireCaregiver();
  const input = restrictionSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: messages.states.formProblem };
  const result = await db.from('food_restrictions').upsert({ profile_id: idSchema.parse(profileId), ...input.data });
  if (result.error) return { error: messages.states.error };
  refresh();
  return { saved: (state.saved ?? 0) + 1 };
}
