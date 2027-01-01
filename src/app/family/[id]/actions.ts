'use server';

import { revalidatePath } from 'next/cache';
import { hashToken, newToken, NOTICE_VERSION } from '@/lib/consent/token';
import { appUrl } from '@/lib/db/config';
import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';

export type LinkState = { url?: string; error?: string };

// The database checks ownership and eligibility for both actions.
export async function makeConsentLink(profileId: string): Promise<LinkState> {
  const { db } = await requireCaregiver();
  const token = newToken();
  const made = await db.rpc('create_consent_link', { target: idSchema.parse(profileId), hash: hashToken(token) });
  if (made.error) return { error: messages.states.error };
  revalidatePath(`/family/${profileId}`);
  return { url: `${appUrl()}/consent/${token}` };
}

export async function confirmGuardian(profileId: string, form: FormData) {
  const { db } = await requireCaregiver();
  if (form.get('agree') !== 'on') return;
  const done = await db.rpc('confirm_guardian', { target: idSchema.parse(profileId), version: NOTICE_VERSION });
  if (done.error) throw new Error('guardian_confirmation_failed');
  revalidatePath(`/family/${profileId}`);
}

// For an adult child who cannot decide for themselves. The database refuses if they have already said no.
export async function confirmAdultGuardian(profileId: string, form: FormData) {
  const { db } = await requireCaregiver();
  if (form.get('agree') !== 'on') return;
  const done = await db.rpc('confirm_adult_guardian', { target: idSchema.parse(profileId), version: NOTICE_VERSION });
  if (done.error) throw new Error('guardian_confirmation_failed');
  revalidatePath(`/family/${profileId}`);
}

// They can decide after all: records lock until they answer for themselves.
export async function endGuardianDecision(profileId: string) {
  const { db } = await requireCaregiver();
  const done = await db.from('profiles').update({ needs_guardian: false }).eq('id', idSchema.parse(profileId));
  if (done.error) throw new Error('guardian_change_failed');
  revalidatePath(`/family/${profileId}`);
}
