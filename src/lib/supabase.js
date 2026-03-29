import { createClient } from '@supabase/supabase-js';

let client;

export function getSupabase() {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      'Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY) in .env',
    );
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Scope rows to this user (must match profiles.id / auth user id). */
export function getDefaultUserId() {
  const id = process.env.DEFAULT_USER_ID?.trim();
  if (!id) {
    throw new Error(
      'Set DEFAULT_USER_ID in .env to your Supabase auth user UUID (profiles.id)',
    );
  }
  return id;
}
