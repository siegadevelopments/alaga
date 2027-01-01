// Owner-run: node --env-file=<env file> scripts/withdraw-consent.ts <profile-id>
// Deletes that member's health records and blocks new ones.
import { createClient } from '@supabase/supabase-js';

const [profileId] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!profileId || !url || !key) {
  console.error('Usage: node --env-file=<env file> scripts/withdraw-consent.ts <profile-id>');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const result = await db.rpc('withdraw_consent', { target: profileId });
if (result.error) {
  console.error(`Withdrawal failed: ${result.error.message}`);
  process.exit(1);
}
console.log(`Consent withdrawn for profile ${profileId}.`);
