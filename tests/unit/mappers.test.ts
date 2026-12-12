import { describe, expect, it } from "vitest";
import { hhmm, mapContent, mapEvents, mapGallery, mapOpeningHours, mapPoojas, mapSchedule, mapSongs, mapTemple, toL10n } from "@/lib/content/mappers";

describe("toL10n (translated text from the database)", () => {
  it("passes a complete object through", () => {
    expect(toL10n({ en: "A", ta: "அ", hi: "अ" })).toEqual({ en: "A", ta: "அ", hi: "अ" });
  });
  it("falls back to English for a missing language, never blank", () => {
    expect(toL10n({ en: "Only English" })).toEqual({ en: "Only English", ta: "Only English", hi: "Only English" });
  });
  it("falls back to another language when English is missing", () => {
    expect(toL10n({ ta: "தமிழ்" }).en).toBe("தமிழ்");
  });
  it("survives null, arrays, numbers and empty strings", () => {
    for (const bad of [null, undefined, [], 5, "x", { en: 5 }, { en: "  " }]) expect(toL10n(bad)).toEqual({ en: "", ta: "", hi: "" });
  });
});

describe("row mappers", () => {
  it("trims database times to HH:mm", () => {
    expect(hhmm("06:30:00")).toBe("06:30");
    expect(hhmm(null)).toBe("");
  });
  it("groups opening hours by weekday and orders sessions", () => {
    const out = mapOpeningHours([
      { weekday: 1, session_no: 2, open_time: "16:00:00", close_time: "21:00:00" },
      { weekday: 1, session_no: 1, open_time: "06:00:00", close_time: "12:00:00" },
      { weekday: 0, session_no: 1, open_time: "07:00:00", close_time: "11:00:00" },
      { weekday: 9, session_no: 1, open_time: "07:00:00", close_time: "11:00:00" }, // invalid weekday ignored
    ]);
    expect(out.map((d) => d.weekday)).toEqual([0, 1]);
    expect(out[1].sessions).toEqual([{ open: "06:00", close: "12:00" }, { open: "16:00", close: "21:00" }]);
  });
  it("maps the daily schedule, with and without weekday limits", () => {
    const [a, b] = mapSchedule([
      { id: "1", at_time: "06:00:00", title: { en: "Aarti" }, weekdays: null },
      { id: "2", at_time: "18:00:00", title: { en: "Bhajan" }, weekdays: [4] },
    ]);
    expect(a.days).toBeUndefined();
    expect(b.days).toEqual([4]);
    expect(a.time).toBe("06:00");
  });
  it("keeps money as whole paise and null for 'no fixed amount'", () => {
    const [a, b] = mapPoojas([
      { id: "1", name: { en: "A" }, duration_min: 45, offering_paise: 25100, requires_booking: true },
      { id: "2", name: { en: "B" }, duration_min: 10, offering_paise: null, requires_booking: false },
    ]);
    expect(a.offeringPaise).toBe(25100);
    expect(b.offeringPaise).toBeNull();
    expect(b.requiresBooking).toBe(false);
  });
  it("maps events with optional time", () => {
    const [a, b] = mapEvents([{ id: "1", event_date: "2027-01-14", start_time: "09:00:00", title: { en: "E" } }, { id: "2", event_date: "2027-02-01", start_time: null, title: { en: "F" } }]);
    expect(a.time).toBe("09:00");
    expect(b.time).toBeUndefined();
  });
  it("builds photo URLs and drops unknown categories", () => {
    const out = mapGallery(
      [{ id: "1", category: "temple", storage_path: "a/b.jpg", caption: { en: "C" } }, { id: "2", category: "weird", storage_path: "x.jpg" }],
      (p) => `https://x.test/${p}`,
    );
    expect(out).toHaveLength(1);
    expect(out[0].imageUrl).toBe("https://x.test/a/b.jpg");
  });
  it("only keeps known song languages", () => {
    expect(mapSongs([{ id: "1", title: { en: "S" }, kind: "aarti", languages: ["ta", "xx", "hi"] }])[0].languages).toEqual(["ta", "hi"]);
  });
  it("maps temple settings, including the verified flags", () => {
    const t = mapTemple({ name: { en: "Temple" }, city: "Vellore", phone: "+91 90000 00000", verified_timings: true, map_query: "q" }, "launch");
    expect(t.mode).toBe("launch");
    expect(t.address.city).toBe("Vellore");
    expect(t.verified).toEqual({ timings: true, address: false, contact: false, history: false });
    expect(t.contact.phone).toBe("+91 90000 00000");
    expect(t.address.country).toBe("India");
  });
  it("mapContent copes with completely empty tables", () => {
    const c = mapContent({ openingHours: [], daily: [], poojas: [], events: [], announcements: [], gallery: [], songs: [], donationCategories: [] }, () => undefined);
    for (const v of Object.values(c)) expect(v).toEqual([]);
  });
});
