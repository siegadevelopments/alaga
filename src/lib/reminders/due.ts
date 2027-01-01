import { manilaDate } from '@/lib/dates';
import { daysLeft, dosesOn, errandOn, REFILL_DAYS, type Checkup, type Errand, type Medicine } from '@/lib/records/schedule';

export type Due = { profileId: string; key: string };
export type DueInput = {
  medicines: Medicine[];
  checkups: Checkup[];
  errands: (Errand & { remind_minutes: number })[];
  // "id@milliseconds" for occurrences already marked taken or done.
  marked: Set<string>;
};

const MINUTE = 60_000;
const DAY = 86_400_000;
// A missed run of the job is caught up within this time.
const CATCH_UP = 10 * MINUTE;
const CHECKUP_LEADS = [24 * 60, 2 * 60];

export function dueReminders(input: DueInput, now: Date): Due[] {
  const due: Due[] = [];
  const dates = [-1, 0, 1].map((days) => manilaDate(new Date(now.getTime() + days * DAY)));

  const consider = (id: string, profileId: string, at: Date, leadMinutes: number, notBefore?: string) => {
    const remindAt = at.getTime() - leadMinutes * MINUTE;
    if (remindAt > now.getTime() || remindAt <= now.getTime() - CATCH_UP) return;
    if (notBefore && remindAt < Date.parse(notBefore)) return;
    if (input.marked.has(`${id}@${at.getTime()}`)) return;
    due.push({ profileId, key: `${id}@${at.toISOString()}-${leadMinutes}` });
  };

  for (const medicine of input.medicines) {
    for (const date of dates) {
      for (const at of dosesOn(medicine, date)) consider(medicine.id, medicine.profile_id, at, 0, medicine.created_at);
    }
    // Once per count: updating the count allows a new alert.
    const ended = medicine.end_date !== null && medicine.end_date < manilaDate(now);
    const left = ended ? null : daysLeft(medicine, now);
    if (left !== null && left <= REFILL_DAYS) {
      due.push({ profileId: medicine.profile_id, key: `refill:${medicine.id}@${medicine.supply_counted_at}` });
    }
  }
  for (const checkup of input.checkups) {
    for (const lead of CHECKUP_LEADS) consider(checkup.id, checkup.profile_id, new Date(checkup.due_at), lead);
  }
  for (const errand of input.errands) {
    for (const date of dates) {
      const at = errandOn(errand, date);
      if (at) consider(errand.id, errand.profile_id, at, errand.remind_minutes);
    }
  }
  return due;
}
