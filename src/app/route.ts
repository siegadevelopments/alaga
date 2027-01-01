import { redirect } from 'next/navigation';
import { userClient } from '@/lib/db/server';
import { homePath } from '@/lib/setup/read';

// The front door: sign in, then setup for someone new, or Today for someone with records.
export async function GET() {
  const db = await userClient();
  redirect((await db.auth.getUser()).data.user ? await homePath(db) : '/login');
}
