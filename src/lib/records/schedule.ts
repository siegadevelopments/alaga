import { manilaDate } from '@/lib/dates';

export type Medicine = {
  id: string; profile_id: string; name: string; dose: string; times: string[];
  start_date: string; end_date: string | null;
  supply_count: number | null; supply_counted_at: string | null; created_at: string;
};
export type Checkup = { id: string; profile_id: string; title: string; due_at: string; place: string };
export type Errand = { id: string; profile_id: string; title: string; place: string; starts_at: string; weekly: boolean };
export type Records = {
  medicines: Medicine[];
  checkups: Checkup[];
  errands: Errand[];
  healthMarks: { medicine_id: string | null; checkup_id: string | null; occurs_at: string }[];
  errandMarks: { errand_id: string; occurs_at: string }[];
};

export type Item = {
  kind: 'medicine' | 'checkup' | 'errand';
  id: string;
  profileId: string;
  title: string;
  detail: string;
  occursAt: string;
  date: string;
  done: boolean;
  missed: boolean;
};

export const REFILL_DAYS = 5;

export const occurrenceKey = (id: string, at: number | string | Date) => `${id}@${new Date(at).getTime()}`;

export const markedOccurrences = (healthMarks: Records['healthMarks'], errandMarks: Records['errandMarks']) =>
  new Set([
    ...healthMarks.map((m) => occurrenceKey((m.medicine_id ?? m.checkup_id)!, m.occurs_at)),
    ...errandMarks.map((m) => occurrenceKey(m.errand_id, m.occurs_at)),
  ]);
const DAY = 86_400_000;
const CHECKUP_MISSED_DAYS = 7;

// The Philippines has no daylight saving time, so the offset is fixed.
export const manilaInstant = (date: string, time: string) => new Date(`${date}T${time.slice(0, 5)}:00+08:00`);

const shiftDate = (date: string, days: number) => manilaDate(new Date(manilaInstant(date, '12:00').getTime() + days * DAY));

export function dosesOn(medicine: Medicine, date: string): Date[] {
  if (date < medicine.start_date || (medicine.end_date && date > medicine.end_date)) return [];
  return [...medicine.times].sort().map((time) => manilaInstant(date, time));
}

export function errandOn(errand: Errand, date: string): Date | null {
  const first = new Date(errand.starts_at);
  const firstDate = manilaDate(first);
  if (date < firstDate) return null;
  const days = Math.round((manilaInstant(date, '12:00').getTime() - manilaInstant(firstDate, '12:00').getTime()) / DAY);
  if (errand.weekly ? days % 7 !== 0 : days !== 0) return null;
  return new Date(first.getTime() + days * DAY);
}

// One count is one dose. Scheduled doses since the count are assumed taken.
export function daysLeft(medicine: Medicine, now: Date): number | null {
  const left = dosesLeft(medicine, now);
  return left === null ? null : Math.floor(left / medicine.times.length);
}

function dosesLeft(medicine: Medicine, now: Date): number | null {
  if (medicine.supply_count === null || medicine.supply_counted_at === null) return null;
  const since = new Date(medicine.supply_counted_at);
  let used = 0;
  for (let date = manilaDate(since); date <= manilaDate(now) && used < medicine.supply_count; date = shiftDate(date, 1)) {
    used += dosesOn(medicine, date).filter((dose) => dose > since && dose <= now).length;
  }
  return Math.max(0, medicine.supply_count - used);
}

// The days left, only when a refill is worth mentioning: it is running low and the course needs more.
export function refillDays(medicine: Medicine, now: Date): number | null {
  const days = daysLeft(medicine, now);
  if (days === null || days > REFILL_DAYS) return null;
  if (medicine.end_date === null) return days;
  let spare = dosesLeft(medicine, now)!;
  for (let date = manilaDate(now); date <= medicine.end_date; date = shiftDate(date, 1)) {
    spare -= dosesOn(medicine, date).filter((dose) => dose > now).length;
    if (spare < 0) return days;
  }
  return null;
}

// Ending yesterday removes today's doses and keeps the history. With no earlier day to keep, the medicine is removed.
export function stopPlan(startDate: string, now: Date): { remove: true } | { remove: false; endDate: string } {
  const yesterday = shiftDate(manilaDate(now), -1);
  return yesterday < startDate ? { remove: true } : { remove: false, endDate: yesterday };
}

// Today's items, plus unmarked ones from yesterday (check-ups: the past week).
export function buildToday(records: Records, now: Date): Item[] {
  const today = manilaDate(now);
  const yesterday = shiftDate(today, -1);
  const marked = markedOccurrences(records.healthMarks, records.errandMarks);
  const items: Item[] = [];
  const push = (kind: Item['kind'], id: string, profileId: string, title: string, detail: string, at: Date) => {
    const done = marked.has(occurrenceKey(id, at));
    const date = manilaDate(at);
    if (date !== today && done) return;
    items.push({ kind, id, profileId, title, detail, occursAt: at.toISOString(), date, done, missed: !done && at < now });
  };

  for (const medicine of records.medicines) {
    for (const date of [yesterday, today]) {
      for (const at of dosesOn(medicine, date)) {
        if (at >= new Date(medicine.created_at)) push('medicine', medicine.id, medicine.profile_id, medicine.name, medicine.dose, at);
      }
    }
  }
  for (const checkup of records.checkups) {
    const at = new Date(checkup.due_at);
    const date = manilaDate(at);
    if (date <= today && date >= shiftDate(today, -CHECKUP_MISSED_DAYS)) {
      push('checkup', checkup.id, checkup.profile_id, checkup.title, checkup.place, at);
    }
  }
  for (const errand of records.errands) {
    for (const date of [yesterday, today]) {
      const at = errandOn(errand, date);
      if (at) push('errand', errand.id, errand.profile_id, errand.title, errand.place, at);
    }
  }
  return items.sort((a, b) => a.occursAt.localeCompare(b.occursAt));
}
