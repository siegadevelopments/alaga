import { SubmitButton } from '@/components/submit-button';
import type { ConsentKind, ConsentState } from '@/lib/consent/status';
import { formatDay } from '@/lib/dates';
import { messages } from '@/lib/messages';
import { confirmAdultGuardian, confirmGuardian, endGuardianDecision } from './actions';
import { ConsentLink } from './consent-link';

const t = messages.consent;

function GuardianForm({ action, title, confirm }: { action: (form: FormData) => Promise<void>; title: string; confirm: string }) {
  return (
    <form action={action} className="card card-soft">
      <h2>{title}</h2>
      <label className="check">
        <input type="checkbox" name="agree" required />
        <span>{confirm}</span>
      </label>
      <SubmitButton>{t.guardianSave}</SubmitButton>
    </form>
  );
}

const CanDecide = ({ profileId, nickname }: { profileId: string; nickname: string }) => (
  <form action={endGuardianDecision.bind(null, profileId)}>
    <SubmitButton className="button-secondary">{t.canDecide(nickname)}</SubmitButton>
  </form>
);

type Props = { profileId: string; nickname: string; adultChild: boolean; kind: ConsentKind; consent: ConsentState };

export function ConsentCard({ profileId, nickname, adultChild, kind, consent }: Props) {
  if (consent.state === 'active') {
    return (
      <>
        <p className="muted">✓ {t.ready}</p>
        {kind === 'adult_guardian' && <CanDecide profileId={profileId} nickname={nickname} />}
      </>
    );
  }

  if (kind === 'guardian') {
    return <GuardianForm action={confirmGuardian.bind(null, profileId)} title={t.guardianAsk(nickname)} confirm={t.guardianConfirm} />;
  }
  const declaration = (
    <GuardianForm action={confirmAdultGuardian.bind(null, profileId)} title={t.adultGuardianAsk(nickname)} confirm={t.adultGuardianConfirm} />
  );
  if (kind === 'adult_guardian') {
    return (
      <>
        <p className="notice">{t.adultGuardianAgain(nickname)}</p>
        {declaration}
        <CanDecide profileId={profileId} nickname={nickname} />
      </>
    );
  }

  const status = {
    none: t.none(nickname),
    pending: consent.state === 'pending' ? t.pending(formatDay(consent.expiresAt)) : '',
    expired: t.expired,
    declined: t.declined,
    withdrawn: t.stopped,
    voided: t.changed,
  }[consent.state];

  // A guardian may not declare for someone who has already said no.
  const refused = consent.state === 'declined' || consent.state === 'withdrawn';
  return (
    <>
      <section className="card card-soft">
        <h2>{t.decides(nickname)}</h2>
        <p>{status}</p>
        <ConsentLink profileId={profileId} again={consent.state !== 'none'} />
      </section>
      {adultChild && !refused && (
        <details>
          <summary>{t.cannotDecide(nickname)}</summary>
          {declaration}
        </details>
      )}
    </>
  );
}
