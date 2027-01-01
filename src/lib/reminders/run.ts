import type { SupabaseClient } from '@supabase/supabase-js';
import { dueReminders, type DueInput } from './due';

export type Subscription = { id: string; owner_id: string; endpoint: string; p256dh: string; auth: string };
export type SendResult = 'sent' | 'gone' | 'failed';
export type Send = (subscription: Subscription) => Promise<SendResult>;

const PAGE = 1000;
const PARALLEL = 50;

type Query<T> = { range: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }> } & { readonly __row?: T };

async function all<T>(build: () => Query<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) throw new Error('reminder_read_failed');
    const page = data as T[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

const chunks = <T>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

// Takes a service-role client, so every row is tied back to its owner through the profile.
export async function runReminders(db: SupabaseClient, now: Date, send: Send, { parallel = PARALLEL } = {}) {
  const yesterday = new Date(now.getTime() - 86_400_000).toISOString();
  const [subscriptions, profiles, medicines, checkups, errands, healthMarks, errandMarks] = await Promise.all([
    all<Subscription>(() => db.from('push_subscriptions').select('id, owner_id, endpoint, p256dh, auth').order('id')),
    all<{ profile_id: string; owner_id: string; consented: boolean }>(() => db.rpc('reminder_profiles')),
    all<DueInput['medicines'][number]>(() =>
      db.from('medicines').select('*').or(`end_date.is.null,end_date.gte.${yesterday.slice(0, 10)}`).order('id')),
    all<DueInput['checkups'][number]>(() =>
      db.from('checkups').select('*').gte('due_at', yesterday).lte('due_at', new Date(now.getTime() + 90_000_000).toISOString()).order('id')),
    all<DueInput['errands'][number]>(() =>
      db.from('errands').select('*').or(`weekly.is.true,starts_at.gte.${yesterday}`).order('id')),
    all<{ medicine_id: string | null; checkup_id: string | null; occurs_at: string }>(() =>
      db.from('health_marks').select('medicine_id, checkup_id, occurs_at').gte('occurs_at', yesterday).order('id')),
    all<{ errand_id: string; occurs_at: string }>(() =>
      db.from('errand_marks').select('errand_id, occurs_at').gte('occurs_at', yesterday).order('id')),
  ]);

  const subscriptionsByOwner = Map.groupBy(subscriptions, (s) => s.owner_id);
  const profile = new Map(profiles.map((p) => [p.profile_id, p]));
  const consented = (row: { profile_id: string }) => profile.get(row.profile_id)?.consented === true;
  const marked = new Set([
    ...healthMarks.map((m) => `${m.medicine_id ?? m.checkup_id}@${Date.parse(m.occurs_at)}`),
    ...errandMarks.map((m) => `${m.errand_id}@${Date.parse(m.occurs_at)}`),
  ]);

  const due = dueReminders(
    { medicines: medicines.filter(consented), checkups: checkups.filter(consented), errands, marked },
    now,
  );
  const claims = due
    .map((d) => ({ owner_id: profile.get(d.profileId)!.owner_id, key: d.key }))
    // Without a subscription nothing is claimed; the item still shows in Today.
    .filter((c) => subscriptionsByOwner.has(c.owner_id));

  // Notifications carry no details, so one per caregiver covers everything due now.
  const queue = [...Map.groupBy(claims, (c) => c.owner_id)];
  const results = { sent: 0, failed: 0, removed: 0 };
  const dead: string[] = [];
  let errors = 0;

  // Claim, send and record one caregiver at a time: a run that is cut off loses only what is in flight.
  async function deliver(owner: string, items: typeof claims) {
    // Inserting claims the reminder. A row that already exists is not returned, so it is not sent again.
    const claim = await db.from('reminder_log')
      .upsert(items, { onConflict: 'owner_id,key', ignoreDuplicates: true })
      .select('owner_id, key');
    if (claim.error) return void errors++;
    if (claim.data.length === 0) return;
    const sends = await Promise.all((subscriptionsByOwner.get(owner) ?? []).map(async (s) => {
      const result = await send(s).catch((): SendResult => 'failed');
      if (result === 'gone') dead.push(s.id);
      return result;
    }));
    const status = sends.includes('sent') ? 'sent' : 'failed';
    results[status] += claim.data.length;
    const saved = await db.from('reminder_log')
      .upsert(claim.data.map((item) => ({ ...item, status })), { onConflict: 'owner_id,key' });
    if (saved.error) errors++;
  }

  // Each worker takes the next caregiver as soon as it is free, so one slow phone holds up only itself.
  let next = 0;
  await Promise.all(Array.from({ length: parallel }, async () => {
    while (next < queue.length) {
      const [owner, items] = queue[next++]!;
      await deliver(owner, items).catch(() => { errors++; });
    }
  }));

  for (const chunk of chunks(dead, 100)) {
    const removed = await db.from('push_subscriptions').delete().in('id', chunk);
    if (removed.error) throw new Error('subscription_cleanup_failed');
    results.removed += chunk.length;
  }
  // One caregiver's failure does not stop the others, but the run still reports it.
  if (errors) throw new Error('reminder_delivery_failed');
  return results;
}
