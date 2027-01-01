import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Records } from './schedule';

const since = () => new Date(Date.now() - 8 * 86_400_000).toISOString();

export async function readRecords(db: SupabaseClient, profileId?: string): Promise<Records> {
  const from = (table: string, columns: string) => {
    const query = db.from(table).select(columns);
    return profileId ? query.eq('profile_id', profileId) : query;
  };
  const results = await Promise.all([
    from('medicines', 'id, profile_id, name, dose, times, start_date, end_date, supply_count, supply_counted_at, created_at').order('created_at'),
    from('checkups', 'id, profile_id, title, due_at, place').order('due_at'),
    from('errands', 'id, profile_id, title, place, starts_at, weekly').order('starts_at'),
    from('health_marks', 'medicine_id, checkup_id, occurs_at').gte('occurs_at', since()),
    from('errand_marks', 'errand_id, occurs_at').gte('occurs_at', since()),
  ]);
  if (results.some((r) => r.error)) throw new Error('records_lookup_failed');
  const [medicines, checkups, errands, healthMarks, errandMarks] = results.map((r) => r.data ?? []);
  return { medicines, checkups, errands, healthMarks, errandMarks } as unknown as Records;
}
