import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { consentState, type ConsentState } from './status';

export async function readConsent(db: SupabaseClient, profileId: string): Promise<ConsentState> {
  const [active, record, link] = await Promise.all([
    db.rpc('has_active_consent', { target: profileId }),
    db.from('consent_records').select('outcome').eq('profile_id', profileId).order('id', { ascending: false }).limit(1).maybeSingle(),
    db.from('consent_links').select('expires_at, used_at, cancelled_at').eq('profile_id', profileId).is('cancelled_at', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (active.error || record.error || link.error) throw new Error('consent_lookup_failed');
  return consentState({ active: active.data === true, latestOutcome: record.data?.outcome ?? null, link: link.data, now: new Date() });
}

// The one filter for "whose health records may be shown, used or sent".
export async function activeProfiles<T extends { id: string }>(db: SupabaseClient, profiles: T[]): Promise<(T & { active: boolean })[]> {
  return Promise.all(
    profiles.map(async (p) => {
      const result = await db.rpc('has_active_consent', { target: p.id });
      if (result.error) throw new Error('consent_lookup_failed');
      return { ...p, active: result.data === true };
    }),
  );
}
