'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { deleteAccount, deleteProfile, signOut } from '@/lib/privacy/actions';
import { removeSubscription } from '@/lib/reminders/actions';

const t = messages.settings;

// The second step: the caregiver types the name of what they are deleting.
function ConfirmDelete({ action, name, title, warning, id }: { action: (state: string | null, form: FormData) => Promise<string | null>; name: string; title: string; warning: string; id: string }) {
  const [error, submit] = useActionState(action, null);
  return (
    <details>
      <summary>{title}</summary>
      <form action={submit}>
        <p className="notice">{warning}</p>
        {error && <p role="alert" className="notice">{error}</p>}
        <label htmlFor={id}>{t.typeName(name)}</label>
        <input id={id} name="confirm" autoComplete="off" required />
        <SubmitButton>{t.deleteForGood}</SubmitButton>
      </form>
    </details>
  );
}

export const DeleteProfile = ({ profileId, name }: { profileId: string; name: string }) => (
  <ConfirmDelete action={deleteProfile.bind(null, profileId)} name={name} title={t.deleteMember(name)} warning={t.memberWarning(name)} id={`confirm-${profileId}`} />
);

export const DeleteAccount = ({ name }: { name: string }) => (
  <ConfirmDelete action={deleteAccount} name={name} title={t.deleteAccount} warning={t.accountWarning} id="confirm-account" />
);

export function SignOut() {
  // Stops reminders reaching a phone that has been signed out.
  async function leave() {
    const registration = await navigator.serviceWorker?.getRegistration('/sw.js');
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await removeSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }
    await signOut();
  }
  return (
    <form action={leave}>
      <SubmitButton className="button-secondary">{t.signOut}</SubmitButton>
    </form>
  );
}
