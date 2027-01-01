import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, test, vi } from 'vitest';
import { looksLikeEmergency } from '@/lib/ai/emergency';
import { readMessage } from '@/lib/ai/read';
import { otherPersonNamed, type Person } from '@/lib/ai/screen';

const reading = {
  kind: 'errand', emergency: false, medicalQuestion: false, aboutSomeoneElse: false, title: 'Sundo', dose: null,
  times: [], date: '2027-01-08', time: '15:00', place: null, count: null, amountPesos: null, weekly: false,
};

// A stand-in for the network, so the real library code builds the request and reads the reply.
function client(reply: { stop_reason: string; text: string } | 'error') {
  const requests: { headers: Headers; body: Record<string, unknown> }[] = [];
  const fetch = async (_: unknown, init?: RequestInit) => {
    requests.push({ headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
    if (reply === 'error') return new Response('{}', { status: 500 });
    return new Response(JSON.stringify({
      id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-opus-5-6',
      content: [{ type: 'text', text: reply.text }], stop_reason: reply.stop_reason,
      usage: { input_tokens: 1, output_tokens: 1 },
    }), { headers: { 'content-type': 'application/json' } });
  };
  return { requests, ai: new Anthropic({ apiKey: 'test', maxRetries: 0, fetch }) };
}

describe('readMessage', () => {
  const now = new Date('2027-01-08T02:00:00Z');

  test('sends the message and the date only, with no tools', async () => {
    const { ai, requests } = client({ stop_reason: 'end_turn', text: JSON.stringify(reading) });
    expect((await readMessage('Sundo 3pm', now, ai))?.reading.time).toBe('15:00');
    const { body, headers } = requests[0]!;
    expect(body.model).toBe('claude-opus-5-6');
    expect(body.fallbacks).toBe('default');
    expect(headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
    expect(body.tools).toBeUndefined();
    expect(body.messages).toEqual([{ role: 'user', content: 'Today is Friday, 2027-01-08.\n<message>\nSundo 3pm\n</message>' }]);
  });

  test.each([
    ['a refusal', { stop_reason: 'refusal', text: '' }],
    ['a cut-off reply', { stop_reason: 'max_tokens', text: '{"kind":' }],
    ['a reply in the wrong shape', { stop_reason: 'end_turn', text: '{"kind":"errand"}' }],
    ['a server error', 'error' as const],
  ])('%s gives no draft', async (_, reply) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await readMessage('Sundo 3pm', now, client(reply).ai)).toBeNull();
  });
});

describe('emergency phrases', () => {
  test.each(['Nahihirapan huminga si Nanay', "she can't breathe", 'SEVERE BLEEDING!!', 'sumasakit ang dibdib niya', 'na-stroke yata'])('%s', (text) => {
    expect(looksLikeEmergency(text)).toBe(true);
  });
  test.each(['Nanay losartan 8am', 'Check-up sa Friday', 'Masakit ang ulo', 'bumili ng stroller'])('not: %s', (text) => {
    expect(looksLikeEmergency(text)).toBe(false);
  });
});

describe('other members named in a message', () => {
  const nanay: Person = { id: '1', nickname: 'Nanay', relation: 'parent' };
  const miguel: Person = { id: '2', nickname: 'Miguel', relation: 'child' };
  const me: Person = { id: '3', nickname: 'Liza', relation: 'self' };
  const people = [nanay, miguel, me];

  test('another nickname is found', () => {
    expect(otherPersonNamed('Miguel check-up bukas', nanay, people)).toBe(miguel);
  });
  test("another member's relation word is found", () => {
    expect(otherPersonNamed('anak ko may ubo', nanay, people)).toBe(miguel);
    expect(otherPersonNamed('gamot ni mama 8am', miguel, people)).toBe(nanay);
  });
  test("the chosen person's own words are fine", () => {
    expect(otherPersonNamed('Nanay losartan 8am, sabi ng mama ko', nanay, people)).toBeNull();
    expect(otherPersonNamed('ate breakfast then 8am vitamins', me, people)).toBeNull();
  });
});
