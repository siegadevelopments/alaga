import Link from 'next/link';
import { Nav } from '@/components/nav';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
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
      <ul className="list">
        {result.data.map((p) => (
          <li key={p.id} className="card">
            <Link href={`/family/${p.id}`}>
              <strong>{p.nickname}</strong>
              <br />
              <span className="muted">{t.relations[p.relation as keyof typeof t.relations]}</span>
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
