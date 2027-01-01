'use server';

import { requireCaregiver } from '@/lib/db/server';
import { endpointSchema, subscriptionSchema } from './subscription';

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
  const input = endpointSchema.safeParse(endpoint);
  if (!input.success) return false;
  const removed = await db.from('push_subscriptions').delete().eq('endpoint', input.data);
  return !removed.error;
}

// A phone's own subscription is not enough: reminders are sent only if the server holds it for this caregiver.
export async function hasSubscription(endpoint: string): Promise<boolean> {
  const { db } = await requireCaregiver();
  const input = endpointSchema.safeParse(endpoint);
  if (!input.success) return false;
  const found = await db.from('push_subscriptions').select('id').eq('endpoint', input.data);
  if (found.error) throw new Error('subscription_lookup_failed');
  return found.data.length > 0;
}
