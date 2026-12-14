import { describe, expect, it } from "vitest";
import { bookingErrorKey, decisionErrorText } from "@/lib/booking/errors";
import { maskPhone, normalizePhone, whatsappDigits } from "@/lib/booking/phone";
import { parseBookingForm, parseLookupForm } from "@/lib/booking/schema";
import { groupBookable, placesLeft } from "@/lib/booking/slots";
import { whatsappLink, whatsappMessage } from "@/lib/booking/whatsapp";

const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
const SLOT = "aaaaaaaa-0000-4000-8000-000000000001";
const good = { slotId: SLOT, name: "Ravi Kumar", phone: "98765 43210", email: "", note: "", understand: "on", language: "ta", idempotencyKey: "abcdef1234567890abcdef" };

describe("phone numbers", () => {
  it("normalises the common Indian ways of writing a mobile number", () => {
    for (const s of ["9876543210", "98765 43210", "98765-43210", "09876543210", "919876543210", "+919876543210", "+91 98765 43210", "0091 98765 43210", "(+91) 98765-43210"]) {
      expect(normalizePhone(s), s).toBe("+919876543210");
    }
  });
  it("accepts other countries with a plus sign", () => {
    expect(normalizePhone("+1 415 555 2671")).toBe("+14155552671");
    expect(normalizePhone("+44 7911 123456")).toBe("+447911123456");
  });
  it("rejects numbers that are not valid", () => {
    for (const s of ["", "abc", "12345", "5876543210", "+915876543210", "98765432101234", "+0123456789", "98765 4321", "++919876543210", "9876543210x", "+91 98765 4321012345"]) {
      expect(normalizePhone(s), s).toBeNull();
    }
  });
  it("output always satisfies the database pattern", () => {
    for (const s of ["9876543210", "+14155552671"]) expect(normalizePhone(s)).toMatch(/^\+?[0-9]{8,15}$/);
  });
  it("masks and formats", () => {
    expect(maskPhone("+919876543210")).toBe("•••• 3210");
    expect(whatsappDigits("+919876543210")).toBe("919876543210");
  });
});

