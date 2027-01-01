import { redirect } from 'next/navigation';
import { userClient } from '@/lib/db/server';

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code');
  const db = await userClient();
  const done = code ? await db.auth.exchangeCodeForSession(code) : null;
  redirect(done && !done.error ? '/' : '/login?problem=google');
}
