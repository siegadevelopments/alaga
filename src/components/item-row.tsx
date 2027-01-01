import { SubmitButton } from '@/components/submit-button';
import { formatTime } from '@/lib/dates';
import { messages } from '@/lib/messages';
import { setMark } from '@/lib/records/actions';
import type { Item } from '@/lib/records/schedule';

const t = messages.today;

const icons = {
  medicine: 'M10.500 20.500a4.950 4.950 0 0 1-7-7l10-10a4.950 4.950 0 0 1 7 7Zm-2-12 7 7',
  checkup: 'M5 4h14v17H5Zm4-2v4m6-4v4m-3 4v7m-3.500-3.500h7',
  errand: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11Zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
};

export function ItemRow({ item, today }: { item: Item; today: string }) {
  const medicine = item.kind === 'medicine';
  const mark = setMark.bind(null, { kind: item.kind, id: item.id, profileId: item.profileId, occursAt: item.occursAt, done: !item.done });
  return (
    <li className={`card tile tile-${item.done ? 'done' : item.kind}`}>
      <svg className="tile-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[item.kind]} /></svg>
      <strong className="tile-title">{item.title}</strong>
      <div className="muted">
        {item.date !== today && `${t.yesterday}, `}
        {formatTime(item.occursAt)}
        {item.detail && ` · ${item.detail}`}
      </div>
      {item.missed && <p className="notice">{medicine ? t.missed : t.missedOther}</p>}
      {item.done && <p className="done">✓ {medicine ? t.taken : t.done}</p>}
      <form action={mark}>
        <SubmitButton className={item.done ? 'button-secondary' : undefined}>
          {item.done ? t.undo : medicine ? t.take : t.finish}
        </SubmitButton>
      </form>
    </li>
  );
}
