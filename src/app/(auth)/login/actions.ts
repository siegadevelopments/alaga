'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { userClient } from '@/lib/db/server';
import { messages } from '@/lib/messages';

export type LoginState = { step: 'email' | 'code'; email: string; error?: string };

export async function loginAction(state: LoginState, form: FormData): Promise<LoginState> {
  const db = await userClient();
  if (form.get('code') === null) {
    const email = z.email().safeParse(form.get('email'));
    if (!email.success) return { step: 'email', email: '', error: messages.states.formProblem };
    const sent = await db.auth.signInWithOtp({ email: email.data });
    if (sent.error) return { step: 'email', email: email.data, error: messages.login.sendFailed };
    return { step: 'code', email: email.data };
  }
  const code = z.string().trim().regex(/^\d{6}$/).safeParse(form.get('code'));
  if (!code.success) return { ...state, error: messages.login.badCode };
  const checked = await db.auth.verifyOtp({ email: state.email, token: code.data, type: 'email' });
  if (checked.error) return { ...state, error: messages.login.badCode };
  redirect('/today');
}
