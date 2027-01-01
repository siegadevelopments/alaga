import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import { exportProfile, profileTables } from '@/lib/privacy/export';
import { admin, caregiver, grantByLink, medicine, member } from './helpers';

const psql = (sql: string) =>
  execFileSync('docker', ['exec', 'supabase_db_wellness-app', 'psql', '-U', 'postgres', '-d', 'postgres', '-tAc', sql], { encoding: 'utf8' })
    .trim().split('\n').filter(Boolean);

async function familyWithRecords() {
  const who = await caregiver();
  const parent = await member(who, 'parent', 60, 'Nanay');
  await grantByLink(who, parent);
  await who.client.from('medicines').insert({ ...medicine(parent), name: 'Nanay medicine' });
  await who.client.from('medicines').insert({ ...medicine(who.selfId), name: 'My medicine' });
  await who.client.from('spending').insert({ profile_id: parent, amount_centavos: 100, spent_on: '2027-01-01' });
  return { who, parent };
}

test('every table with member data is exported and deleted with the member', () => {
  const tables = psql("select table_name from information_schema.columns where table_schema = 'public' and column_name = 'profile_id' order by 1");
  expect(Object.keys(profileTables).sort()).toEqual(tables);
  // Proof of consent is the one table that stays.
  const cascading = psql("select conrelid::regclass::text from pg_constraint where contype = 'f' and confrelid = 'public.profiles'::regclass and confdeltype = 'c' order by 1");
  expect([...new Set(cascading)]).toEqual(tables.filter((t) => t !== 'consent_records'));
});

describe('export', () => {
  test("holds the member's records and nobody else's", async () => {
    const { who, parent } = await familyWithRecords();
    const data = JSON.stringify(await exportProfile(who.client, parent));
    expect(data).toContain('Nanay medicine');
    expect(data).toContain('"amount_centavos":100');
    expect(data).not.toContain('My medicine');
    expect(data).not.toContain('token_hash');
  });

  test("another caregiver gets nothing for someone else's member", async () => {
    const { parent } = await familyWithRecords();
    const other = await caregiver();
    expect(await exportProfile(other.client, parent)).toBeNull();
  });
});

test('after deletion only proof of consent refers to the profile, with no name or health detail', async () => {
  const { who, parent } = await familyWithRecords();
  await who.client.from('profiles').delete().eq('id', parent);
  for (const table of Object.keys(profileTables).filter((t) => t !== 'consent_records')) {
    expect((await admin.from(table).select('profile_id').eq('profile_id', parent)).data, table).toEqual([]);
  }
  const proof = await admin.from('consent_records').select('*').eq('profile_id', parent);
  expect(Object.keys(proof.data![0]).sort()).toEqual(['created_at', 'id', 'kind', 'notice_version', 'outcome', 'profile_id']);
});

test('old proof of consent is purged only for deleted profiles', async () => {
  const { who, parent } = await familyWithRecords();
  const count = async (id: string) => (await admin.from('consent_records').select('id').eq('profile_id', id)).data!.length;
  await who.client.from('profiles').delete().eq('id', parent);
  await admin.from('consent_records').update({ created_at: '2020-01-01T00:00:00Z' }).in('profile_id', [parent, who.selfId]);
  expect((await admin.rpc('purge_consent_records', { keep_days: 365 })).error).toBeNull();
  expect(await count(parent)).toBe(0);
  expect(await count(who.selfId)).toBe(1);
});

test('deleting the login removes the account and every record', async () => {
  const { who, parent } = await familyWithRecords();
  await admin.auth.admin.deleteUser(who.userId);
  expect((await admin.from('profiles').select('id').in('id', [parent, who.selfId])).data).toEqual([]);
  expect((await admin.from('medicines').select('id').in('profile_id', [parent, who.selfId])).data).toEqual([]);
});
