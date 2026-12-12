import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv, getSecretKey } from "./env";

/**
 * Our OWN SERVER's connection (secret key). It bypasses the security rules, so it is used only
 * for narrow jobs (rate limiting now; bookings and payments later) and only in server code.
 * "server-only" makes the build fail if someone imports this into browser code.
 */
export function createServiceClient() {
  const env = getPublicEnv();
  const secret = getSecretKey();
  if (!env || !secret) return null;
  return createClient(env.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
