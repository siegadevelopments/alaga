import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { serviceRoleKey, supabaseUrl } from './config';

// Bypasses row-level security. Only for the consent page, the reminder job and deletion.
export const adminClient = () =>
  createClient(supabaseUrl(), serviceRoleKey(), { auth: { persistSession: false, autoRefreshToken: false } });
