import "server-only";
import { createServerClient as createSsrClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicEnv } from "./env";

/**
 * A "logged-in person" connection for server code. Reads the visitor's login cookie,
 * so the database sees WHO is asking and applies that person's security rules.
 */
export async function createUserClient() {
  const env = getPublicEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createSsrClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a page (read-only). The proxy refreshes the cookies instead, so this is fine.
        }
      },
    },
  });
}
