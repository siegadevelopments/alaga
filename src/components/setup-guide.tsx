import Link from 'next/link';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { hideGuide } from '@/lib/setup/actions';
import type { Step } from '@/lib/setup/steps';

const t = messages.setup;

// One step at a time, with what to have ready. The whole list is one tap away.
export function SetupGuide({ steps, open }: { steps: Step[] | null; open?: boolean }) {
  if (!steps) return null;
  const index = steps.findIndex((s) => !s.done);
  const step = steps[index]!;
  const text = t.steps[step.key](step.name, step.asGuardian);
  // A parent may take a while to answer. Pick-ups don't need to wait for that.
  const later = step.key === 'consent' ? steps.find((s) => s.key === 'first' && !s.done) : undefined;
  return (
    <section className="card guide" aria-label={t.title}>
      <p className="guide-count">{t.count(index + 1, steps.length)}</p>
      <div className="guide-bar" aria-hidden="true">
        {steps.map((s) => <span key={s.key} className={s.done ? 'guide-done' : s.key === step.key ? 'guide-now' : undefined} />)}
      </div>
      <h2>{text.title}</h2>
      <p>{text.why}</p>
      <p className="muted">{text.ready}</p>
      <Link className="button" href={step.href}>{text.action}</Link>
      {later && <p><Link href={later.href}>{t.whileWaiting}</Link></p>}
      <details open={open}>
        <summary>{t.all}</summary>
        <ol>
          {steps.map((s) => (
            <li key={s.key}>
              {t.steps[s.key](s.name, s.asGuardian).title}
              {s.done && <span className="done"> ✓ {t.done}</span>}
            </li>
          ))}
        </ol>
        <form action={hideGuide}>
          <SubmitButton className="button-secondary">{t.hide}</SubmitButton>
        </form>
      </details>
    </section>
  );
}
