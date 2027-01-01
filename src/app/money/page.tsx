import { Nav } from '@/components/nav';
import { Ring } from '@/components/ring';
import { SubmitButton } from '@/components/submit-button';
import { formatDay, manilaDate } from '@/lib/dates';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { removeSpending } from '@/lib/money/actions';
import { formatPesos, monthOf, monthSummary } from '@/lib/money/money';
import { BudgetForm, SpendingForm } from './forms';

const t = messages.money;

export default async function MoneyPage() {
  const { db } = await requireCaregiver();
  const now = new Date();
  const month = monthOf(now);
  const [account, profiles, spending] = await Promise.all([
    db.from('accounts').select('health_budget_centavos').single(),
    db.from('profiles').select('id, nickname').order('created_at'),
    db.from('spending').select('id, profile_id, amount_centavos, spent_on, note').gte('spent_on', `${month}-01`).order('spent_on', { ascending: false }),
  ]);
  if (account.error || profiles.error || spending.error) throw new Error('money_lookup_failed');

  const people = [];
  for (const p of profiles.data) {
    const consent = await db.rpc('has_active_consent', { target: p.id });
    if (consent.error) throw new Error('consent_lookup_failed');
    if (consent.data === true) people.push(p);
  }
  const rows = spending.data.filter((r) => r.spent_on.startsWith(month));
  const budget = account.data.health_budget_centavos as number | null;
  const { total, over } = monthSummary(rows, month, budget);
  const names = new Map(profiles.data.map((p) => [p.id, p.nickname]));

  return (
    <main>
      <h1>{t.title}</h1>
      <section className="card">
        <h2>{t.thisMonth}</h2>
        <div className="summary">
          {budget !== null && budget > 0 && <Ring part={total} whole={budget} label="₱" />}
          <p>
            <strong className="big">{formatPesos(total)}</strong>
            {budget !== null && <span className="muted">{t.budgetOf(formatPesos(budget))}</span>}
          </p>
        </div>
        {over > 0 && <p className="notice">{t.over(formatPesos(over))}</p>}
      </section>
      {rows.length === 0 && <p className="muted">{t.empty}</p>}
      <ul className="list">
        {rows.map((r) => (
          <li key={r.id} className="card">
            <strong>{formatPesos(r.amount_centavos)}</strong>
            <div className="muted">{[names.get(r.profile_id), formatDay(`${r.spent_on}T12:00:00+08:00`), r.note].filter(Boolean).join(' · ')}</div>
            <details>
              <summary>{messages.records.removeLabel(formatPesos(r.amount_centavos))}</summary>
              <form action={removeSpending.bind(null, r.id)}>
                <SubmitButton className="button-secondary">{messages.records.remove}</SubmitButton>
              </form>
            </details>
          </li>
        ))}
      </ul>
      {people.length ? <SpendingForm people={people} today={manilaDate(now)} /> : <p className="card card-soft">{t.noOne}</p>}
      <BudgetForm current={budget} />
      <Nav current="money" />
    </main>
  );
}
