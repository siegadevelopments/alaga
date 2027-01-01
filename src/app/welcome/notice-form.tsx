'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { acceptNotice } from './actions';

const t = messages.welcome;

export function NoticeForm() {
  const [error, action] = useActionState(acceptNotice, null);
  return (
    <form action={action}>
      {error && <p role="alert" className="notice">{error}</p>}
      <label htmlFor="name">{t.name}</label>
      <input id="name" name="name" maxLength={40} autoComplete="given-name" required />
      <label htmlFor="birthYear">{t.birthYear}</label>
      <input id="birthYear" name="birthYear" type="number" inputMode="numeric" min={1900} max={2200} required />
      <SubmitButton>{t.accept}</SubmitButton>
    </form>
  );
}
