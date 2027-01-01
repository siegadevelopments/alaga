import { Nav } from '@/components/nav';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';

export default async function TodayPage() {
  await requireCaregiver();
  return (
    <main>
      <h1>{messages.nav.today}</h1>
      <Nav current="today" />
    </main>
  );
}
