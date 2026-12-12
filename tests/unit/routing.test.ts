import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";
import { isLocale } from "@/i18n/routing";

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);
const loc = async (r: Response | Promise<Response>) => (await r).headers.get("location");

describe("language routing proxy", () => {
  it("shows the chooser at / for a first-time visitor", async () => {
    expect(await loc(proxy(req("/")))).toBeNull();
  });
  it("sends a returning visitor to their language", async () => {
    expect(await loc(proxy(req("/", "NEXT_LOCALE=ta")))).toBe("http://localhost:3000/ta");
  });
  it("lets /?choose=1 show the chooser again", async () => {
    expect(await loc(proxy(req("/?choose=1", "NEXT_LOCALE=ta")))).toBeNull();
  });
  it("ignores a tampered cookie", async () => {
    expect(await loc(proxy(req("/", "NEXT_LOCALE=<script>")))).toBeNull();
  });
  it("adds the language to addresses without one", async () => {
    expect(await loc(proxy(req("/about")))).toBe("http://localhost:3000/en/about");
    expect(await loc(proxy(req("/about", "NEXT_LOCALE=hi")))).toBe("http://localhost:3000/hi/about");
  });
  it("leaves already-prefixed addresses alone", async () => {
    expect(await loc(proxy(req("/ta/about")))).toBeNull();
  });
  it("isLocale accepts only ta/en/hi", () => {
    expect(["ta", "en", "hi"].every(isLocale)).toBe(true);
    expect(["fr", "", "EN", undefined, null].some((v) => isLocale(v as string))).toBe(false);
  });
});

describe("admin routes in the proxy (Supabase not configured)", () => {
  it("lets /admin through instead of crashing when no keys are set", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const res = await proxy(req("/admin"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
  it("never treats /admin as a language path", async () => {
    const res = await proxy(req("/admin/login"));
    expect(res.headers.get("location")).toBeNull();
  });
});
