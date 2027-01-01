import { describe, expect, it } from 'vitest';
import { setupSteps, type Member } from '@/lib/setup/steps';

const person = (id: string, relation: string, birth_year: number, active = false): Member => ({ id, nickname: id, relation, birth_year, needs_guardian: false, active });
const run = (members: Member[], extra: Partial<Parameters<typeof setupSteps>[0]> = {}) =>
  setupSteps({ members, year: 2027, hasRecord: false, hasPush: false, canPush: true, ...extra });
const next = (steps: ReturnType<typeof setupSteps>) => steps.find((s) => !s.done)?.key;
const self = person('Liza', 'self', 1990, true);

describe('setup steps', () => {
  it('starts by asking for someone to look after', () => {
    expect(next(run([self]))).toBe('family');
  });

  it('asks a parent for their yes, and a guardian for their confirmation', () => {
    const parent = run([self, person('Nanay', 'parent', 1960)]);
    expect(next(parent)).toBe('consent');
    expect(parent[1]).toMatchObject({ href: '/family/Nanay#consent', asGuardian: false });
    expect(run([self, person('Miguel', 'child', 2019)])[1]!.asGuardian).toBe(true);
  });

  it('points the first reminder at whoever has agreed', () => {
    const steps = run([self, person('Nanay', 'parent', 1960), person('Miguel', 'child', 2019, true)]);
    expect(next(steps)).toBe('first');
    expect(steps[2]!.href).toBe('/family/Miguel#add-records');
  });

  it('leaves out reminders when the app cannot send them', () => {
    expect(run([self], { canPush: false }).map((s) => s.key)).toEqual(['family', 'consent', 'first']);
  });
});