describe("booking form validation", () => {
  it("accepts a good request and cleans it", () => {
    const r = parseBookingForm(form({ ...good, name: "  Ravi   Kumar ", email: "RAVI@Example.COM" }));
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.value.name).toBe("Ravi Kumar"); expect(r.value.phone).toBe("+919876543210"); expect(r.value.email).toBe("ravi@example.com"); expect(r.value.note).toBeNull(); }
  });
  it("reports every problem with a translation key", () => {
    const r = parseBookingForm(form({ ...good, slotId: "nope", name: "A", phone: "123", email: "bad", note: "x".repeat(501), understand: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual({ slot: "slotRequired", name: "nameInvalid", phone: "phoneInvalid", email: "emailInvalid", note: "noteLong", consent: "consentRequired" });
  });
  it("requires the 'I understand' box", () => {
    const { understand: _u, ...rest } = good; void _u;
    expect(parseBookingForm(form(rest)).ok).toBe(false);
  });
  it("accepts Tamil and Hindi names", () => {
    expect(parseBookingForm(form({ ...good, name: "இராமன் குமார்" })).ok).toBe(true);
    expect(parseBookingForm(form({ ...good, name: "रवि कुमार" })).ok).toBe(true);
  });
  it("rejects control characters and bad technical fields", () => {
    expect(parseBookingForm(form({ ...good, name: "Ra\u0000vi" })).ok).toBe(false);
    const k = parseBookingForm(form({ ...good, idempotencyKey: "short" })); expect(!k.ok && k.bad).toBe("key");
    const l = parseBookingForm(form({ ...good, language: "fr" })); expect(!l.ok && l.bad).toBe("language");
  });
  it("allows a multi-line note", () => {
    expect(parseBookingForm(form({ ...good, note: "Line one\nLine two" })).ok).toBe(true);
  });
});

describe("status lookup validation", () => {
  it("accepts a reference in any case and spacing", () => {
    const r = parseLookupForm(form({ reference: " sai-1a2b3c4d ", phone: "9876543210" }));
    expect(r.ok && r.reference).toBe("SAI-1A2B3C4D");
    expect(r.ok && r.phone).toBe("+919876543210");
  });
  it("rejects malformed references and phones", () => {
    expect(parseLookupForm(form({ reference: "SAI-ZZZZZZZZ", phone: "9876543210" }))).toEqual({ ok: false, error: "referenceInvalid" });
    expect(parseLookupForm(form({ reference: "SAI-1A2B3C4D", phone: "1" }))).toEqual({ ok: false, error: "phoneInvalid" });
  });
});

describe("error mapping", () => {
  it("maps each database message to a friendly key", () => {
    const cases: [string, string][] = [["slot_full", "slotFull"], ["slot_closed", "slotClosed"], ["pooja_unavailable", "slotClosed"], ["slot_too_far", "slotClosed"], ["slot_in_past", "slotPast"], ["duplicate_request", "duplicate"], ["too_many_pending", "tooManyPending"], ["not_cancellable", "cannotCancel"], ["booking_not_found", "notFound"], ["weird", "generic"]];
    for (const [m, k] of cases) expect(bookingErrorKey(`ERROR: ${m}`)).toBe(k);
    expect(bookingErrorKey(undefined)).toBe("generic");
  });
  it("explains staff decision errors", () => {
    expect(decisionErrorText("invalid_transition")).toMatch(/not allowed/);
    expect(decisionErrorText("forbidden")).toMatch(/role/);
  });
});

describe("slot grouping", () => {
  const poojas = [{ id: "p1", name: "Abhishekam", description: "", durationMin: 45, offering: "₹251" }, { id: "p2", name: "Empty", description: "", durationMin: 10, offering: null }];
  const slots = [
    { id: "s3", pooja_type_id: "p1", slot_date: "2026-12-20", start_time: "08:00:00", capacity: 5, booked_count: 5 },   // full
    { id: "s2", pooja_type_id: "p1", slot_date: "2026-12-18", start_time: "08:00:00", capacity: 5, booked_count: 4 },
    { id: "s1", pooja_type_id: "p1", slot_date: "2026-12-14", start_time: "07:30:00", capacity: 3, booked_count: 0 },
    { id: "s0", pooja_type_id: "p1", slot_date: "2026-12-01", start_time: "07:30:00", capacity: 3, booked_count: 0 },   // past
  ];
  it("drops full and past slots, sorts by date, counts places", () => {
    const out = groupBookable(poojas, slots, "2026-12-12", "en");
    expect(out).toHaveLength(1);
    expect(out[0].slots.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(out[0].slots.map((s) => s.left)).toEqual([3, 1]);
    expect(out[0].slots[0].label).toContain("14");
  });
  it("hides poojas with no open slot", () => {
    expect(groupBookable(poojas, [], "2026-12-12", "en")).toEqual([]);
  });
  it("never reports negative places", () => {
    expect(placesLeft({ capacity: 2, booked_count: 5 })).toBe(0);
  });
  it("includes today's slots", () => {
    expect(groupBookable(poojas, [{ ...slots[2], slot_date: "2026-12-12" }], "2026-12-12", "en")[0].slots).toHaveLength(1);
  });
});

describe("whatsapp message for staff", () => {
  const p = { reference: "SAI-1A2B3C4D", pooja: "Abhishekam", when: "17 Dec 2026, 8:00 am", status: "confirmed" as const };
  it("is written in the devotee's language", () => {
    expect(whatsappMessage("en", p)).toContain("CONFIRMED");
    expect(whatsappMessage("ta", p)).toMatch(/[\u0B80-\u0BFF]/);
    expect(whatsappMessage("hi", p)).toMatch(/[\u0900-\u097F]/);
    for (const l of ["en", "ta", "hi"] as const) expect(whatsappMessage(l, p)).toContain("SAI-1A2B3C4D");
  });
  it("adds the temple's note and builds a safe link", () => {
    const msg = whatsappMessage("en", { ...p, note: "Please arrive 15 minutes early" });
    expect(msg).toContain("Please arrive 15 minutes early");
    const link = whatsappLink("+919876543210", msg);
    expect(link.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(link).not.toContain(" ");
    expect(link).not.toContain("+");
  });
});

import { MAX_BULK_SLOTS, addDays, planSlotDates } from "@/lib/booking/slotplan";
import { allowedDecisions, countByStatus, sortBookings, type AdminBooking } from "@/lib/booking/admin";

describe("planning slots in bulk", () => {
  const base = { from: "2026-12-14", to: "2026-12-31", weekdays: [4], time: "08:00", capacity: 5, today: "2026-12-12" };
  it("finds every Thursday in the range", () => {
    const p = planSlotDates(base);
    expect(p).toEqual({ ok: true, dates: ["2026-12-17", "2026-12-24", "2026-12-31"] });
  });
  it("handles several weekdays and a single day", () => {
    const multi = planSlotDates({ ...base, weekdays: [0, 4] });
    expect(multi.ok && multi.dates).toEqual(["2026-12-17", "2026-12-20", "2026-12-24", "2026-12-27", "2026-12-31"]);
    expect(planSlotDates({ ...base, from: "2026-12-17", to: "2026-12-17" })).toEqual({ ok: true, dates: ["2026-12-17"] });
  });
  it("crosses month and year ends correctly", () => {
    const p = planSlotDates({ ...base, from: "2026-12-30", to: "2027-01-05", weekdays: [0, 1, 2, 3, 4, 5, 6] });
    expect(p.ok && p.dates).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05"]);
  });
  it("refuses bad input with a plain message", () => {
    const err = (o: Partial<typeof base>) => { const p = planSlotDates({ ...base, ...o }); return p.ok ? "" : p.error; };
    expect(err({ from: "2026-12-10" })).toMatch(/past/);
    expect(err({ from: "2026-02-30" })).toMatch(/real/);
    expect(err({ to: "2026-12-13" })).toMatch(/before/);
    expect(err({ weekdays: [] })).toMatch(/day of the week/);
    expect(err({ time: "8am" })).toMatch(/24-hour/);
    expect(err({ capacity: 0 })).toMatch(/1 to 500/);
    expect(err({ capacity: 2.5 })).toMatch(/whole number/);
    expect(err({ to: "2027-06-01" })).toMatch(/120 days/);
    expect(err({ from: "2026-12-14", to: "2026-12-16", weekdays: [6] })).toMatch(/No dates match/);
  });
  it("the widest possible plan stays within the 120-day window and the size cap", () => {
    const p = planSlotDates({ ...base, from: "2026-12-12", to: "2027-04-11", weekdays: [0, 1, 2, 3, 4, 5, 6] });
    expect(p.ok && p.dates.length).toBe(121);
    expect(121).toBeLessThanOrEqual(MAX_BULK_SLOTS);
    expect(planSlotDates({ ...base, from: "2026-12-12", to: "2027-04-12" }).ok).toBe(false); // one day beyond the window
  });
  it("adds days across months", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("staff booking helpers", () => {
  const mk = (id: string, status: AdminBooking["status"], date: string): AdminBooking => ({ id, reference: id, name: "N", phone: "+919800000000", email: null, note: null, language: "en", status, createdAt: "", decidedAt: null, decisionNote: null, slotId: id, slotDate: date, startTime: "08:00", pooja: { en: "P", ta: "P", hi: "P" } });
  it("puts pending first (soonest date first), then others newest date first", () => {
    const sorted = sortBookings([mk("c", "confirmed", "2026-12-30"), mk("p2", "pending", "2026-12-20"), mk("r", "rejected", "2026-12-01"), mk("p1", "pending", "2026-12-15"), mk("c2", "confirmed", "2026-12-10")]);
    expect(sorted.map((b) => b.id)).toEqual(["p1", "p2", "c", "c2", "r"]);
  });
  it("counts by status", () => {
    expect(countByStatus([mk("a", "pending", ""), mk("b", "pending", ""), mk("c", "completed", "")])).toEqual({ pending: 2, confirmed: 0, rejected: 0, cancelled: 0, completed: 1 });
  });
  it("offers only the decisions the database allows", () => {
    expect(allowedDecisions("pending")).toEqual(["confirmed", "rejected", "cancelled"]);
    expect(allowedDecisions("confirmed")).toEqual(["cancelled", "completed"]);
    for (const s of ["rejected", "cancelled", "completed"] as const) expect(allowedDecisions(s)).toEqual([]);
  });
});
