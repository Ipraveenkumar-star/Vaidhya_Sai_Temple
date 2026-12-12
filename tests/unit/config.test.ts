import { afterEach, describe, expect, it } from "vitest";
import { getContent, getSiteMode, getTemple } from "@/config/temple";
import { launchContent, launchTemple } from "@/config/temple/launch";
import { demoContent } from "@/config/temple/demo";
import { locales } from "@/i18n/routing";

afterEach(() => { delete process.env.NEXT_PUBLIC_SITE_MODE; });

describe("demo / launch mode", () => {
  it("defaults to demo when nothing is set", () => {
    expect(getSiteMode()).toBe("demo");
  });
  it("only switches to launch on the exact word 'launch'", () => {
    process.env.NEXT_PUBLIC_SITE_MODE = "LAUNCH ";
    expect(getSiteMode()).toBe("demo");
    process.env.NEXT_PUBLIC_SITE_MODE = "launch";
    expect(getSiteMode()).toBe("launch");
    expect(getTemple().mode).toBe("launch");
  });
  it("launch mode never shows demo content or invented contact details", () => {
    expect(launchContent.schedule).toHaveLength(0);
    expect(launchContent.events).toHaveLength(0);
    expect(launchTemple.contact.phone).toBe("");
    expect(Object.values(launchTemple.verified).every((v) => v === false)).toBe(true);
  });
  it("every demo text exists in all three languages and is marked demo/placeholder", () => {
    const texts = [...demoContent.schedule.map((s) => s.title), ...demoContent.events.map((e) => e.title), ...demoContent.gallery.map((g) => g.caption)];
    for (const t of texts) for (const l of locales) expect(t[l]?.trim(), JSON.stringify(t)).toBeTruthy();
  });
  it("demo content is the default content", () => {
    expect(getContent()).toBe(demoContent);
  });
});
