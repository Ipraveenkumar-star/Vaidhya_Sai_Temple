/**
 * Reads the Supabase settings from environment variables (.env.local).
 * Accepts both the NEW key names (publishable / secret) and the OLD ones
 * (anon / service_role), so it works whichever your dashboard shows.
 * Never logs or returns secrets to the browser.
 */
export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

/** Browser-safe settings. null = Supabase is not configured (site falls back to built-in demo content). */
export function getPublicEnv(): SupabasePublicEnv | null {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey =
    clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) || clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !publishableKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") return null;
  } catch {
    return null;
  }
  return { url: url.replace(/\/+$/, ""), publishableKey };
}

/** SERVER-ONLY secret key. Returns "" when not set. */
export function getSecretKey(): string {
  return clean(process.env.SUPABASE_SECRET_KEY) || clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isSupabaseConfigured(): boolean {
  return getPublicEnv() !== null;
}

/** Public URL of a file in the "gallery" storage bucket. */
export function galleryUrl(path: string): string | undefined {
  const env = getPublicEnv();
  if (!env || !path) return undefined;
  return `${env.url}/storage/v1/object/public/gallery/${path.split("/").map(encodeURIComponent).join("/")}`;
}
