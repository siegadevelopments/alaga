'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { makeConsentLink, type LinkState } from './actions';

const t = messages.consent;

export function ConsentLink({ profileId, again }: { profileId: string; again: boolean }) {
  const [state, action] = useActionState<LinkState>(() => makeConsentLink(profileId), {});
  return (
    <form action={action}>
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      {state.url && (
        <>
          <p role="status">{t.linkReady}</p>
          <label htmlFor="link">{t.linkLabel}</label>
          <input id="link" readOnly value={state.url} onFocus={(e) => e.currentTarget.select()} />
        </>
      )}
      <SubmitButton>{again || state.url ? t.resend : t.send}</SubmitButton>
    </form>
  );
}
