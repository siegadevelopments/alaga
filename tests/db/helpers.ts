import { execFileSync } from 'node:child_process';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Runs only against the local database, using the keys the Supabase CLI prints for it.
const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
) as { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };

if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(status.API_URL)) {
  throw new Error('Database tests refuse to run against anything but a local database.');
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(status.API_URL, status.SERVICE_ROLE_KEY, options);
export const anonymous = () => createClient(status.API_URL, status.ANON_KEY, options);

export const year = Number(
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric' }).format(new Date()),
);

export async function signedInUser(): Promise<SupabaseClient> {
  const email = `test-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const client = anonymous();
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return client;
}

export async function caregiver(name = 'Test Caregiver') {
  const client = await signedInUser();
  const accepted = await client.rpc('accept_notice', { name, born: year - 35, version: 'test' });
  if (accepted.error) throw accepted.error;
  const self = await client.from('profiles').select('id, owner_id').eq('relation', 'self').single();
  if (self.error) throw self.error;
  return { client, selfId: self.data.id as string, userId: self.data.owner_id as string };
}

export type Caregiver = Awaited<ReturnType<typeof caregiver>>;

export async function member(who: Caregiver, relation: string, age: number, nickname = 'Test Member') {
  const added = await who.client
    .from('profiles')
    .insert({ owner_id: who.userId, relation, nickname, birth_year: year - age })
    .select('id')
    .single();
  if (added.error) throw added.error;
  return added.data.id as string;
}

export const medicine = (profileId: string) => ({
  profile_id: profileId,
  name: 'Sample medicine',
  times: ['08:00'],
  start_date: '2027-01-01',
  // The reminder tests use a fixed clock, so creation must not follow the real one.
  created_at: '2027-01-01T00:00:00Z',
});

export async function grantByLink(who: Caregiver, profileId: string) {
  const hash = crypto.randomUUID();
  const made = await who.client.rpc('create_consent_link', { target: profileId, hash });
  if (made.error) throw made.error;
  const answered = await admin.rpc('answer_consent_link', { hash, agreed: true, version: 'test' });
  if (answered.error) throw answered.error;
}
