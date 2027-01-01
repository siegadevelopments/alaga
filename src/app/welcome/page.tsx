import { redirect } from 'next/navigation';
import { userClient } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { homePath } from '@/lib/setup/read';
import { NoticeForm } from './notice-form';

export default async function WelcomePage() {
  const db = await userClient();
  if (!(await db.auth.getUser()).data.user) redirect('/login');
  if ((await db.from('accounts').select('user_id').maybeSingle()).data) redirect(await homePath(db));
  return (
    <main>
      <h1>{messages.welcome.title}</h1>
      <ul>{messages.welcome.points.map((point) => <li key={point}>{point}</li>)}</ul>
      <p className="muted">{messages.aiNotice}</p>
      <NoticeForm />
    </main>
  );
}
