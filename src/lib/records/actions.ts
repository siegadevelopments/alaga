'use server';

import { revalidatePath } from 'next/cache';
import { manilaDate } from '@/lib/dates';
import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';
import { manilaInstant } from './schedule';
import { checkupSchema, errandSchema, markSchema, medicineSchema, supplySchema, type Mark } from './schema';

// Row-level security checks ownership and the database checks consent for every write here.
export type FormState = { error?: string; saved?: number };

const refresh = () => revalidatePath('/', 'layout');
const invalid = { error: messages.states.formProblem };
const failed = { error: messages.states.error };

async function insert(table: 'medicines' | 'checkups' | 'errands', row: Record<string, unknown>, state: FormState): Promise<FormState> {
  const { db } = await requireCaregiver();
  const result = await db.from(table).insert(row);
  if (result.error) return failed;
  refresh();
  return { saved: (state.saved ?? 0) + 1 };
}

export async function addMedicine(profileId: string, state: FormState, form: FormData): Promise<FormState> {
  const input = medicineSchema.safeParse({ ...Object.fromEntries(form), name: form.get('title'), times: form.getAll('times').filter(Boolean) });
  if (!input.success) return invalid;
  const m = input.data;
  return insert('medicines', {
    profile_id: idSchema.parse(profileId), name: m.name, dose: m.dose, times: m.times,
    start_date: m.startDate, end_date: m.endDate ?? null,
    supply_count: m.supplyCount ?? null,
    supply_counted_at: m.supplyCount === undefined ? null : new Date().toISOString(),
  }, state);
}

export async function addCheckup(profileId: string, state: FormState, form: FormData): Promise<FormState> {
  const input = checkupSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return invalid;
  const c = input.data;
  return insert('checkups', {
    profile_id: idSchema.parse(profileId), title: c.title, place: c.place, due_at: manilaInstant(c.date, c.time).toISOString(),
  }, state);
}

export async function addErrand(profileId: string, state: FormState, form: FormData): Promise<FormState> {
  const input = errandSchema.safeParse({ ...Object.fromEntries(form), weekly: form.get('weekly') === 'on' });
  if (!input.success) return invalid;
  const e = input.data;
  return insert('errands', {
    profile_id: idSchema.parse(profileId), title: e.title, place: e.place, weekly: e.weekly,
    remind_minutes: e.remindMinutes, starts_at: manilaInstant(e.date, e.time).toISOString(),
  }, state);
}

export async function updateSupply(medicineId: string, form: FormData) {
  const { db } = await requireCaregiver();
  const input = supplySchema.safeParse(Object.fromEntries(form));
  if (!input.success) return;
  const result = await db.from('medicines')
    .update({ supply_count: input.data.supplyCount, supply_counted_at: new Date().toISOString() })
    .eq('id', idSchema.parse(medicineId));
  if (result.error) throw new Error('supply_update_failed');
  refresh();
}

// Ending yesterday removes today's doses while keeping the history.
export async function stopMedicine(medicineId: string) {
  const { db } = await requireCaregiver();
  const id = idSchema.parse(medicineId);
  const found = await db.from('medicines').select('start_date').eq('id', id).single();
  if (found.error) throw new Error('medicine_lookup_failed');
  const yesterday = manilaDate(new Date(Date.now() - 86_400_000));
  const result = yesterday < found.data.start_date
    ? await db.from('medicines').delete().eq('id', id)
    : await db.from('medicines').update({ end_date: yesterday }).eq('id', id);
  if (result.error) throw new Error('medicine_stop_failed');
  refresh();
}

export async function removeRecord(table: 'medicines' | 'checkups' | 'errands', recordId: string) {
  const { db } = await requireCaregiver();
  if (!['medicines', 'checkups', 'errands'].includes(table)) throw new Error('unknown_table');
  const result = await db.from(table).delete().eq('id', idSchema.parse(recordId));
  if (result.error) throw new Error('delete_failed');
  refresh();
}

export async function setMark(mark: Mark) {
  const { db } = await requireCaregiver();
  const m = markSchema.parse(mark);
  const table = m.kind === 'errand' ? 'errand_marks' : 'health_marks';
  const column = `${m.kind}_id`;
  const result = m.done
    ? await db.from(table).upsert(
        { profile_id: m.profileId, [column]: m.id, occurs_at: m.occursAt },
        { onConflict: `${column},occurs_at`, ignoreDuplicates: true },
      )
    : await db.from(table).delete().eq(column, m.id).eq('occurs_at', m.occursAt);
  if (result.error) throw new Error('mark_failed');
  refresh();
}
