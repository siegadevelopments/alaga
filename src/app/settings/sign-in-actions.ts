'use server';

import * as rules from '@/lib/auth/rules';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';

const t = messages.login;
export type SignInState = { error?: string; saved?: string };

export async function saveSignIn(_: SignInState, form: FormData): Promise<SignInState> {
  const { db } = await requireCaregiver();
  const name = rules.username.safeParse(form.get('username'));
  if (!name.success) return { error: t.badUsername };
  const typed = String(form.get('password') ?? '');
  const pass = typed ? rules.password.safeParse(typed) : null;
  if (pass && !pass.success) return { error: t.weakPassword };
  const named = await db.rpc('set_username', { name: name.data });
  if (named.error) return { error: named.error.code === '23505' ? t.usernameTaken : messages.states.error };
  if (pass) {
    const saved = await db.auth.updateUser({ password: pass.data });
    if (saved.error && saved.error.code !== 'same_password') return { error: messages.states.error };
  }
  return { saved: t.signInSaved };
}
