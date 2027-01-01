'use client';

import { useActionState, useState } from 'react';
import { keepFields } from '@/components/keep-fields';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { loginAction, type LoginState } from './actions';

const t = messages.login;
type Mode = 'password' | 'create' | 'code';

export function LoginForm({ google }: { google: boolean }) {
  const [mode, setMode] = useState<Mode>('password');
  const [state, action, busy] = useActionState(loginAction, { step: 'start', email: '' } as LoginState);
  const switchTo = (next: Mode, label: string) => (
    <button type="button" className="button-link" onClick={() => setMode(next)}>{label}</button>
  );

  if (state.step === 'code') {
    return (
      <form action={action} onSubmit={keepFields(action)} key="code">
        {state.error && <p role="alert" className="notice">{state.error}</p>}
        <p role="status">{t.sent}</p>
        <label htmlFor="code">{t.code}</label>
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
        {state.username && (
          <>
            <label htmlFor="new-password">{t.newPassword}</label>
            <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required />
            <p className="muted">{t.passwordRule}</p>
          </>
        )}
        <SubmitButton busy={busy}>{state.username ? t.finish : t.verify}</SubmitButton>
      </form>
    );
  }

  return (
    <>
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      {mode === 'password' && (
        <form action={action} onSubmit={keepFields(action)} key="password">
          <input type="hidden" name="intent" value="password" />
          <label htmlFor="who">{t.who}</label>
          <input id="who" name="who" autoComplete="username" autoCapitalize="none" required />
          <label htmlFor="password">{t.password}</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
          <SubmitButton busy={busy}>{t.verify}</SubmitButton>
        </form>
      )}
      {mode === 'create' && (
        <form action={action} onSubmit={keepFields(action)} key="create">
          <input type="hidden" name="intent" value="signup" />
          <label htmlFor="username">{t.username}</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none" minLength={3} maxLength={30} required />
          <p className="muted">{t.usernameRule}</p>
          <label htmlFor="email">{t.email}</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <SubmitButton busy={busy}>{t.create}</SubmitButton>
        </form>
      )}
      {mode === 'code' && (
        <form action={action} onSubmit={keepFields(action)} key="send">
          <input type="hidden" name="intent" value="send" />
          <label htmlFor="email">{t.email}</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <SubmitButton busy={busy}>{t.send}</SubmitButton>
        </form>
      )}
      {google && <a className="button button-secondary" href="/auth/google">{t.google}</a>}
      <div className="login-other">
        {mode !== 'password' && switchTo('password', t.usePassword)}
        {mode !== 'create' && switchTo('create', t.newHere)}
        {mode !== 'code' && switchTo('code', t.useCode)}
      </div>
    </>
  );
}
