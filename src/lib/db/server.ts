import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { anonKey, cookieOptions, supabaseUrl } from './config';

export async function userClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), anonKey(), {
    cookieOptions: cookieOptions(),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Pages cannot set cookies; the proxy refreshes the session for them.
        }
      },
    },
  });
}

// Every signed-in page and action starts here.
export async function requireCaregiver() {
  const db = await userClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/login');
  const account = await db.from('accounts').select('display_name').maybeSingle();
  if (account.error) throw new Error('account_lookup_failed');
  if (!account.data) redirect('/welcome');
  return { db, userId: data.user.id, displayName: account.data.display_name as string };
}
