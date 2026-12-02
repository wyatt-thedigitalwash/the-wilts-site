import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The site's own connection to Supabase, with the secret key. Server only:
 * it bypasses row level security, so it must never reach a browser. Guests
 * never sign in; every read and write they cause goes through here, after the
 * server has validated it.
 */

export const supabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

let client: SupabaseClient | null = null;

export function supabaseAdmin() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** ISO time one hour ago, for the per visitor rate limits. */
export const hourAgo = () => new Date(Date.now() - 3_600_000).toISOString();
