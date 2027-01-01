import { z } from 'zod';

const birthYear = z.coerce.number().int().min(1900).max(2200);
const shortName = z.string().trim().min(1).max(40);

export const noticeSchema = z.object({ name: shortName, birthYear });

export const relations = ['parent', 'grandparent', 'child', 'partner', 'sibling', 'other'] as const;

export const memberSchema = z.object({ nickname: shortName, relation: z.enum(relations), birthYear });

export const idSchema = z.uuid();
