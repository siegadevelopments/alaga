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

  return (
    <main>
      <h1>{profile.data.nickname}</h1>
      <SetupGuide steps={await readSetup(db)} />
      <div id="consent">
      <ConsentCard
        profileId={id}
        nickname={profile.data.nickname}
        adultChild={profile.data.relation === 'child' && kind !== 'guardian'}
        kind={kind}
        consent={consent}
      />
      </div>
      <MessageBox
        profileId={id}
        nickname={profile.data.nickname}
        locked={consent.state !== 'active'}
        today={today}
        medicines={records.medicines.filter((m) => !m.end_date || m.end_date >= today).map((m) => ({ id: m.id, name: m.name }))}
      />
      <div id="add-records" />
      {consent.state === 'active' && (
        <>
          <h2>{t.medicines}</h2>
          <MedicineList medicines={records.medicines} now={now} />
          <MedicineForm profileId={id} today={today} />
          <h2>{t.checkups}</h2>
          <CheckupList checkups={records.checkups} now={now} />
          <CheckupForm profileId={id} />
        </>
      )}
      <h2>{t.errands}</h2>
      <ErrandList errands={records.errands} />
      <ErrandForm profileId={id} />
      <Nav current="family" />
    </main>
  );
}
