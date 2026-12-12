import { describe, expect, it } from "vitest";
import { paiseToRupees, parseForm, rupeesToPaise } from "@/lib/admin/fields";
import { RESOURCES, getResource, resourcesFor, titleOf } from "@/lib/admin/resources";
import { canApprove, readStatus, statusOptions, summarize } from "@/lib/admin/translation";
import { ROLES } from "@/lib/auth/permissions";

const form = (entries: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) (Array.isArray(v) ? v : [v]).forEach((x) => f.append(k, x));
  return f;
};
const events = getResource("events")!;
const poojas = getResource("poojas")!;

describe("rupees and paise", () => {
  it("converts without floating-point mistakes", () => {
    expect(rupeesToPaise("251")).toBe(25100);
    expect(rupeesToPaise("251.50")).toBe(25150);
    expect(rupeesToPaise("0.1")).toBe(10);
    expect(rupeesToPaise("1,001")).toBe(100100);
    expect(rupeesToPaise("19.99")).toBe(1999);
  });
  it("rejects junk", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1e3", "12345678", "₹5"]) expect(rupeesToPaise(bad)).toBeNull();
  });
  it("shows paise as rupees", () => {
    expect(paiseToRupees(25100)).toBe("251");
    expect(paiseToRupees(25150)).toBe("251.50");
    expect(paiseToRupees(null)).toBe("");
  });
});

describe("parsing an event form", () => {
  const good = { slug: "pongal-2027", event_date: "2027-01-14", start_time: "09:00", title__en: "Pongal", title__ta: "பொங்கல்", summary__en: "Fun", is_published: "on" };
  it("accepts a good form and builds the translated objects", () => {
    const r = parseForm(events.fields, form(good), { translated: true });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.values.title).toEqual({ en: "Pongal", ta: "பொங்கல்" });
      expect(r.values.body).toEqual({});
      expect(r.values.is_published).toBe(true);
      expect(r.values.start_time).toBe("09:00");
    }
  });
  it("reports every problem at once", () => {
    const r = parseForm(events.fields, form({ slug: "Bad Slug!", event_date: "2027-02-30", start_time: "25:99", title__ta: "மட்டும்" }), { translated: true });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["event_date", "slug", "start_time", "title"]);
  });
  it("requires English text for required translated fields", () => {
    const r = parseForm(events.fields, form({ ...good, title__en: "" }), { translated: true });
    expect(r.ok).toBe(false);
  });
  it("treats an empty optional time as nothing, and unticked publish as false", () => {
    const { is_published: _drop, ...rest } = good;
    void _drop;
    const r = parseForm(events.fields, form({ ...rest, start_time: "" }), { translated: true });
    expect(r.ok && r.values.start_time).toBeNull();
    expect(r.ok && r.values.is_published).toBe(false);
  });
  it("reads only valid review states", () => {
    const r = parseForm(events.fields, form({ ...good, status__ta: "reviewed", status__hi: "hacked", status__en: "temple_approved" }), { translated: true });
    expect(r.ok && r.status).toEqual({ ta: "reviewed", hi: "draft", en: "temple_approved" });
  });
  it("rejects over-long text", () => {
    const r = parseForm(events.fields, form({ ...good, title__en: "x".repeat(201) }), { translated: true });
    expect(r.ok).toBe(false);
  });
});

describe("pooja form: money and numbers", () => {
  const base = { slug: "abhishekam", name__en: "Abhishekam", duration_min: "45" };
  it("stores the offering as paise", () => {
    const r = parseForm(poojas.fields, form({ ...base, offering_paise: "251" }), { translated: true });
    expect(r.ok && r.values.offering_paise).toBe(25100);
  });
  it("empty offering means 'no fixed amount' (null)", () => {
    const r = parseForm(poojas.fields, form({ ...base, offering_paise: "" }), { translated: true });
    expect(r.ok && r.values.offering_paise).toBeNull();
  });
  it("rejects zero, fractions and absurd durations", () => {
    for (const d of ["0", "4.5", "601", "abc", "-3"]) expect(parseForm(poojas.fields, form({ ...base, duration_min: d }), { translated: true }).ok).toBe(false);
    expect(parseForm(poojas.fields, form({ ...base, offering_paise: "0.50" }), { translated: true }).ok).toBe(false);
  });
});

