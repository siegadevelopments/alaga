'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { GUIDE_COOKIE } from './read';

// A choice about this browser only. It holds nothing about anyone.
export async function hideGuide() {
  (await cookies()).set(GUIDE_COOKIE, 'off', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 31_536_000 });
  revalidatePath('/', 'layout');
}

export async function showGuide() {
  (await cookies()).delete(GUIDE_COOKIE);
  redirect('/today');
}
