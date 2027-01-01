import { redirect } from 'next/navigation';
import { Buddies } from '@/components/buddies';
import { userClient } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { homePath } from '@/lib/setup/read';
import { LoginForm } from './login-form';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const db = await userClient();
  if ((await db.auth.getUser()).data.user) redirect(await homePath(db));
  const { problem } = await searchParams;
  return (
    <main className="welcome">
      <Buddies />
      <section className="card welcome-card">
        <h1>{messages.appName}</h1>
        <p>{messages.tagline}</p>
        {problem === 'google' && <p role="alert" className="notice">{messages.login.googleFailed}</p>}
        <LoginForm google={process.env.GOOGLE_LOGIN === 'on'} />
        <p className="muted">{messages.aiNotice}</p>
      </section>
    </main>
  );
}
