import { redirect } from 'next/navigation';
import { appUrl } from '@/lib/db/config';
import { userClient } from '@/lib/db/server';

// Sends the browser to Google, which sends it back to /auth/callback.
export async function GET() {
  if (process.env.GOOGLE_LOGIN !== 'on') redirect('/login');
  const db = await userClient();
  const started = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${appUrl()}/auth/callback`, skipBrowserRedirect: true } });
  redirect(started.data.url ?? '/login?problem=google');
}
