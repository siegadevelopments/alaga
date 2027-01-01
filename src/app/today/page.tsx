import Link from 'next/link';
import { ItemRow } from '@/components/item-row';
import { Nav } from '@/components/nav';
import { ReminderSetup } from '@/components/reminder-setup';
import { formatDay, manilaDate } from '@/lib/dates';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { readRecords } from '@/lib/records/read';
import { buildToday, daysLeft, REFILL_DAYS } from '@/lib/records/schedule';

const t = messages.today;

export default async function TodayPage() {
  const { db } = await requireCaregiver();
  const profiles = await db.from('profiles').select('id, nickname, relation, birth_year').order('created_at');
  if (profiles.error) throw new Error('profiles_lookup_failed');
  const consented = await Promise.all(
    profiles.data.map(async (p) => {
      const result = await db.rpc('has_active_consent', { target: p.id });
      if (result.error) throw new Error('consent_lookup_failed');
      return { ...p, active: result.data === true };
    }),
  );

  const now = new Date();
  const today = manilaDate(now);
  const records = await readRecords(db);
  // Health items are shown only while consent is active. Errands are not health records.
  const active = new Set(consented.filter((p) => p.active).map((p) => p.id));
  const visible = {
    ...records,
    medicines: records.medicines.filter((m) => active.has(m.profile_id)),
    checkups: records.checkups.filter((c) => active.has(c.profile_id)),
  };
  const items = buildToday(visible, now);
  const low = visible.medicines
    .filter((m) => !m.end_date || m.end_date >= today)
    .map((m) => ({ medicine: m, days: daysLeft(m, now) }))
    .filter((x): x is { medicine: typeof x.medicine; days: number } => x.days !== null && x.days <= REFILL_DAYS);

  const self = consented.find((p) => p.relation === 'self');
  const needsCheckup = !visible.checkups.some((c) => c.profile_id === self?.id && new Date(c.due_at) > now);

  return (
    <main>
      <h1>{messages.nav.today}</h1>
      <p className="muted">{formatDay(now)}</p>
      {consented.map((p) => {
        const mine = items.filter((i) => i.profileId === p.id);
        const supplies = low.filter((x) => x.medicine.profile_id === p.id);
        const own = p.relation === 'self';
        // Turning 18 ends the earlier consent. Say so, rather than let reminders stop unnoticed.
        const lapsed = p.relation === 'child' && !p.active && Number(today.slice(0, 4)) - p.birth_year >= 18;
        if (!own && !lapsed && mine.length === 0 && supplies.length === 0) return null;
        return (
          <section key={p.id} aria-label={own ? t.forYou : p.nickname}>
            <h2>{own ? t.forYou : p.nickname}</h2>
            {supplies.map((x) => (
              <p key={x.medicine.id} className="notice">
                <Link href={`/family/${p.id}`}>{t.lowSupply(p.nickname, x.medicine.name, x.days)}</Link>
              </p>
            ))}
            {own && needsCheckup && (
              <p className="card card-soft">
                {t.ownCheckup} <Link href={`/family/${p.id}`}>{t.ownCheckupAdd}</Link>
              </p>
            )}
            {lapsed && (
              <p className="notice">
                <Link href={`/family/${p.id}`}>{t.lapsed(p.nickname)}</Link>
              </p>
            )}
            {mine.length === 0 && <p className="muted">{t.nothing}</p>}
            <ul className="list">
              {mine.map((item) => <ItemRow key={`${item.id}-${item.occursAt}`} item={item} today={today} />)}
            </ul>
          </section>
        );
      })}
      {consented.length === 1 && (
        <p className="card">
          {t.emptyFamily} <Link href="/family">{t.addFamily}</Link>
        </p>
      )}
      {process.env.VAPID_PUBLIC_KEY && <ReminderSetup publicKey={process.env.VAPID_PUBLIC_KEY} />}
      <p className="muted">{t.helper}</p>
      <Nav current="today" />
    </main>
  );
}
