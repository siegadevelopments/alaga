import { notFound } from 'next/navigation';
import { Nav } from '@/components/nav';
import { readConsent } from '@/lib/consent/read';
import { consentKind } from '@/lib/consent/status';
import { manilaDate } from '@/lib/dates';
import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { ConsentCard } from './consent-card';

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireCaregiver();
  if (!idSchema.safeParse(id).success) notFound();
  const profile = await db.from('profiles').select('id, nickname, relation, birth_year').eq('id', id).maybeSingle();
  if (profile.error) throw new Error('profile_lookup_failed');
  if (!profile.data) notFound();

  const consent = await readConsent(db, id);
  const kind = consentKind(profile.data.relation, profile.data.birth_year, Number(manilaDate(new Date()).slice(0, 4)));

  return (
    <main>
      <h1>{profile.data.nickname}</h1>
      <ConsentCard profileId={id} nickname={profile.data.nickname} kind={kind} consent={consent} />
      <Nav current="family" />
    </main>
  );
}
