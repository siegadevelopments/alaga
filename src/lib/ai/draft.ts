import type { SupabaseClient } from '@supabase/supabase-js';
import { looksLikeEmergency } from './emergency';
import type { Reading } from './read';
import { otherPersonNamed, type Person } from './screen';

export const MAX_MESSAGE = 500;

export type DraftResult =
  | { status: 'draft'; emergency: boolean; reading: Reading }
  | { status: 'reply'; emergency: boolean; medical: boolean }
  | { status: 'switch'; emergency: boolean; name: string }
  | { status: 'locked' | 'limit' | 'unavailable' | 'someone_else' | 'invalid'; emergency: boolean };

type Ask = (text: string, now: Date) => Promise<{ reading: Reading } | null>;

// Nothing is saved here. Consent and other members' names are checked before any AI call.
export async function draftFromMessage(
  { db, profileId, text }: { db: SupabaseClient; profileId: string; text: string },
  ask: Ask,
  now = new Date(),
): Promise<DraftResult> {
  const message = text.trim();
  const emergency = looksLikeEmergency(message);
  if (!message || message.length > MAX_MESSAGE) return { status: 'invalid', emergency };

  const people = await db.from('profiles').select('id, nickname, relation');
  if (people.error) throw new Error('profiles_lookup_failed');
  const current = (people.data as Person[]).find((p) => p.id === profileId);
  if (!current) return { status: 'invalid', emergency };
  const consent = await db.rpc('has_active_consent', { target: profileId });
  if (consent.error) throw new Error('consent_lookup_failed');
  if (consent.data !== true) return { status: 'locked', emergency };

  const other = otherPersonNamed(message, current, people.data as Person[]);
  if (other) return { status: 'switch', emergency, name: other.nickname };

  const allowed = await db.rpc('take_ai_request');
  if (allowed.error) throw new Error('limit_lookup_failed');
  if (allowed.data !== true) return { status: 'limit', emergency };

  const answer = await ask(message, now);
  if (!answer) return { status: 'unavailable', emergency };
  const { reading } = answer;
  const warn = emergency || reading.emergency;
  if (reading.aboutSomeoneElse) return { status: 'someone_else', emergency: warn };
  if (reading.medicalQuestion || reading.kind === 'none') return { status: 'reply', emergency: warn, medical: reading.medicalQuestion };
  return { status: 'draft', emergency: warn, reading };
}
