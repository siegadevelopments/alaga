import 'server-only';
import { adminClient } from '@/lib/db/admin';

export async function emailForUsername(name: string): Promise<string | null> {
  const result = await adminClient().rpc('email_for_username', { name });
  if (result.error) throw new Error('username_lookup_failed');
  return (result.data as string | null) ?? null;
}
