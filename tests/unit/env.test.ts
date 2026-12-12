<<<<<<< HEAD
import { afterEach, describe, expect, it } from "vitest";
import { galleryUrl, getPublicEnv, getSecretKey, isSupabaseConfigured } from "@/lib/supabase/env";

const KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
afterEach(() => KEYS.forEach((k) => delete process.env[k]));
=======
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { galleryUrl, getPublicEnv, getSecretKey, isSupabaseConfigured } from "@/lib/supabase/env";

const KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
const saved: Record<string, string | undefined> = {};
// Start every test with NO Supabase settings, whatever the developer's shell has set; restore afterwards.
beforeEach(() => KEYS.forEach((k) => { saved[k] = process.env[k]; delete process.env[k]; }));
afterEach(() => KEYS.forEach((k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }));
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)

describe("Supabase settings", () => {
  it("is 'not configured' when nothing is set", () => {
    expect(getPublicEnv()).toBeNull();
    expect(isSupabaseConfigured()).toBe(false);
    expect(getSecretKey()).toBe("");
  });
  it("accepts the new publishable key name", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co/";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = " sb_publishable_x ";
    expect(getPublicEnv()).toEqual({ url: "https://abc.supabase.co", publishableKey: "sb_publishable_x" });
  });
  it("still accepts the old anon / service_role names", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "svc";
    expect(getPublicEnv()?.publishableKey).toBe("anon");
    expect(getSecretKey()).toBe("svc");
  });
  it("prefers the new names when both exist", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "new";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "old";
    expect(getPublicEnv()?.publishableKey).toBe("new");
  });
  it("refuses a plain http:// URL for a real host, and garbage", () => {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "k";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://abc.supabase.co";
    expect(getPublicEnv()).toBeNull();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "not a url";
    expect(getPublicEnv()).toBeNull();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    expect(getPublicEnv()).not.toBeNull();
  });
  it("builds safe, encoded photo URLs", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "k";
    expect(galleryUrl("folder/photo one.jpg")).toBe("https://abc.supabase.co/storage/v1/object/public/gallery/folder/photo%20one.jpg");
    expect(galleryUrl("")).toBeUndefined();
  });
});
