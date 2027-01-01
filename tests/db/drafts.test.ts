import { describe, expect, test, vi } from 'vitest';
import { draftFromMessage } from '@/lib/ai/draft';
import type { Reading } from '@/lib/ai/read';
import { admin, caregiver, member } from './helpers';

const reading: Reading = {
  kind: 'errand', emergency: false, medicalQuestion: false, aboutSomeoneElse: false, title: 'Sundo', dose: null,
  times: [], date: '2027-01-08', time: '15:00', place: null, count: null, amountPesos: null, weekly: false,
};
const answering = (over: Partial<Reading> = {}) => vi.fn(async () => ({ reading: { ...reading, ...over } }));

describe('draftFromMessage', () => {
  test('a member without consent gets no AI call, but the warning still shows', async () => {
    const who = await caregiver();
    const parent = await member(who, 'parent', 60, 'Nanay');
    const ask = answering();
    const result = await draftFromMessage({ db: who.client, profileId: parent, text: 'hirap huminga' }, ask);
    expect(result).toEqual({ status: 'locked', emergency: true });
    expect(ask).not.toHaveBeenCalled();
  });

  test('naming another member makes no AI call', async () => {
    const who = await caregiver();
    await member(who, 'child', 7, 'Miguel');
    const ask = answering();
    const result = await draftFromMessage({ db: who.client, profileId: who.selfId, text: 'Miguel vitamins 8am' }, ask);
    expect(result).toMatchObject({ status: 'switch', name: 'Miguel' });
    expect(ask).not.toHaveBeenCalled();
  });

  test("another caregiver's profile cannot be used", async () => {
    const owner = await caregiver();
    const other = await caregiver();
    const ask = answering();
    expect((await draftFromMessage({ db: other.client, profileId: owner.selfId, text: 'vitamins' }, ask)).status).toBe('invalid');
    expect(ask).not.toHaveBeenCalled();
  });

  test('a listed emergency warns even when the AI call fails', async () => {
    const who = await caregiver();
    const result = await draftFromMessage({ db: who.client, profileId: who.selfId, text: 'chest pain' }, async () => null);
    expect(result).toEqual({ status: 'unavailable', emergency: true });
  });

  test('a medical question gets a reply and no draft', async () => {
    const who = await caregiver();
    const result = await draftFromMessage({ db: who.client, profileId: who.selfId, text: 'pwede ba doblehin?' }, answering({ medicalQuestion: true }));
    expect(result).toEqual({ status: 'reply', medical: true, emergency: false });
  });

  test('a draft saves nothing', async () => {
    const who = await caregiver();
    expect((await draftFromMessage({ db: who.client, profileId: who.selfId, text: 'Sundo 3pm' }, answering())).status).toBe('draft');
    expect((await admin.from('errands').select('id').eq('profile_id', who.selfId)).data).toEqual([]);
  });

  test('the daily limit stops further AI calls', async () => {
    const who = await caregiver();
    await admin.from('ai_usage').insert({ owner_id: who.userId, day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()), requests: 49 });
    const ask = answering();
    const send = () => draftFromMessage({ db: who.client, profileId: who.selfId, text: 'vitamins' }, ask);
    expect((await send()).status).toBe('draft');
    expect((await send()).status).toBe('limit');
    expect(ask).toHaveBeenCalledTimes(1);
  });
});
