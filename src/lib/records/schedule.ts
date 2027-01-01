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
  if (medicine.supply_count === null || medicine.supply_counted_at === null) return null;
  const since = new Date(medicine.supply_counted_at);
  let used = 0;
  for (let date = manilaDate(since); date <= manilaDate(now) && used < medicine.supply_count; date = shiftDate(date, 1)) {
    used += dosesOn(medicine, date).filter((dose) => dose > since && dose <= now).length;
  }
  return Math.floor(Math.max(0, medicine.supply_count - used) / medicine.times.length);
}

// Today's items, plus unmarked ones from yesterday (check-ups: the past week).
export function buildToday(records: Records, now: Date): Item[] {
  const today = manilaDate(now);
  const yesterday = shiftDate(today, -1);
  const marked = new Set([
    ...records.healthMarks.map((m) => `${m.medicine_id ?? m.checkup_id}@${Date.parse(m.occurs_at)}`),
    ...records.errandMarks.map((m) => `${m.errand_id}@${Date.parse(m.occurs_at)}`),
  ]);
  const items: Item[] = [];
  const push = (kind: Item['kind'], id: string, profileId: string, title: string, detail: string, at: Date) => {
    const done = marked.has(`${id}@${at.getTime()}`);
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
