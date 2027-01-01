export type ConsentState =
  | { state: 'active' }
  | { state: 'pending'; expiresAt: string }
  | { state: 'none' | 'expired' | 'declined' | 'withdrawn' | 'voided' };

export function consentState(input: {
  active: boolean;
  latestOutcome: string | null;
  link: { expires_at: string; used_at: string | null; cancelled_at: string | null } | null;
  now: Date;
}): ConsentState {
  const { active, latestOutcome, link, now } = input;
  if (active) return { state: 'active' };
  if (link && !link.used_at && !link.cancelled_at) {
    return new Date(link.expires_at) > now ? { state: 'pending', expiresAt: link.expires_at } : { state: 'expired' };
  }
  if (latestOutcome === 'declined' || latestOutcome === 'withdrawn' || latestOutcome === 'voided') {
    return { state: latestOutcome };
  }
  return { state: 'none' };
}

export type ConsentKind = 'self' | 'adult' | 'guardian' | 'adult_guardian';

// Mirrors the database rule, which is the one that is enforced.
export function consentKind(relation: string, birthYear: number, manilaYear: number, needsGuardian = false): ConsentKind {
  if (relation === 'self') return 'self';
  if (manilaYear - birthYear < 18) return 'guardian';
  return relation === 'child' && needsGuardian ? 'adult_guardian' : 'adult';
}
