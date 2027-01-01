'use server';

import { requireCaregiver } from '@/lib/db/server';
import { subscriptionSchema } from './subscription';

export async function saveSubscription(value: unknown): Promise<boolean> {
  const { db } = await requireCaregiver();
  const input = subscriptionSchema.safeParse(value);
  if (!input.success) return false;
  const saved = await db.rpc('save_push_subscription', {
    new_endpoint: input.data.endpoint, new_p256dh: input.data.keys.p256dh, new_auth: input.data.keys.auth,
  });
  return !saved.error;
}

export async function removeSubscription(endpoint: string): Promise<boolean> {
  const { db } = await requireCaregiver();
  const removed = await db.from('push_subscriptions').delete().eq('endpoint', String(endpoint));
  return !removed.error;
}
