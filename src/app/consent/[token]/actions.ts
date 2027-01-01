'use server';

import { hashToken, NOTICE_VERSION } from '@/lib/consent/token';
import { adminClient } from '@/lib/db/admin';

export type Answer = 'agreed' | 'declined' | 'dead' | null;

export async function answerConsent(token: string, _: Answer, form: FormData): Promise<Answer> {
  const agreed = form.get('answer') === 'agree';
  if (!agreed && form.get('answer') !== 'decline') return null;
  const result = await adminClient().rpc('answer_consent_link', { hash: hashToken(token), agreed, version: NOTICE_VERSION });
  if (result.error) throw new Error('consent_answer_failed');
  if (result.data !== true) return 'dead';
  return agreed ? 'agreed' : 'declined';
}
