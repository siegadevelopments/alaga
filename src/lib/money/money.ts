import { z } from 'zod';
import { manilaDate } from '@/lib/dates';

// "1,250.50" to 125050. Worked out from the digits, so there is no rounding error.
export function toCentavos(text: string): number | null {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim().replace(/[₱,\s]/g, ''));
  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : null;
}

export const formatPesos = (centavos: number) =>
  `₱${(centavos / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const monthOf = (now: Date) => manilaDate(now).slice(0, 7);

export function monthSummary(rows: { amount_centavos: number; spent_on: string }[], month: string, budget: number | null) {
  const total = rows.filter((r) => r.spent_on.startsWith(month)).reduce((sum, r) => sum + r.amount_centavos, 0);
  return { total, over: budget !== null && total > budget ? total - budget : 0 };
}

const pesos = z.string().transform((v, ctx) => {
  const centavos = toCentavos(v);
  if (centavos === null) ctx.addIssue({ code: 'custom', message: 'amount' });
  return centavos ?? 0;
});
const optionalPesos = z.union([z.literal('').transform(() => null), pesos]);

export const spendingSchema = z.object({
  profileId: z.uuid(),
  amount: pesos.refine((v) => v > 0),
  date: z.iso.date(),
  note: z.string().trim().max(80).default(''),
});
export const householdSchema = z.object({
  healthBudget: optionalPesos,
  foodBudget: optionalPesos,
  size: z.union([z.literal('').transform(() => null), z.coerce.number().int().min(1).max(30)]),
});
export const restrictionSchema = z.object({ allergies: z.string().trim().max(200), other: z.string().trim().max(200) });
