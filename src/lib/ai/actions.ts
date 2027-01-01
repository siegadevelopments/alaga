'use server';

import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { draftFromMessage, type DraftResult } from './draft';
import { readMessage } from './read';

export async function draftMessage(profileId: string, text: string): Promise<DraftResult> {
  const { db } = await requireCaregiver();
  return draftFromMessage({ db, profileId: idSchema.parse(profileId), text: String(text) }, readMessage);
}
