'use client';

import { useActionState, useState } from 'react';
import { keepFields } from '@/components/keep-fields';
import { SubmitButton } from '@/components/submit-button';
import { draftMessage } from '@/lib/ai/actions';
import type { DraftResult } from '@/lib/ai/draft';
import { looksLikeEmergency } from '@/lib/ai/emergency';
import type { Reading } from '@/lib/ai/read';
import { messages } from '@/lib/messages';
import { addSpending } from '@/lib/money/actions';
import { addCheckup, addErrand, addMedicine, updateSupply, type FormState } from '@/lib/records/actions';
import { CheckupFields, ErrandFields, MedicineFields, type Values } from './record-forms';

const t = messages.ask;
type Medicine = { id: string; name: string };
type Props = { profileId: string; nickname: string; locked: boolean; today: string; medicines: Medicine[] };

function Emergency() {
  return (
    <div role="alert" className="emergency">
      <h2>{messages.emergency.title}</h2>
      <p>{messages.emergency.body}</p>
      <a className="button" href="tel:911">{messages.emergency.call}</a>
    </div>
  );
}

function DraftCard({ reading, profileId, today, medicines, onClose }: { reading: Reading; profileId: string; today: string; medicines: Medicine[]; onClose: (saved: boolean) => void }) {
  const values: Values = {
    title: reading.title ?? undefined, dose: reading.dose ?? undefined, times: reading.times,
    date: reading.date ?? undefined, time: reading.time ?? undefined, place: reading.place ?? undefined,
    count: reading.count ?? undefined, weekly: reading.weekly,
  };
  const ask = {
    title: reading.title ? undefined : t.missing.title,
    times: reading.times.length ? undefined : t.missing.times,
    // A medicine starts today unless the message says otherwise.
    date: reading.date ? undefined : t.missing.date,
    time: reading.time ? undefined : t.missing.time,
  };
  const match = medicines.find((m) => m.name.toLowerCase().includes((reading.title ?? '').toLowerCase()) && reading.title);

  const save = async (state: FormState, form: FormData): Promise<FormState> => {
    if (reading.kind === 'supply') {
      await updateSupply(String(form.get('medicineId')), form);
      onClose(true);
      return {};
    }
    if (reading.kind === 'spending') {
      const spent = await addSpending(state, form);
      if (!spent.error) onClose(true);
      return spent;
    }
    const add = { medicine: addMedicine, checkup: addCheckup, errand: addErrand }[reading.kind as 'medicine' | 'checkup' | 'errand'];
    const result = await add(profileId, state, form);
    if (!result.error) onClose(true);
    return result;
  };
  const [state, action, saving] = useActionState(save, {});
  const noMedicine = reading.kind === 'supply' && medicines.length === 0;

  return (
    <form action={action} onSubmit={keepFields(action)} className="card card-soft" aria-label={t.understood}>
      <h2>{t.understood}</h2>
      <p className="muted">{t.check}</p>
      {state.error && <p role="alert" className="notice">{state.error}</p>}
      {reading.kind === 'medicine' && <MedicineFields prefix="draft" values={values} ask={ask} today={today} />}
      {reading.kind === 'checkup' && <CheckupFields prefix="draft" values={values} ask={ask} />}
      {reading.kind === 'errand' && <ErrandFields prefix="draft" values={values} ask={ask} />}
      {reading.kind === 'spending' && (
        <>
          <input type="hidden" name="profileId" value={profileId} />
          <label htmlFor="draft-amount">{messages.money.amount}</label>
          {reading.amountPesos === null && <p className="notice">{t.missing.amount}</p>}
          <input id="draft-amount" name="amount" inputMode="decimal" defaultValue={reading.amountPesos ?? undefined} required />
          <label htmlFor="draft-spent">{messages.money.date}</label>
          <input id="draft-spent" name="date" type="date" defaultValue={reading.date ?? today} required />
          <label htmlFor="draft-note">{messages.money.note}</label>
          <input id="draft-note" name="note" maxLength={80} defaultValue={reading.title ?? ''} />
        </>
      )}
      {noMedicine && <p>{t.noMedicine}</p>}
      {reading.kind === 'supply' && !noMedicine && (
        <>
          <label htmlFor="draft-medicine">{t.whichMedicine}</label>
          <select id="draft-medicine" name="medicineId" defaultValue={match?.id ?? ''} required>
            <option value="" disabled />
            {medicines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <label htmlFor="draft-count">{messages.records.supply}</label>
          {reading.count === null && <p className="notice">{t.missing.count}</p>}
          <input id="draft-count" name="supplyCount" type="number" min={0} max={10000} defaultValue={reading.count ?? undefined} required />
        </>
      )}
      <div className="row">
        {/* The browser blocks Save while a required field is empty. */}
        {!noMedicine && <SubmitButton busy={saving}>{messages.records.save}</SubmitButton>}
        <button type="button" className="button-secondary" disabled={saving} onClick={() => onClose(false)}>{t.discard}</button>
      </div>
    </form>
  );
}

export function MessageBox({ profileId, nickname, locked, today, medicines }: Props) {
  const [text, setText] = useState('');
  const [emergency, setEmergency] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DraftResult | null>(null);
  const [saved, setSaved] = useState(false);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    // Warn first: this needs no network, consent or AI.
    setEmergency(looksLikeEmergency(text));
    setResult(null);
    setSaved(false);
    if (locked) return setResult({ status: 'locked', emergency: false });
    setBusy(true);
    try {
      const answer = await draftMessage(profileId, text);
      setResult(answer);
      if (answer.emergency) setEmergency(true);
    } catch {
      setResult({ status: 'unavailable', emergency: false });
    } finally {
      setBusy(false);
    }
  }

  const reply = result && result.status !== 'draft'
    ? {
        reply: result.status === 'reply' && result.medical ? t.medical : t.notRecord,
        switch: result.status === 'switch' ? t.switch(result.name) : '',
        locked: t.locked, limit: t.limit, unavailable: t.unavailable, someone_else: t.someoneElse, invalid: t.invalid,
      }[result.status]
    : null;

  return (
    <section>
      {emergency && <Emergency />}
      <form onSubmit={send} className="card">
        <h2>{t.title(nickname)}</h2>
        <label htmlFor="message">{t.label}</label>
        <textarea id="message" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} required />
        <p className="muted">{t.notice}</p>
        <button type="submit" disabled={busy}>{t.send}</button>
      </form>
      {busy && <p role="status">{t.reading}</p>}
      {reply && (
        <p role="status" className="card">
          {reply} {result?.status === 'locked' && <a href="#consent">{t.toConsent}</a>}
          {!locked && result?.status !== 'switch' && result?.status !== 'someone_else' && <a href="#add-records">{t.toForm}</a>}
        </p>
      )}
      {saved && <p role="status" className="done">✓ {t.saved}</p>}
      {result?.status === 'draft' && (
        <DraftCard
          reading={result.reading}
          profileId={profileId}
          today={today}
          medicines={medicines}
          onClose={(wasSaved) => {
            setResult(null);
            setSaved(wasSaved);
            if (wasSaved) setText('');
          }}
        />
      )}
    </section>
  );
}
