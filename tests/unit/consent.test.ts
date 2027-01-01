import { describe, expect, test } from 'vitest';
import { consentKind, consentState } from '@/lib/consent/status';

const now = new Date('2027-01-08T00:00:00Z');
const link = { expires_at: '2027-01-09T00:00:00Z', used_at: null, cancelled_at: null };

describe('consentState', () => {
  test('a live link is pending until it expires', () => {
    expect(consentState({ active: false, latestOutcome: null, link, now }).state).toBe('pending');
    expect(consentState({ active: false, latestOutcome: null, link: { ...link, expires_at: '2027-01-07T00:00:00Z' }, now }).state).toBe('expired');
  });
  test('a used link shows the answer that was given', () => {
    expect(consentState({ active: false, latestOutcome: 'declined', link: { ...link, used_at: '2027-01-02T00:00:00Z' }, now }).state).toBe('declined');
  });
  test('a grant that no longer counts is not shown as active', () => {
    expect(consentState({ active: false, latestOutcome: 'granted', link: null, now }).state).toBe('none');
  });
});

test('the year someone turns 18 counts as adult', () => {
  expect(consentKind('child', 2009, 2027)).toBe('adult');
  expect(consentKind('child', 2010, 2027)).toBe('guardian');
  expect(consentKind('self', 1990, 2027)).toBe('self');
});
