'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import * as rules from '@/lib/auth/rules';
import { emailForUsername } from '@/lib/auth/username';
import { userClient } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { homePath } from '@/lib/setup/read';

export type LoginState = { step: 'start' | 'code'; email: string; username?: string; error?: string; tries?: number };
const t = messages.login;

export async function loginAction(state: LoginState, form: FormData): Promise<LoginState> {
  const db = await userClient();
  const intent = form.get('intent');
  const fail = (error: string): LoginState => ({ ...state, error, tries: (state.tries ?? 0) + 1 });

  if (intent === 'password') {
    const who = String(form.get('who') ?? '').trim();
    const pass = String(form.get('password') ?? '');
    // One message for every failure, so this cannot be used to find out who has an account.
    const email = who.includes('@') ? who : rules.username.safeParse(who).success ? await emailForUsername(who) : null;
    const signedIn = await db.auth.signInWithPassword({ email: email ?? 'nobody@invalid.test', password: pass });
    if (signedIn.error) return fail(t.badPassword);
    redirect(await homePath(db));
  }

  if (intent === 'send' || intent === 'signup') {
    const email = z.email().safeParse(form.get('email'));
    if (!email.success) return fail(messages.states.formProblem);
    let name: string | undefined;
    if (intent === 'signup') {
      const chosen = rules.username.safeParse(form.get('username'));
      if (!chosen.success) return fail(t.badUsername);
      if (await emailForUsername(chosen.data)) return fail(t.usernameTaken);
      name = chosen.data;
    }
    const sent = await db.auth.signInWithOtp({ email: email.data });
    if (sent.error) return fail(t.sendFailed);
    return { step: 'code', email: email.data, username: name };
  }

  const code = z.string().trim().regex(/^\d{6}$/).safeParse(form.get('code'));
  if (!code.success) return fail(t.badCode);
  // A new account chooses its password only after the code proves the address is theirs.
  // That also replaces any password someone else set on this address first.
  const chosen = state.username ? rules.password.safeParse(form.get('password')) : null;
  if (chosen && !chosen.success) return fail(t.weakPassword);
  const checked = await db.auth.verifyOtp({ email: state.email, token: code.data, type: 'email' });
  if (checked.error) return fail(t.badCode);
  if (chosen) {
    const saved = await db.auth.updateUser({ password: chosen.data });
    if (saved.error && saved.error.code !== 'same_password') throw new Error('password_not_saved');
    // If someone took the name in the meantime, it can be chosen again in Settings.
    const named = await db.rpc('set_username', { name: state.username });
    if (named.error && named.error.code !== '23505') throw new Error('username_not_saved');
  }
  redirect(await homePath(db));
}
