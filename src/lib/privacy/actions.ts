'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { adminClient } from '@/lib/db/admin';
import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';

const typed = (form: FormData) => String(form.get('confirm') ?? '').trim();

export async function deleteProfile(profileId: string, _: string | null, form: FormData): Promise<string | null> {
  const { db } = await requireCaregiver();
  const id = idSchema.parse(profileId);
  const profile = await db.from('profiles').select('nickname, relation').eq('id', id).maybeSingle();
  if (profile.error || !profile.data || profile.data.relation === 'self') return messages.states.error;
  if (typed(form) !== profile.data.nickname) return messages.settings.nameMismatch;
  const removed = await db.from('profiles').delete().eq('id', id);
  if (removed.error) return messages.states.error;
  revalidatePath('/', 'layout');
  redirect('/settings');
}

export async function deleteAccount(_: string | null, form: FormData): Promise<string | null> {
  const { db, userId, displayName } = await requireCaregiver();
  if (typed(form) !== displayName) return messages.settings.nameMismatch;
  // Removing the login removes everything tied to it. The ID comes from the session, never the browser.
  const removed = await adminClient().auth.admin.deleteUser(userId);
  if (removed.error) return messages.states.error;
  await db.auth.signOut({ scope: 'local' });
  redirect('/login');
}

export async function signOut() {
  const { db } = await requireCaregiver();
  await db.auth.signOut({ scope: 'local' });
  redirect('/login');
}
