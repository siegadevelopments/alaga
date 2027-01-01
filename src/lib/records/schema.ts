import { z } from 'zod';

const title = z.string().trim().min(1).max(80);
const short = z.string().trim().max(80).default('');
const date = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());
const count = z.coerce.number().int().min(0).max(10_000);

export const medicineSchema = z
  .object({ name: title, dose: short, times: z.array(time).min(1).max(12), startDate: date, endDate: optional(date), supplyCount: optional(count) })
  .refine((m) => !m.endDate || m.endDate >= m.startDate, { path: ['endDate'] });

export const checkupSchema = z.object({ title, date, time, place: short });

export const errandSchema = z.object({
  title, date, time, place: short,
  weekly: z.boolean(),
  remindMinutes: z.coerce.number().int().min(0).max(1440),
});

export const supplySchema = z.object({ supplyCount: count });

export const markSchema = z.object({
  kind: z.enum(['medicine', 'checkup', 'errand']),
  id: z.uuid(),
  profileId: z.uuid(),
  occursAt: z.iso.datetime(),
  done: z.boolean(),
});
export type Mark = z.infer<typeof markSchema>;
