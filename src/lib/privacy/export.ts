import type { SupabaseClient } from '@supabase/supabase-js';

// Every table holding a member's data. A database test fails if one is missing here.
export const profileTables = {
  medicines: '*',
  checkups: '*',
  health_marks: '*',
  errands: '*',
  errand_marks: '*',
  spending: '*',
  food_restrictions: '*',
  consent_records: '*',
  consent_links: 'id, profile_id, expires_at, used_at, cancelled_at, created_at',
} as const;

const PAGE = 1000;

// Takes the caregiver's own client, so row-level security limits it to their members.
export async function exportProfile(db: SupabaseClient, profileId: string) {
  const profile = await db.from('profiles').select('id, nickname, relation, birth_year, needs_guardian, created_at').eq('id', profileId).maybeSingle();
  if (profile.error) throw new Error('export_failed');
  if (!profile.data) return null;
  const records: Record<string, unknown[]> = {};
  for (const [table, columns] of Object.entries(profileTables)) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += PAGE) {
      const page = await db.from(table).select(columns).eq('profile_id', profileId)
        .order(table === 'food_restrictions' ? 'profile_id' : 'id').range(from, from + PAGE - 1);
      if (page.error) throw new Error('export_failed');
      rows.push(...page.data);
      if (page.data.length < PAGE) break;
    }
    records[table] = rows;
  }
  // The sign-in name belongs to the caregiver, so it goes with their own copy.
  let username: string | undefined;
  if (profile.data.relation === 'self') {
    const named = await db.from('usernames').select('username').maybeSingle();
    if (named.error) throw new Error('export_failed');
    username = named.data?.username;
  }
  return { exportedAt: new Date().toISOString(), profile: profile.data, username, records };
}
