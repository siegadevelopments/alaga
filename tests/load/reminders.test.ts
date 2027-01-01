import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { runReminders, type Subscription } from '@/lib/reminders/run';
import { admin } from '../db/helpers';

const COUNT = 5000;
const psql = (sql: string) =>
  execFileSync('docker', ['exec', '-i', 'supabase_db_wellness-app', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'], { input: sql });

const clean = `delete from auth.users where email like 'load-%@example.test';
delete from public.consent_records where notice_version = 'load';`;

beforeAll(() => {
  // One caregiver per reminder, so every reminder is its own notification.
  psql(`${clean}
create temporary table load_ids as select gen_random_uuid() as user_id, gen_random_uuid() as profile_id, n from generate_series(1, ${COUNT}) n;
insert into auth.users (id, instance_id, aud, role, email)
  select user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'load-' || n || '@example.test' from load_ids;
insert into public.accounts (user_id, display_name, notice_version) select user_id, 'Load', 'load' from load_ids;
insert into public.profiles (id, owner_id, nickname, relation, birth_year) select profile_id, user_id, 'Load', 'self', 1990 from load_ids;
insert into public.consent_records (profile_id, kind, outcome, notice_version) select profile_id, 'self', 'granted', 'load' from load_ids;
insert into public.medicines (profile_id, name, times, start_date, created_at, supply_count, supply_counted_at) select profile_id, 'Sample', '{08:00}', '2027-01-01', '2027-01-01T00:00:00Z', 1000, '2027-01-01T00:00:00Z' from load_ids;
insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth) select user_id, 'https://fcm.googleapis.com/load-' || n, 'k', 'a' from load_ids;
`);
}, 60_000);

afterAll(() => { psql(clean); }, 60_000);

test(`${COUNT} reminders due in the same minute are each sent exactly once within 2 minutes`, async () => {
  const sent = new Map<string, number>();
  const send = async (s: Subscription) => {
    if (s.endpoint.includes('/load-')) sent.set(s.endpoint, (sent.get(s.endpoint) ?? 0) + 1);
    // Stands in for the time a real push service takes.
    await new Promise((done) => setTimeout(done, 100));
    return 'sent' as const;
  };
  const due = new Date('2027-03-02T00:00:00Z');
  const started = Date.now();
  // The scheduler may start the next run while this one is still going.
  await Promise.all([runReminders(admin, due, send), runReminders(admin, due, send)]);
  const seconds = (Date.now() - started) / 1000;
  console.log(`load: ${sent.size} sent in ${seconds.toFixed(1)}s`);
  expect(sent.size).toBe(COUNT);
  expect([...sent.values()].every((n) => n === 1)).toBe(true);
  expect(seconds).toBeLessThan(120);
}, 180_000);
