'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireCaregiver } from '@/lib/db/server';
import { memberSchema } from '@/lib/family/schema';
import { messages } from '@/lib/messages';

export async function addMember(_: string | null, form: FormData): Promise<string | null> {
  const { db, userId } = await requireCaregiver();
  const input = memberSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return messages.states.formProblem;
  const added = await db
    .from('profiles')
    .insert({ owner_id: userId, nickname: input.data.nickname, relation: input.data.relation, birth_year: input.data.birthYear })
    .select('id')
    .single();
  if (added.error) return messages.states.error;
  revalidatePath('/family');
  redirect(`/family/${added.data.id}`);
}
