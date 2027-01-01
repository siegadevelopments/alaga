import { SubmitButton } from '@/components/submit-button';
import { formatDay, formatTime, manilaDate } from '@/lib/dates';
import { messages } from '@/lib/messages';
import { removeRecord, stopMedicine, updateSupply } from '@/lib/records/actions';
import { daysLeft, manilaInstant, type Records } from '@/lib/records/schedule';

const t = messages.records;

const Remove = ({ table, id, what }: { table: 'medicines' | 'checkups' | 'errands'; id: string; what: string }) => (
  <details>
    <summary>{t.removeLabel(what)}</summary>
    <form action={removeRecord.bind(null, table, id)}>
      <SubmitButton className="button-secondary">{t.remove}</SubmitButton>
    </form>
  </details>
);

export function MedicineList({ medicines, now }: { medicines: Records['medicines']; now: Date }) {
  if (medicines.length === 0) return <p className="muted">{t.noMedicines}</p>;
  const today = manilaDate(now);
  return (
    <ul className="list">
      {medicines.map((m) => {
        const ended = m.end_date !== null && m.end_date < today;
        const left = daysLeft(m, now);
        return (
          <li key={m.id} className="card">
            <strong>{m.name}</strong>
            <div className="muted">
              {[m.dose, ...[...m.times].sort().map((time) => formatTime(manilaInstant(today, time)))].filter(Boolean).join(' · ')}
            </div>
            {ended ? (
              <p className="muted">{t.ended(formatDay(manilaInstant(m.end_date!, '12:00')))}</p>
            ) : (
              <>
                {left !== null && <p>{t.daysLeft(left)}</p>}
                <form action={updateSupply.bind(null, m.id)}>
                  <label htmlFor={`supply-${m.id}`}>{t.supply}</label>
                  <input id={`supply-${m.id}`} name="supplyCount" type="number" inputMode="numeric" min={0} max={10000} required />
                  <SubmitButton className="button-secondary">{t.updateSupply}</SubmitButton>
                </form>
                <form action={stopMedicine.bind(null, m.id)}>
                  <SubmitButton className="button-secondary">{t.stop}</SubmitButton>
                </form>
              </>
            )}
            <Remove table="medicines" id={m.id} what={m.name} />
          </li>
        );
      })}
    </ul>
  );
}

export function CheckupList({ checkups, now }: { checkups: Records['checkups']; now: Date }) {
  if (checkups.length === 0) return <p className="muted">{t.noCheckups}</p>;
  const groups = [
    { title: t.upcoming, rows: checkups.filter((c) => new Date(c.due_at) >= now) },
    { title: t.past, rows: checkups.filter((c) => new Date(c.due_at) < now).reverse() },
  ];
  return groups.filter((g) => g.rows.length).map((g) => (
    <section key={g.title}>
      <h3>{g.title}</h3>
      <ul className="list">
        {g.rows.map((c) => (
          <li key={c.id} className="card">
            <strong>{c.title}</strong>
            <div className="muted">{[formatDay(c.due_at), formatTime(c.due_at), c.place].filter(Boolean).join(' · ')}</div>
            <Remove table="checkups" id={c.id} what={c.title} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

export function ErrandList({ errands }: { errands: Records['errands'] }) {
  if (errands.length === 0) return <p className="muted">{t.noErrands}</p>;
  return (
    <ul className="list">
      {errands.map((e) => (
        <li key={e.id} className="card">
          <strong>{e.title}</strong>
          <div className="muted">
            {[formatDay(e.starts_at), formatTime(e.starts_at), e.place, e.weekly ? t.everyWeek : ''].filter(Boolean).join(' · ')}
          </div>
          <Remove table="errands" id={e.id} what={e.title} />
        </li>
      ))}
    </ul>
  );
}
