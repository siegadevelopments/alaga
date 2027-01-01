'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { answerConsent, type Answer } from './actions';

const t = messages.consent;

export function AnswerForm({ token, who, contact }: { token: string; who: string | null; contact: string }) {
  const [answer, action] = useActionState<Answer, FormData>(answerConsent.bind(null, token), null);
  if (answer === 'agreed') return <p role="status" className="card">{t.thanksYes}</p>;
  if (answer === 'declined') return <p role="status" className="card">{t.thanksNo}</p>;
  if (answer === 'dead' || who === null) return <p role="status" className="card">{t.dead}</p>;
  return (
    <>
      <p>{t.asking(who)}</p>
      <ul>{t.points.map((point) => <li key={point}>{point}</li>)}</ul>
      <p>{t.withdraw(contact)}</p>
      <form action={action}>
        <div className="row">
          {/* Both choices carry the same visual weight. */}
          <SubmitButton name="answer" value="agree" className="button-secondary">{t.agree}</SubmitButton>
          <SubmitButton name="answer" value="decline" className="button-secondary">{t.decline}</SubmitButton>
        </div>
      </form>
    </>
  );
}
