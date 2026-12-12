import { describe, expect, it } from "vitest";
import { demoContent } from "@/config/temple/demo";
import { launchContent } from "@/config/temple/launch";
import { pageSlugs } from "@/config/pages";
import { locales } from "@/i18n/routing";
import en from "../../messages/en.json";

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const allL10n = (o: unknown): Record<string, string>[] => {
  const out: Record<string, string>[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      const keys = Object.keys(v);
      if (locales.every((l) => keys.includes(l))) out.push(v as Record<string, string>);
      else Object.values(v).forEach(walk);
    }
  };
  walk(o);
  return out;
};

describe("demo content integrity", () => {
  it("every translated text has all 3 languages, non-empty", () => {
    const items = allL10n(demoContent);
    expect(items.length).toBeGreaterThan(30);
    for (const t of items) for (const l of locales) expect(t[l]?.trim(), JSON.stringify(t)).toBeTruthy();
  });
  it("opening hours cover all 7 weekdays with valid, ordered times", () => {
    expect(demoContent.openingHours.map((h) => h.weekday).sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const h of demoContent.openingHours) for (const s of h.sessions) {
      expect(s.open).toMatch(HHMM); expect(s.close).toMatch(HHMM); expect(s.open < s.close).toBe(true);
    }
  });
  it("schedule times are valid and weekdays are 0-6", () => {
    for (const s of demoContent.schedule) { expect(s.time).toMatch(HHMM); s.days?.forEach((d) => expect(d >= 0 && d <= 6).toBe(true)); }
  });
  it("pooja amounts are whole paise and durations positive", () => {
    for (const p of demoContent.poojas) {
      if (p.offeringPaise !== null) { expect(Number.isInteger(p.offeringPaise)).toBe(true); expect(p.offeringPaise).toBeGreaterThan(0); }
      expect(p.durationMin).toBeGreaterThan(0);
    }
  });
  it("ids are unique within each list", () => {
    for (const list of [demoContent.schedule, demoContent.events, demoContent.poojas, demoContent.songs, demoContent.gallery, demoContent.donationCategories]) {
      const ids = list.map((x) => x.id); expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it("event dates are real ISO dates", () => {
    for (const e of demoContent.events) { expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(Number.isNaN(Date.parse(e.date))).toBe(false); }
  });
  it("launch mode has no fake content in any list", () => {
    for (const v of Object.values(launchContent)) expect(v).toHaveLength(0);
  });
  it("every page route has a title in the Nav translations", () => {
    const keys = Object.keys(en.Nav);
    const map: Record<string, string> = { "daily-pooja": "dailyPooja" };
    for (const s of pageSlugs) expect(keys).toContain(map[s] ?? s);
  });
});
