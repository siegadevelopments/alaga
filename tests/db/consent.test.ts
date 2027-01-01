import { beforeEach, describe, expect, test } from 'vitest';
import { admin, anonymous, caregiver, grantByLink, medicine, member, year, type Caregiver } from './helpers';

let who: Caregiver;
beforeEach(async () => {
  who = await caregiver();
});

const add = (profileId: string) => who.client.from('medicines').insert(medicine(profileId));
const active = async (profileId: string) =>
  (await admin.rpc('has_active_consent', { target: profileId })).data as boolean;
const link = async (profileId: string) => {
  const hash = crypto.randomUUID();
  const made = await who.client.rpc('create_consent_link', { target: profileId, hash });
  expect(made.error).toBeNull();
  return hash;
};
const answer = async (hash: string, agreed: boolean) =>
  (await admin.rpc('answer_consent_link', { hash, agreed, version: 'test' })).data as boolean;

describe('adults', () => {
  test('a record for a pending adult is rejected by the database', async () => {
    const parent = await member(who, 'parent', 60);
    expect((await add(parent)).error?.message).toBe('consent_required');
  });

  test('agreeing unlocks entry and declining keeps it locked', async () => {
    const yes = await member(who, 'parent', 60);
    const no = await member(who, 'parent', 62);
    expect(await answer(await link(yes), true)).toBe(true);
    expect(await answer(await link(no), false)).toBe(true);
    expect((await add(yes)).error).toBeNull();
    expect((await add(no)).error?.message).toBe('consent_required');
  });

  test('a used link changes nothing', async () => {
    const parent = await member(who, 'parent', 60);
    const hash = await link(parent);
    expect(await answer(hash, false)).toBe(true);
    expect(await answer(hash, true)).toBe(false);
    expect(await active(parent)).toBe(false);
  });

  test('an expired link changes nothing', async () => {
    const parent = await member(who, 'parent', 60);
    const hash = await link(parent);
    await admin.from('consent_links').update({ expires_at: '2020-01-01T00:00:00Z' }).eq('token_hash', hash);
    expect(await answer(hash, true)).toBe(false);
    expect(await active(parent)).toBe(false);
  });

  test('a new link cancels the previous one', async () => {
    const parent = await member(who, 'parent', 60);
    const first = await link(parent);
    const second = await link(parent);
    expect(await answer(first, true)).toBe(false);
    expect(await answer(second, true)).toBe(true);
  });

  test("the caregiver's own client cannot create or change adult consent", async () => {
    const parent = await member(who, 'parent', 60);
    const forged = { profile_id: parent, kind: 'adult', outcome: 'granted', notice_version: 'test' };
    expect((await who.client.from('consent_records').insert(forged)).error?.code).toBe('42501');
    const hash = await link(parent);
    expect((await who.client.rpc('answer_consent_link', { hash, agreed: true, version: 'test' })).error).not.toBeNull();
    expect((await anonymous().rpc('answer_consent_link', { hash, agreed: true, version: 'test' })).error).not.toBeNull();
    expect((await who.client.rpc('confirm_guardian', { target: parent, version: 'test' })).error).not.toBeNull();
    expect((await who.client.rpc('withdraw_consent', { target: parent })).error).not.toBeNull();
    expect(await active(parent)).toBe(false);
  });

  test('someone turning 18 this year counts as an adult', async () => {
    const teen = await member(who, 'child', 18);
    expect((await who.client.rpc('confirm_guardian', { target: teen, version: 'test' })).error).not.toBeNull();
    expect(await active(teen)).toBe(false);
  });
});

describe('children and the caregiver', () => {
  test('a child unlocks only after the caregiver confirms guardianship', async () => {
    const child = await member(who, 'child', 7);
    expect((await add(child)).error?.message).toBe('consent_required');
    expect((await who.client.rpc('confirm_guardian', { target: child, version: 'test' })).error).toBeNull();
    expect((await add(child)).error).toBeNull();
  });

  test('the caregiver can record their own items after accepting the notice', async () => {
    expect((await add(who.selfId)).error).toBeNull();
  });

  test('a second self profile is rejected', async () => {
    const second = await who.client.from('profiles').insert({ owner_id: who.userId, relation: 'self', nickname: 'Me again', birth_year: year - 30 });
    expect(second.error).not.toBeNull();
  });

  test('the self profile cannot be reassigned', async () => {
    const changed = await who.client.from('profiles').update({ relation: 'other' }).eq('id', who.selfId);
    expect(changed.error?.message).toBe('self_profile_cannot_be_reassigned');
  });
});

describe('changes that void consent', () => {
  test('changing a birth year from child to adult voids it, and changing back does not revive it', async () => {
    const child = await member(who, 'child', 7);
    await who.client.rpc('confirm_guardian', { target: child, version: 'test' });
    await who.client.from('profiles').update({ birth_year: year - 40 }).eq('id', child);
    expect(await active(child)).toBe(false);
    await who.client.from('profiles').update({ birth_year: year - 7 }).eq('id', child);
    expect(await active(child)).toBe(false);
  });

  test('turning a granted parent into a child does not keep records unlocked', async () => {
    const parent = await member(who, 'parent', 60);
    await grantByLink(who, parent);
    await who.client.from('profiles').update({ relation: 'child', birth_year: year - 5 }).eq('id', parent);
    expect((await add(parent)).error?.message).toBe('consent_required');
  });
});

test('withdrawal removes health records and blocks new ones', async () => {
  const parent = await member(who, 'parent', 60);
  await grantByLink(who, parent);
  expect((await add(parent)).error).toBeNull();
  expect((await admin.rpc('withdraw_consent', { target: parent })).error).toBeNull();
  const left = await admin.from('medicines').select('id').eq('profile_id', parent);
  expect(left.data).toEqual([]);
  expect((await add(parent)).error?.message).toBe('consent_required');
});
