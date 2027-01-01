import type { Metadata } from 'next';
import { hashToken } from '@/lib/consent/token';
import { adminClient } from '@/lib/db/admin';
import { messages } from '@/lib/messages';
import { AnswerForm } from './answer-form';

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function ConsentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // No account is needed. Only the caregiver's display name is shown.
  const result = await adminClient().rpc('consent_link_caregiver', { hash: hashToken(token) });
  if (result.error) throw new Error('consent_lookup_failed');
  return (
    <main>
      <h1>{messages.consent.pageTitle}</h1>
      <AnswerForm token={token} who={result.data as string | null} contact={process.env.PRIVACY_CONTACT ?? messages.consent.contactFallback} />
      <p className="muted">{messages.aiNotice}</p>
    </main>
  );
}
