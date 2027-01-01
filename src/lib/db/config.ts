import 'server-only';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const supabaseUrl = () => required('NEXT_PUBLIC_SUPABASE_URL');
export const anonKey = () => required('NEXT_PUBLIC_SUPABASE_ANON_KEY');
export const serviceRoleKey = () => required('SUPABASE_SERVICE_ROLE_KEY');
export const appUrl = () => required('APP_URL').replace(/\/$/, '');

// The browser never reads the session, so the cookie is hidden from scripts.
export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: appUrl().startsWith('https://'),
  path: '/',
});
