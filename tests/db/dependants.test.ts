import { beforeEach, describe, expect, test } from 'vitest';
import { admin, anonymous, caregiver, medicine, member, year, type Caregiver } from './helpers';

let who: Caregiver;
beforeEach(async () => {
  who = await caregiver();
});

const add = (profileId: string) => who.client.from('medicines').insert(medicine(profileId));
const confirmAdult = (profileId: string) => who.client.rpc('confirm_adult_guardian', { target: profileId, version: 'test' });

describe('an adult child who cannot decide for themselves', () => {
  test('records unlock only after the guardian declaration', async () => {
    const child = await member(who, 'child', 24);
    expect((await add(child)).error?.message).toBe('consent_required');
    expect((await confirmAdult(child)).error).toBeNull();
    expect((await add(child)).error).toBeNull();
  });

  test('consent given while a minor does not carry over at 18', async () => {
    const child = await member(who, 'child', 7);
    await who.client.rpc('confirm_guardian', { target: child, version: 'test' });
    await who.client.from('profiles').update({ birth_year: year - 18 }).eq('id', child);
    expect((await add(child)).error?.message).toBe('consent_required');
    expect((await confirmAdult(child)).error).toBeNull();
    expect((await add(child)).error).toBeNull();
  });

  test('only an adult child of this caregiver can be declared', async () => {
    for (const id of [await member(who, 'parent', 60), await member(who, 'sibling', 30), await member(who, 'child', 7), who.selfId]) {
      expect((await confirmAdult(id)).error).not.toBeNull();
    }
    const child = await member(who, 'child', 24);
    const stranger = await caregiver();
    expect((await stranger.client.rpc('confirm_adult_guardian', { target: child, version: 'test' })).error).not.toBeNull();
    expect((await anonymous().rpc('confirm_adult_guardian', { target: child, version: 'test' })).error).not.toBeNull();
  });

  test("it cannot override the child's own refusal", async () => {
    const child = await member(who, 'child', 24);
    const hash = crypto.randomUUID();
    await who.client.rpc('create_consent_link', { target: child, hash });
    await admin.rpc('answer_consent_link', { hash, agreed: false, version: 'test' });
    expect((await confirmAdult(child)).error?.message).toBe('they_decided');
    expect((await add(child)).error?.message).toBe('consent_required');
  });

  test('saying they can decide after all locks records until they answer', async () => {
    const child = await member(who, 'child', 24);
    await confirmAdult(child);
    await who.client.from('profiles').update({ needs_guardian: false }).eq('id', child);
    expect((await add(child)).error?.message).toBe('consent_required');
    expect((await who.client.rpc('create_consent_link', { target: child, hash: crypto.randomUUID() })).error).toBeNull();
  });
});
