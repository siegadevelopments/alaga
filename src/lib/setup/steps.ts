import { consentKind } from '@/lib/consent/status';

export type Member = { id: string; nickname: string; relation: string; birth_year: number; needs_guardian: boolean; active: boolean };
export type StepKey = 'family' | 'consent' | 'first' | 'reminders';
export type Step = { key: StepKey; done: boolean; href: string; name: string; asGuardian: boolean };

// Worked out from what is already saved, so the guide never disagrees with the app.
export function setupSteps(input: { members: Member[]; year: number; hasRecord: boolean; hasPush: boolean; canPush: boolean }): Step[] {
  const others = input.members.filter((m) => m.relation !== 'self');
  const agreed = others.find((m) => m.active);
  const focus = agreed ?? others[0] ?? input.members[0];
  const asGuardian = !!focus && consentKind(focus.relation, focus.birth_year, input.year, focus.needs_guardian) !== 'adult';
  const about = { name: focus?.nickname ?? '', asGuardian };
  const steps: Step[] = [
    { key: 'family', done: others.length > 0, href: '/family#add-member', ...about },
    { key: 'consent', done: !!agreed, href: `/family/${focus?.id}#consent`, ...about },
    { key: 'first', done: input.hasRecord, href: `/family/${focus?.id}#add-records`, ...about },
  ];
  if (input.canPush) steps.push({ key: 'reminders', done: input.hasPush, href: '/today#reminders', ...about });
  return steps;
}