describe("weekday and cross-field rules", () => {
  const daily = getResource("daily-poojas")!;
  it("no or all weekdays ticked means every day (null)", () => {
    const none = parseForm(daily.fields, form({ at_time: "06:00", title__en: "Aarti" }), { translated: true });
    const all = parseForm(daily.fields, form({ at_time: "06:00", title__en: "Aarti", weekdays: ["0", "1", "2", "3", "4", "5", "6"] }), { translated: true });
    expect(none.ok && none.values.weekdays).toBeNull();
    expect(all.ok && all.values.weekdays).toBeNull();
  });
  it("keeps chosen days, sorted, ignoring junk", () => {
    const r = parseForm(daily.fields, form({ at_time: "06:00", title__en: "Aarti", weekdays: ["4", "1", "9", "x", "4"] }), { translated: true });
    expect(r.ok && r.values.weekdays).toEqual([1, 4]);
  });
  it("opening hours: closing must be after opening", () => {
    const hours = getResource("hours")!;
    expect(hours.validate!({ open_time: "12:00", close_time: "09:00" })).toHaveProperty("close_time");
    expect(hours.validate!({ open_time: "09:00", close_time: "12:00" })).toEqual({});
  });
  it("special days: closed days need no times, open days need both", () => {
    const ex = getResource("exceptions")!;
    expect(ex.validate!({ is_closed: true })).toEqual({});
    expect(ex.validate!({ is_closed: false, open_time: null, close_time: null })).toHaveProperty("open_time");
  });
  it("announcement end date cannot precede start date", () => {
    const a = getResource("announcements")!;
    expect(a.validate!({ starts_on: "2027-02-01", ends_on: "2027-01-01" })).toHaveProperty("ends_on");
  });
});

describe("resource definitions", () => {
  it("every resource role list matches what the database allows", () => {
    expect(getResource("donation-categories")!.roles).toEqual(["super_admin", "finance"]);
    expect(getResource("poojas")!.roles).toEqual(["super_admin", "editor", "booking_manager"]);
    expect(getResource("settings")!.roles).toEqual(["super_admin", "editor"]);
  });
  it("every role can reach at least one resource; super admin reaches all", () => {
    for (const r of ROLES) expect(resourcesFor(r).length).toBeGreaterThan(0);
    expect(resourcesFor("super_admin")).toHaveLength(RESOURCES.length);
  });
  it("translated resources have l10n fields for every translated column", () => {
    for (const r of RESOURCES) for (const c of r.translated) expect(r.fields.find((f) => f.name === c)?.type, `${r.key}.${c}`).toMatch(/^l10n/);
  });
  it("keys are unique and URL-safe", () => {
    const keys = RESOURCES.map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(/^[a-z-]+$/);
  });
  it("titleOf prefers English, then another language", () => {
    expect(titleOf({ title: { ta: "த", en: "E" } }, events)).toBe("E");
    expect(titleOf({ title: { ta: "த" } }, events)).toBe("த");
  });
});

describe("translation status rules (mirror of the database trigger)", () => {
  it("only a super admin can choose approved", () => {
    expect(statusOptions("super_admin", "draft")).toEqual(["draft", "reviewed", "temple_approved"]);
    for (const r of ROLES.filter((x) => x !== "super_admin")) {
      expect(statusOptions(r, "draft")).not.toContain("temple_approved");
      expect(statusOptions(r, "reviewed")).not.toContain("temple_approved");
      expect(canApprove(r)).toBe(false);
    }
  });
  it("others cannot change an approved language (edit the text instead)", () => {
    expect(statusOptions("editor", "temple_approved")).toEqual(["temple_approved"]);
  });
  it("reads statuses safely", () => {
    expect(readStatus(null)).toEqual({ en: "draft", ta: "draft", hi: "draft" });
    expect(readStatus({ ta: "reviewed", hi: "nonsense" })).toEqual({ en: "draft", ta: "reviewed", hi: "draft" });
  });
  it("summarises counts per language", () => {
    const s = summarize([{ status: { en: "temple_approved", ta: "draft", hi: "draft" } }, { status: { en: "temple_approved", ta: "reviewed", hi: "draft" } }]);
    expect(s.en.temple_approved).toBe(2);
    expect(s.ta).toEqual({ draft: 1, reviewed: 1, temple_approved: 0 });
  });
});

import { friendlyError, staffError } from "@/lib/admin/errors";
import { generateTempPassword } from "@/lib/admin/password";

describe("friendly error messages", () => {
  it("explains the translation rules", () => {
    expect(friendlyError({ message: "only_super_admin_can_approve" })).toMatch(/super admin/);
    expect(friendlyError({ message: "only_super_admin_can_withdraw_approval" })).toMatch(/withdraw/);
  });
  it("explains permission, duplicate, in-use and invalid-value errors without technical words", () => {
    for (const e of [{ code: "42501" }, { message: "new row violates row-level security policy" }, { code: "23505" }, { code: "23503" }, { code: "23514" }, { code: "XX000", message: "boom" }]) {
      const m = friendlyError(e);
      expect(m.length).toBeGreaterThan(20);
      expect(m).not.toMatch(/constraint|postgres|sql|violates|RLS/i);
    }
  });
  it("explains the last-super-admin rule", () => expect(staffError("cannot_remove_last_super_admin")).toMatch(/at least one/));
});

describe("temporary passwords", () => {
  it("are 16 characters with every kind of character and no look-alikes", () => {
    for (let i = 0; i < 200; i++) {
      const p = generateTempPassword();
      expect(p).toHaveLength(16);
      expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/[a-z]/); expect(p).toMatch(/[0-9]/); expect(p).toMatch(/[!@#$%&*?]/);
      expect(p).not.toMatch(/[0OIl1]/);
    }
  });
  it("are different every time", () => {
    expect(new Set(Array.from({ length: 100 }, generateTempPassword)).size).toBe(100);
  });
});
