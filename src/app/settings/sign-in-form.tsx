'use client';

import { useActionState } from 'react';
import { keepFields } from '@/components/keep-fields';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { saveSignIn, type SignInState } from './sign-in-actions';

const t = messages.login;

export function SignInForm({ username }: { username: string }) {
  const [state, action, busy] = useActionState(saveSignIn, {} as SignInState);
  return (
    <form action={action} onSubmit={keepFields(action)} className="card">
      <h2>{t.signInHeading}</h2>
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      {state.saved && <p role="status" className="done">{state.saved}</p>}
      <label htmlFor="username">{t.username}</label>
      <input id="username" name="username" defaultValue={username} autoComplete="username" autoCapitalize="none" minLength={3} maxLength={30} required />
      <label htmlFor="settings-password">{t.newPassword}</label>
      <input id="settings-password" name="password" type="password" autoComplete="new-password" maxLength={72} />
      <p className="muted">{t.passwordKeep} {t.passwordRule}</p>
      <SubmitButton busy={busy}>{t.saveSignIn}</SubmitButton>
    </form>
  );
}
