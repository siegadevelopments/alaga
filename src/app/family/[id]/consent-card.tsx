import { SubmitButton } from '@/components/submit-button';
import type { ConsentKind, ConsentState } from '@/lib/consent/status';
import { formatDay } from '@/lib/dates';
import { messages } from '@/lib/messages';
import { confirmGuardian } from './actions';
import { ConsentLink } from './consent-link';

const t = messages.consent;

export function ConsentCard({ profileId, nickname, kind, consent }: { profileId: string; nickname: string; kind: ConsentKind; consent: ConsentState }) {
  if (consent.state === 'active') return <p className="muted">✓ {t.ready}</p>;

  if (kind === 'guardian') {
    return (
      <form action={confirmGuardian.bind(null, profileId)} className="card card-soft">
        <h2>{t.guardianAsk(nickname)}</h2>
        <label className="check">
          <input type="checkbox" name="agree" required />
          <span>{t.guardianConfirm}</span>
        </label>
        <SubmitButton>{t.guardianSave}</SubmitButton>
      </form>
    );
  }

  const status = {
    none: t.none,
    pending: consent.state === 'pending' ? t.pending(formatDay(consent.expiresAt)) : '',
    expired: t.expired,
    declined: t.declined,
    withdrawn: t.stopped,
    voided: t.changed,
  }[consent.state];

  return (
    <section className="card card-soft">
      <h2>{t.decides(nickname)}</h2>
      <p>{status}</p>
      <ConsentLink profileId={profileId} again={consent.state !== 'none'} />
    </section>
  );
}
