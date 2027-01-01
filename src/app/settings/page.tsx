import { showGuide } from '@/lib/setup/actions';
import { SubmitButton } from '@/components/submit-button';
import { Nav } from '@/components/nav';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { DeleteAccount, DeleteProfile, SignOut } from './forms';
import { SignInForm } from './sign-in-form';

const t = messages.settings;

export default async function SettingsPage() {
  const { db, displayName } = await requireCaregiver();
  const profiles = await db.from('profiles').select('id, nickname, relation').order('created_at');
  if (profiles.error) throw new Error('profiles_lookup_failed');
  const named = await db.from('usernames').select('username').maybeSingle();
  if (named.error) throw new Error('username_lookup_failed');
  return (
    <main>
      <h1>{t.title}</h1>
      <h2>{t.yourData}</h2>
      {profiles.data.map((p) => (
        <section key={p.id} className="card" aria-label={p.nickname}>
          <h3>{p.nickname}</h3>
          <a className="button button-secondary" href={`/settings/export?profile=${p.id}`} download>{t.export}</a>
          {p.relation !== 'self' && <DeleteProfile profileId={p.id} name={p.nickname} />}
        </section>
      ))}
      <SignInForm username={named.data?.username ?? ''} />
      <section className="card">
        <h2>{t.account}</h2>
        <SignOut />
        <DeleteAccount name={displayName} />
      </section>
      <p className="muted">{messages.aiNotice}</p>
      <form action={showGuide}>
        <SubmitButton className="button-secondary">{messages.setup.show}</SubmitButton>
      </form>
      <Nav />
    </main>
  );
}
