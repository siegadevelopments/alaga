'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { loginAction } from './actions';

const t = messages.login;

export function LoginForm() {
  const [state, action] = useActionState(loginAction, { step: 'email' as const, email: '' });
  return (
    <>
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      {state.step === 'email' ? (
        <form action={action} key="email">
          <label htmlFor="email">{t.email}</label>
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.email} required />
          <SubmitButton>{t.send}</SubmitButton>
        </form>
      ) : (
        <form action={action} key="code">
          <p role="status">{t.sent}</p>
          <label htmlFor="code">{t.code}</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
          <SubmitButton>{t.verify}</SubmitButton>
        </form>
      )}
    </>
  );
}
