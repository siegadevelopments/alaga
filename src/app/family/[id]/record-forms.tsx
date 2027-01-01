'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { messages } from '@/lib/messages';
import { addCheckup, addErrand, addMedicine, type FormState } from '@/lib/records/actions';

const t = messages.records;
type Action = (state: FormState, form: FormData) => Promise<FormState>;

// The form is rebuilt after each save, which clears it and closes the panel.
function Panel({ title, action, children }: { title: string; action: Action; children: React.ReactNode }) {
  const [state, submit] = useActionState(action, {});
  return (
    <details className="card" key={state.saved ?? 0}>
      <summary>{title}</summary>
      <form action={submit}>
        {state.error && <p role="alert" className="notice">{state.error}</p>}
        {children}
        <SubmitButton>{t.save}</SubmitButton>
      </form>
    </details>
  );
}

const Field = ({ label, name, ...rest }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <>
    <label htmlFor={`${rest.form ?? ''}${rest.id ?? name}`}>{label}</label>
    <input name={name} {...rest} id={`${rest.form ?? ''}${rest.id ?? name}`} />
  </>
);

export function MedicineForm({ profileId, today }: { profileId: string; today: string }) {
  return (
    <Panel title={t.addMedicine} action={addMedicine.bind(null, profileId)}>
      <Field label={t.medicineName} name="name" id="medicine-name" maxLength={80} required />
      <Field label={t.dose} name="dose" id="medicine-dose" maxLength={80} />
      <fieldset>
        <legend>{t.times}</legend>
        {[1, 2, 3, 4].map((n) => (
          <Field key={n} label={t.time(n)} name="times" id={`medicine-time-${n}`} type="time" required={n === 1} />
        ))}
      </fieldset>
      <Field label={t.start} name="startDate" id="medicine-start" type="date" defaultValue={today} required />
      <Field label={t.end} name="endDate" id="medicine-end" type="date" />
      <Field label={t.supply} name="supplyCount" id="medicine-supply" type="number" inputMode="numeric" min={0} max={10000} />
      <p className="muted">{t.supplyHelp}</p>
    </Panel>
  );
}

export function CheckupForm({ profileId }: { profileId: string }) {
  return (
    <Panel title={t.addCheckup} action={addCheckup.bind(null, profileId)}>
      <Field label={t.checkupTitle} name="title" id="checkup-title" maxLength={80} required />
      <Field label={t.date} name="date" id="checkup-date" type="date" required />
      <Field label={t.clock} name="time" id="checkup-time" type="time" required />
      <Field label={t.place} name="place" id="checkup-place" maxLength={80} />
    </Panel>
  );
}

export function ErrandForm({ profileId }: { profileId: string }) {
  return (
    <Panel title={t.addErrand} action={addErrand.bind(null, profileId)}>
      <p className="muted">{t.errandHint}</p>
      <Field label={t.errandTitle} name="title" id="errand-title" maxLength={80} required />
      <Field label={t.date} name="date" id="errand-date" type="date" required />
      <Field label={t.clock} name="time" id="errand-time" type="time" required />
      <Field label={t.place} name="place" id="errand-place" maxLength={80} />
      <label className="check">
        <input type="checkbox" name="weekly" />
        <span>{t.weekly}</span>
      </label>
      <Field label={t.remindBefore} name="remindMinutes" id="errand-remind" type="number" inputMode="numeric" min={0} max={1440} defaultValue={30} required />
    </Panel>
  );
}
