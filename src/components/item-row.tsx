import { SubmitButton } from '@/components/submit-button';
import { formatTime } from '@/lib/dates';
import { messages } from '@/lib/messages';
import { setMark } from '@/lib/records/actions';
import type { Item } from '@/lib/records/schedule';

const t = messages.today;

export function ItemRow({ item, today }: { item: Item; today: string }) {
  const medicine = item.kind === 'medicine';
  const mark = setMark.bind(null, { kind: item.kind, id: item.id, profileId: item.profileId, occursAt: item.occursAt, done: !item.done });
  return (
    <li className="card">
      <strong>{item.title}</strong>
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
