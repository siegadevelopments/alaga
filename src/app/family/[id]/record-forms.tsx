'use client';

import { useActionState } from 'react';
import { keepFields } from '@/components/keep-fields';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { addCheckup, addErrand, addMedicine, type FormState } from '@/lib/records/actions';

const t = messages.records;
type Action = (state: FormState, form: FormData) => Promise<FormState>;

export type Values = {
  title?: string; dose?: string; times?: string[]; date?: string; time?: string; place?: string;
  count?: number; weekly?: boolean;
};
// Questions to show beside fields a draft could not fill.
type Questions = Partial<Record<'title' | 'times' | 'date' | 'time', string>>;
type FieldsProps = { prefix: string; values?: Values; ask?: Questions };

// The form is rebuilt after each save, which clears it and closes the panel.
function Panel({ title, action, children }: { title: string; action: Action; children: React.ReactNode }) {
  const [state, submit, saving] = useActionState(action, {});
  return (
    <details className="card" key={state.saved ?? 0}>
      <summary>{title}</summary>
      <form action={submit} onSubmit={keepFields(submit)}>
        {state.error && <p role="alert" className="notice">{state.error}</p>}
        {children}
        <SubmitButton busy={saving}>{t.save}</SubmitButton>
      </form>
    </details>
  );
}

const Field = ({ label, name, id, question, ...rest }: { label: string; name: string; id: string; question?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <>
    <label htmlFor={id}>{label}</label>
    {question && <p className="notice" id={`${id}-ask`}>{question}</p>}
    <input name={name} {...rest} id={id} aria-describedby={question ? `${id}-ask` : undefined} />
  </>
);

export function MedicineFields({ prefix, values = {}, ask = {}, today }: FieldsProps & { today: string }) {
  const times = values.times ?? [];
  return (
    <>
      <Field label={t.medicineName} name="title" id={`${prefix}-name`} maxLength={80} defaultValue={values.title} question={ask.title} required />
      <Field label={t.dose} name="dose" id={`${prefix}-dose`} maxLength={80} defaultValue={values.dose} />
      <fieldset>
        <legend>{t.times}</legend>
        {Array.from({ length: Math.max(4, times.length) }, (_, i) => (
          <Field key={i} label={t.time(i + 1)} name="times" id={`${prefix}-time-${i + 1}`} type="time" defaultValue={times[i]} question={i === 0 ? ask.times : undefined} required={i === 0} />
        ))}
      </fieldset>
      <Field label={t.start} name="startDate" id={`${prefix}-start`} type="date" defaultValue={values.date ?? today} required />
      <Field label={t.end} name="endDate" id={`${prefix}-end`} type="date" />
      <Field label={t.supply} name="supplyCount" id={`${prefix}-supply`} type="number" inputMode="numeric" min={0} max={10000} defaultValue={values.count} />
      <p className="muted">{t.supplyHelp}</p>
    </>
  );
}

export function CheckupFields({ prefix, values = {}, ask = {} }: FieldsProps) {
  return (
    <>
      <Field label={t.checkupTitle} name="title" id={`${prefix}-title`} maxLength={80} defaultValue={values.title} question={ask.title} required />
      <Field label={t.date} name="date" id={`${prefix}-date`} type="date" defaultValue={values.date} question={ask.date} required />
      <Field label={t.clock} name="time" id={`${prefix}-time`} type="time" defaultValue={values.time} question={ask.time} required />
      <Field label={t.place} name="place" id={`${prefix}-place`} maxLength={80} defaultValue={values.place} />
    </>
  );
}

export function ErrandFields({ prefix, values = {}, ask = {} }: FieldsProps) {
  return (
    <>
      <p className="muted">{t.errandHint}</p>
      <Field label={t.errandTitle} name="title" id={`${prefix}-title`} maxLength={80} defaultValue={values.title} question={ask.title} required />
      <Field label={t.date} name="date" id={`${prefix}-date`} type="date" defaultValue={values.date} question={ask.date} required />
      <Field label={t.clock} name="time" id={`${prefix}-time`} type="time" defaultValue={values.time} question={ask.time} required />
      <Field label={t.place} name="place" id={`${prefix}-place`} maxLength={80} defaultValue={values.place} />
      <label className="check">
        <input type="checkbox" name="weekly" defaultChecked={values.weekly} />
        <span>{t.weekly}</span>
      </label>
      <Field label={t.remindBefore} name="remindMinutes" id={`${prefix}-remind`} type="number" inputMode="numeric" min={0} max={1440} defaultValue={30} required />
    </>
  );
}

export function MedicineForm({ profileId, today }: { profileId: string; today: string }) {
  return (
    <Panel title={t.addMedicine} action={addMedicine.bind(null, profileId)}>
      <MedicineFields prefix="medicine" today={today} />
    </Panel>
  );
}

export function CheckupForm({ profileId }: { profileId: string }) {
  return (
    <Panel title={t.addCheckup} action={addCheckup.bind(null, profileId)}>
      <CheckupFields prefix="checkup" />
    </Panel>
  );
}

export function ErrandForm({ profileId }: { profileId: string }) {
  return (
    <Panel title={t.addErrand} action={addErrand.bind(null, profileId)}>
      <ErrandFields prefix="errand" />
    </Panel>
  );
}
