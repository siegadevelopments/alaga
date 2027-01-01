'use client';

import { useActionState } from 'react';
import { keepFields } from '@/components/keep-fields';
import { SubmitButton } from '@/components/submit-button';
import { askForMeals } from '@/lib/ai/meal-actions';
import type { MealState } from '@/lib/ai/meal-request';
import { messages } from '@/lib/messages';
import { saveHousehold, saveRestrictions } from '@/lib/money/actions';
import { formatPesos } from '@/lib/money/money';

const t = messages.meals;

export function HouseholdForm({ budget, size }: { budget: number | null; size: number | null }) {
  const [state, action, saving] = useActionState(saveHousehold, {});
  return (
    <form action={action} onSubmit={keepFields(action)} className="card">
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      <label htmlFor="foodBudget">{t.budget}</label>
      <input id="foodBudget" name="foodBudget" inputMode="decimal" defaultValue={budget === null ? '' : budget / 100} required />
      <label htmlFor="size">{t.size}</label>
      <input id="size" name="size" type="number" min={1} max={30} defaultValue={size ?? ''} required />
      <SubmitButton busy={saving} className="button-secondary">{t.save}</SubmitButton>
    </form>
  );
}

export function RestrictionForm({ profileId, nickname, allergies, other }: { profileId: string; nickname: string; allergies: string; other: string }) {
  const [state, action, saving] = useActionState(saveRestrictions.bind(null, profileId), {});
  return (
    <details className="card">
      <summary>{nickname}</summary>
      <form action={action} onSubmit={keepFields(action)}>
        {state.error && <p role="alert" className="notice">{state.error}</p>}
        <label htmlFor={`allergies-${profileId}`}>{t.allergies}</label>
        <input id={`allergies-${profileId}`} name="allergies" maxLength={200} defaultValue={allergies} />
        <label htmlFor={`other-${profileId}`}>{t.other}</label>
        <input id={`other-${profileId}`} name="other" maxLength={200} defaultValue={other} />
        <SubmitButton busy={saving}>{t.save}</SubmitButton>
      </form>
    </details>
  );
}

export function MealIdeas() {
  const [state, action] = useActionState<MealState>(askForMeals, {});
  return (
    <>
      <form action={action}>
        <SubmitButton>{t.ask}</SubmitButton>
      </form>
      {state.problem && <p role="status" className="notice">{t[state.problem]}</p>}
      {state.meals && (
        <section aria-live="polite">
          <p className="notice">{t.check}</p>
          {state.meals.map((meal) => (
            <article key={meal.name} className="card">
              <h2>{meal.name}</h2>
              <p className="muted">{t.cost(formatPesos(Math.round(meal.estimatedPesos * 100)))}</p>
              <ul>{meal.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
              <p>{meal.steps}</p>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
