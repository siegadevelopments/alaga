import { createHash, timingSafeEqual } from 'node:crypto';
import { adminClient } from '@/lib/db/admin';
import { webPushSend } from '@/lib/reminders/push';
import { runReminders } from '@/lib/reminders/run';

const digest = (value: string) => createHash('sha256').update(value).digest();

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get('authorization') ?? '';
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 401 });
  }
  const results = await runReminders(adminClient(), new Date(), webPushSend());
  // Counts only: no names or record details in logs.
  console.log('reminders', JSON.stringify(results));
  return Response.json(results);
}
