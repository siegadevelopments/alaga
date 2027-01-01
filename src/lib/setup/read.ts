import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { manilaDate } from '@/lib/dates';
import { setupSteps, type Step } from './steps';

export const GUIDE_COOKIE = 'alaga_guide';

async function count(db: SupabaseClient, table: string) {
  const result = await db.from(table).select('id', { count: 'exact', head: true });
  if (result.error) throw new Error('setup_lookup_failed');
  return result.count ?? 0;
}

// Someone with nothing saved yet starts with the setup steps rather than an empty Today.
export async function hasData(db: SupabaseClient) {
  const profiles = await count(db, 'profiles');
  if (profiles > 1) return true;
  const saved = await Promise.all(['medicines', 'checkups', 'errands', 'spending'].map((table) => count(db, table)));
  return saved.some((n) => n > 0);
}

// Where a signed-in person belongs. Actions redirect straight here, never through "/".
export async function homePath(db: SupabaseClient) {
  const account = await db.from('accounts').select('user_id').maybeSingle();
  if (account.error) throw new Error('account_lookup_failed');
  if (!account.data) return '/welcome';
  return (await hasData(db)) ? '/today' : '/start';
}

// Nothing to show once every step is done, or after the caregiver hides the guide.
export async function readSetup(db: SupabaseClient): Promise<Step[] | null> {
  if ((await cookies()).get(GUIDE_COOKIE)?.value === 'off') return null;
  const profiles = await db.from('profiles').select('id, nickname, relation, birth_year, needs_guardian').order('created_at');
  if (profiles.error) throw new Error('profiles_lookup_failed');
  const members = await Promise.all(
    profiles.data.map(async (p) => {
      const consent = await db.rpc('has_active_consent', { target: p.id });
      if (consent.error) throw new Error('consent_lookup_failed');
      return { ...p, active: consent.data === true };
    }),
  );
  const [medicines, checkups, errands, pushes] = await Promise.all(
    ['medicines', 'checkups', 'errands', 'push_subscriptions'].map((table) => count(db, table)),
  );
  const steps = setupSteps({
    members,
    year: Number(manilaDate(new Date()).slice(0, 4)),
    hasRecord: medicines! + checkups! + errands! > 0,
    hasPush: pushes! > 0,
    canPush: !!process.env.VAPID_PUBLIC_KEY,
  });
  return steps.every((s) => s.done) ? null : steps;
}
