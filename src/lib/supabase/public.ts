import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "./env";

/**
 * A "visitor" connection: uses the publishable key and NO login.
 * The database's security rules (RLS) decide what it can see: published content only.
 */
export function createPublicClient() {
  const env = getPublicEnv();
  if (!env) return null;
  return createClient(env.url, env.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
