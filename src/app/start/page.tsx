import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SetupGuide } from '@/components/setup-guide';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { readSetup } from '@/lib/setup/read';

const t = messages.setup;

export default async function StartPage() {
  const { db } = await requireCaregiver();
  const steps = await readSetup(db);
  if (!steps) redirect('/today');
  return (
    <main>
      <h1>{t.heading}</h1>
      <p>{t.intro}</p>
      <SetupGuide steps={steps} open />
      <p><Link href="/today">{t.skip}</Link></p>
    </main>
  );
}
