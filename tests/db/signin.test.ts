import { describe, expect, it } from 'vitest';
import { admin, anonymous, signedInUser } from './helpers';

const mail = 'http://127.0.0.1:54324/api/v1';
const pause = () => new Promise((done) => setTimeout(done, 1500));

async function codes(email: string): Promise<string[]> {
  const list = (await (await fetch(`${mail}/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as { messages: { ID: string }[] };
  return Promise.all(
    list.messages.map(async (m) => /\b(\d{6})\b/.exec(((await (await fetch(`${mail}/message/${m.ID}`)).json()) as { Text: string }).Text)![1]!),
  );
}

// The attacker knows an email address but cannot read its inbox.
async function squat() {
  const email = `squat-${crypto.randomUUID()}@example.test`;
  const first = await anonymous().auth.signUp({ email, password: 'attacker-pass-1' });
  expect(first.error).toBeNull();
  expect(first.data.session).toBeNull();
  await pause();
  return email;
}

const attackerGetsIn = async (email: string) =>
  !!(await anonymous().auth.signInWithPassword({ email, password: 'attacker-pass-1' })).data.session;

describe('an email registered by someone else first', () => {
  it('cannot be signed into with their password after the owner signs in by code', async () => {
    const email = await squat();
    const owner = anonymous();
    expect((await owner.auth.signInWithOtp({ email })).error).toBeNull();
    const [code] = await codes(email);
    expect((await owner.auth.verifyOtp({ email, token: code!, type: 'email' })).error).toBeNull();
    expect(await attackerGetsIn(email)).toBe(false);
  });

  it('has that password replaced when the owner creates an account the way the app does it', async () => {
    const email = await squat();
    const owner = anonymous();
    expect((await owner.auth.signInWithOtp({ email })).error).toBeNull();
    const [code] = await codes(email);
    expect((await owner.auth.verifyOtp({ email, token: code!, type: 'email' })).error).toBeNull();
    expect((await owner.auth.updateUser({ password: 'owner-pass-22' })).error).toBeNull();
    expect(await attackerGetsIn(email)).toBe(false);
    expect((await anonymous().auth.signInWithPassword({ email, password: 'owner-pass-22' })).data.session).not.toBeNull();
  });
});

describe('usernames', () => {
  it('are unique, private to their owner, and only the server can look up the email', async () => {
    const first = await signedInUser();
    const second = await signedInUser();
    const name = `u${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    expect((await first.rpc('set_username', { name: name.toUpperCase() })).error).toBeNull();
    expect((await second.rpc('set_username', { name })).error?.code).toBe('23505');
    expect((await first.from('usernames').select('username')).data).toEqual([{ username: name }]);
    expect((await second.from('usernames').select('username')).data).toEqual([]);
    for (const client of [first, anonymous()]) {
      expect((await client.rpc('email_for_username', { name })).error).not.toBeNull();
    }
    expect((await admin.rpc('email_for_username', { name })).data).toContain('@example.test');
    expect((await anonymous().rpc('set_username', { name: 'someone' })).error).not.toBeNull();
    expect((await second.from('usernames').insert({ user_id: (await second.auth.getUser()).data.user!.id, username: 'direct' })).error).not.toBeNull();
  });
});
