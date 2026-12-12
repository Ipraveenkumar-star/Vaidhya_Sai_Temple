import { describe, expect, it } from "vitest";
import { formatDate, formatTime, getIstNow } from "@/lib/time/ist";

describe("India time helper", () => {
  it("rolls over to the next day in India while UTC is still the previous day", () => {
    // 20:00 UTC on Sat 5 Dec 2026 = 01:30 IST on Sun 6 Dec 2026
    const r = getIstNow(new Date("2026-12-05T20:00:00Z"));
    expect(r).toEqual({ weekday: 0, date: "2026-12-06", time: "01:30" });
  });
  it("handles midnight as 00:xx, not 24:xx", () => {
    const r = getIstNow(new Date("2026-12-05T18:35:00Z")); // 00:05 IST
    expect(r.time).toBe("00:05");
    expect(r.date).toBe("2026-12-06");
  });
  it("identifies Thursday", () => {
    expect(getIstNow(new Date("2026-12-10T06:00:00Z")).weekday).toBe(4);
  });
  it("formats dates without shifting the day", () => {
    expect(formatDate("2026-12-17", "en")).toContain("17");
    expect(formatDate("2026-12-17", "en")).toContain("2026");
  });
  it("formats times in all three languages", () => {
    expect(formatTime("18:30", "en").toLowerCase()).toMatch(/6:30\s?pm/);
    expect(formatTime("18:30", "ta")).toBeTruthy();
    expect(formatTime("18:30", "hi")).toBeTruthy();
  });
});

import { formatRupees, weekdayName } from "@/lib/time/ist";

describe("weekday names and money", () => {
  it("names weekdays in each language (0 = Sunday)", () => {
    expect(weekdayName(0, "en")).toBe("Sunday");
    expect(weekdayName(4, "en")).toBe("Thursday");
    expect(weekdayName(4, "ta")).toMatch(/[\u0B80-\u0BFF]/);
    expect(weekdayName(4, "hi")).toMatch(/[\u0900-\u097F]/);
  });
  it("formats paise as rupees without float errors", () => {
    expect(formatRupees(25100, "en")).toContain("251");
    expect(formatRupees(25100, "en")).not.toContain(".");
    expect(formatRupees(25150, "en")).toContain("251.50");
    expect(formatRupees(5100, "en")).toContain("₹");
  });
});
