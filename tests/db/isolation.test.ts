import { execFileSync } from 'node:child_process';
import { beforeAll, describe, expect, test } from 'vitest';
import { admin, anonymous, caregiver, medicine, signedInUser, year, type Caregiver } from './helpers';

// Every table that holds caregiver data. A new table must be added here, or to the lists below.
const tables = [
  'accounts', 'profiles', 'consent_records', 'consent_links',
  'medicines', 'checkups', 'health_marks', 'errands', 'errand_marks', 'push_subscriptions', 'spending', 'food_restrictions',
] as const;

// Closed to caregivers altogether, and tested on their own below.
const serverOnly = ['reminder_log', 'ai_usage'];
// Has its own isolation test in signin.test.ts.
const testedElsewhere = ['usernames'];

const sql = (query: string) =>
  execFileSync('docker', ['exec', 'supabase_db_wellness-app', 'psql', '-U', 'postgres', '-d', 'postgres', '-tAc', query], { encoding: 'utf8' }).trim();

let a: Caregiver;
let b: Caregiver;

const must = async (query: PromiseLike<{ error: unknown; data: unknown }>) => {
  const result = await query;
  if (result.error) throw result.error;
  return result.data as { id: string };
};

beforeAll(async () => {
  a = await caregiver();
  b = await caregiver();
  const med = await must(a.client.from('medicines').insert(medicine(a.selfId)).select('id').single());
  await must(a.client.from('checkups').insert({ profile_id: a.selfId, title: 'Sample', due_at: '2027-02-01T01:00:00Z' }));
  await must(a.client.from('health_marks').insert({ profile_id: a.selfId, medicine_id: med.id, occurs_at: '2027-01-01T00:00:00Z' }));
  const errand = await must(a.client.from('errands').insert({ profile_id: a.selfId, title: 'Sample', starts_at: '2027-01-02T07:00:00Z' }).select('id').single());
  await must(a.client.from('errand_marks').insert({ profile_id: a.selfId, errand_id: errand.id, occurs_at: '2027-01-02T07:00:00Z' }));
  const parent = await must(a.client.from('profiles').insert({ owner_id: a.userId, relation: 'parent', nickname: 'Nanay', birth_year: year - 60 }).select('id').single());
  await must(a.client.from('spending').insert({ profile_id: a.selfId, amount_centavos: 100, spent_on: '2027-01-01' }));
  await must(a.client.from('food_restrictions').insert({ profile_id: a.selfId, allergies: 'sample' }));
  await must(a.client.rpc('save_push_subscription', { new_endpoint: `https://fcm.googleapis.com/${crypto.randomUUID()}`, new_p256dh: 'k', new_auth: 'a' }));
  await must(a.client.rpc('create_consent_link', { target: parent.id, hash: crypto.randomUUID() }));
});

describe.each(tables)('%s', (table) => {
  const key = table === 'accounts' ? 'user_id' : table === 'food_restrictions' ? 'profile_id' : 'id';

  test('the owner sees rows and another caregiver sees none of them', async () => {
    const own = await a.client.from(table).select(key);
    expect(own.error).toBeNull();
    expect(own.data!.length).toBeGreaterThan(0);
    const ids = own.data!.map((row) => (row as unknown as Record<string, string>)[key]);
    const other = await b.client.from(table).select(key).in(key, ids);
    expect(other.data).toEqual([]);
  });

  test('another caregiver cannot delete them', async () => {
    const before = await admin.from(table).select(key, { count: 'exact', head: true });
    const ids = (await a.client.from(table).select(key)).data!.map((row) => (row as unknown as Record<string, string>)[key]);
    await b.client.from(table).delete().in(key, ids);
    const after = await admin.from(table).select(key, { count: 'exact', head: true });
    expect(after.count).toBe(before.count);
  });

  test('a signed-out request is refused', async () => {
    const result = await anonymous().from(table).select(key);
    expect(result.error?.code).toBe('42501');
  });
});

test('another caregiver cannot change a profile by its ID', async () => {
  await b.client.from('profiles').update({ nickname: 'Changed' }).eq('id', a.selfId);
  const row = await admin.from('profiles').select('nickname').eq('id', a.selfId).single();
  expect(row.data!.nickname).not.toBe('Changed');
});

test("another caregiver cannot add records to someone else's profile", async () => {
  const result = await b.client.from('medicines').insert(medicine(a.selfId));
  expect(result.error?.code).toBe('42501');
});

test('a signed-in user without an accepted notice cannot add a profile', async () => {
  const client = await signedInUser();
  const { data } = await client.auth.getUser();
  const result = await client.from('profiles').insert({ owner_id: data.user!.id, relation: 'child', nickname: 'Kid', birth_year: year - 5 });
  expect(result.error).not.toBeNull();
});

test('no caregiver can read or write the reminder log', async () => {
  expect((await a.client.from('reminder_log').select('key')).error?.code).toBe('42501');
  expect((await a.client.from('reminder_log').insert({ owner_id: a.userId, key: 'x' })).error?.code).toBe('42501');
});

test('no caregiver can read, reset or add to the AI usage count', async () => {
  expect((await a.client.from('ai_usage').select('requests')).error?.code).toBe('42501');
  expect((await a.client.from('ai_usage').update({ requests: 0 }).eq('owner_id', a.userId)).error?.code).toBe('42501');
  expect((await a.client.from('ai_usage').delete().eq('owner_id', a.userId)).error?.code).toBe('42501');
  expect((await a.client.from('ai_usage').insert({ owner_id: a.userId, day: '2027-01-01' })).error?.code).toBe('42501');
});

test('every table in the public schema has an isolation test', () => {
  const found = sql("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'").split('\n');
  expect(found.sort()).toEqual([...tables, ...serverOnly, ...testedElsewhere].sort());
});

test('a phone moves to whoever turned reminders on last', async () => {
  const endpoint = `https://fcm.googleapis.com/${crypto.randomUUID()}`;
  await a.client.rpc('save_push_subscription', { new_endpoint: endpoint, new_p256dh: 'k', new_auth: 'a' });
  await b.client.rpc('save_push_subscription', { new_endpoint: endpoint, new_p256dh: 'k', new_auth: 'a' });
  const rows = await admin.from('push_subscriptions').select('owner_id').eq('endpoint', endpoint);
  expect(rows.data).toEqual([{ owner_id: b.userId }]);
});

test('every table in the public schema has row-level security', () => {
  expect(sql("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).toBe('');
});
