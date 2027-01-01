import { z } from 'zod';

export const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_.]{3,30}$/);
// The same rule as supabase/config.jsonc, checked before a code is used up.
export const password = z.string().min(10).max(72).regex(/[a-zA-Z]/).regex(/\d/);
