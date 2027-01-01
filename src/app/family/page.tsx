import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { Nav } from '@/components/nav';
import { SetupGuide } from '@/components/setup-guide';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { readSetup } from '@/lib/setup/read';
import { AddMemberForm } from './add-member-form';

const t = messages.family;

export default async function FamilyPage() {
  const { db } = await requireCaregiver();
  const result = await db.from('profiles').select('id, nickname, relation').order('created_at');
  if (result.error) throw new Error('profiles_lookup_failed');
  const others = result.data.filter((p) => p.relation !== 'self');
  return (
    <main>
      <h1>{t.title}</h1>
      <SetupGuide steps={await readSetup(db)} />
      <ul className="list">
        {result.data.map((p, i) => (
          <li key={p.id} className="card">
            <Link className="member" href={`/family/${p.id}`}>
              <Avatar name={p.nickname} tone={i} />
              <span>
                <strong>{p.nickname}</strong>
                <br />
                <span className="muted">{t.relations[p.relation as keyof typeof t.relations]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {others.length === 0 && <p className="card card-soft">{t.empty}</p>}
      <AddMemberForm />
      <Nav current="family" />
    </main>
  );
}
