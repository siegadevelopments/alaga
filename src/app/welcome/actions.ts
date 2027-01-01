'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NOTICE_VERSION } from '@/lib/consent/token';
import { userClient } from '@/lib/db/server';
import { noticeSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';
import { GUIDE_COOKIE } from '@/lib/setup/read';

export async function acceptNotice(_: string | null, form: FormData): Promise<string | null> {
  const input = noticeSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return messages.states.formProblem;
  const db = await userClient();
  const result = await db.rpc('accept_notice', { name: input.data.name, born: input.data.birthYear, version: NOTICE_VERSION });
  if (result.error) {
    return result.error.message === 'caregiver_must_be_adult' ? messages.welcome.adultsOnly : messages.states.error;
  }
  // A new account sees the setup steps, even if someone else hid them on this phone.
  (await cookies()).delete(GUIDE_COOKIE);
  redirect('/start');
}
