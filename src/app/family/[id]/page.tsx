import { notFound } from 'next/navigation';
import { Nav } from '@/components/nav';
import { SetupGuide } from '@/components/setup-guide';
import { readConsent } from '@/lib/consent/read';
import { consentKind } from '@/lib/consent/status';
import { manilaDate } from '@/lib/dates';
import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';
import { readRecords } from '@/lib/records/read';
import { readSetup } from '@/lib/setup/read';
import { ConsentCard } from './consent-card';
import { MessageBox } from './message-box';
import { CheckupForm, ErrandForm, MedicineForm } from './record-forms';
import { CheckupList, ErrandList, MedicineList } from './record-lists';

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireCaregiver();
  if (!idSchema.safeParse(id).success) notFound();
  const profile = await db.from('profiles').select('id, nickname, relation, birth_year, needs_guardian').eq('id', id).maybeSingle();
  if (profile.error) throw new Error('profile_lookup_failed');
  if (!profile.data) notFound();

  const consent = await readConsent(db, id);
  const now = new Date();
  const today = manilaDate(now);
  const kind = consentKind(profile.data.relation, profile.data.birth_year, Number(today.slice(0, 4)), profile.data.needs_guardian);
  const records = await readRecords(db, id);
  const t = messages.records;
  const locked = consent.state !== 'active';
  const steps = await readSetup(db);
  // While the next step is consent, the card below already asks for it. Asking twice confuses.
  const asking = locked && steps?.find((s) => !s.done)?.key === 'consent';
  const messageBox = (
    <MessageBox
      profileId={id}
      nickname={profile.data.nickname}
      locked={locked}
      today={today}
      medicines={records.medicines.filter((m) => !m.end_date || m.end_date >= today).map((m) => ({ id: m.id, name: m.name }))}
    />
  );

  return (
    <main>
      <h1>{profile.data.nickname}</h1>
      {!asking && <SetupGuide steps={steps} />}
      <div id="consent">
      <ConsentCard
        profileId={id}
        nickname={profile.data.nickname}
        adultChild={profile.data.relation === 'child' && kind !== 'guardian'}
        kind={kind}
        consent={consent}
      />
      </div>
      {!locked && messageBox}
      <div id="add-records" />
      {consent.state === 'active' && (
        <>
          <section className="box">
            <h2>{t.medicines}</h2>
            <MedicineList medicines={records.medicines} now={now} />
            <MedicineForm profileId={id} today={today} />
          </section>
          <section className="box">
            <h2>{t.checkups}</h2>
            <CheckupList checkups={records.checkups} now={now} />
            <CheckupForm profileId={id} />
          </section>
        </>
      )}
      <section className="box">
        <h2>{t.errands}</h2>
        <ErrandList errands={records.errands} />
        <ErrandForm profileId={id} />
      </section>
      {/* Of no use until there is consent, but it still warns about emergencies. */}
      {locked && messageBox}
      <Nav current="family" />
    </main>
  );
}
