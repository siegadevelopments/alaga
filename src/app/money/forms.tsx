'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { addSpending, saveHousehold } from '@/lib/money/actions';

const t = messages.money;

export function SpendingForm({ people, today }: { people: { id: string; nickname: string }[]; today: string }) {
  const [state, action] = useActionState(addSpending, {});
  return (
    <form action={action} className="card" key={state.saved ?? 0}>
      <h2>{t.add}</h2>
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      <label htmlFor="profileId">{t.who}</label>
      <select id="profileId" name="profileId">{people.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}</select>
      <label htmlFor="amount">{t.amount}</label>
      <input id="amount" name="amount" inputMode="decimal" required />
      <label htmlFor="date">{t.date}</label>
      <input id="date" name="date" type="date" defaultValue={today} required />
      <label htmlFor="note">{t.note}</label>
      <input id="note" name="note" maxLength={80} />
      <SubmitButton>{messages.records.save}</SubmitButton>
    </form>
  );
}

export function BudgetForm({ current }: { current: number | null }) {
  const [state, action] = useActionState(saveHousehold, {});
  return (
    <form action={action} className="card">
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      <label htmlFor="healthBudget">{t.budget}</label>
      <input id="healthBudget" name="healthBudget" inputMode="decimal" defaultValue={current === null ? '' : current / 100} />
      <SubmitButton className="button-secondary">{t.saveBudget}</SubmitButton>
    </form>
  );
}
