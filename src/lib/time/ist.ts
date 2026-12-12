/** All temple times are India Standard Time (Asia/Kolkata), whatever the server's own timezone is. */
export const TEMPLE_TZ = "Asia/Kolkata";

export interface IstNow {
  /** 0 = Sunday … 6 = Saturday, in India */
  weekday: number;
  /** "YYYY-MM-DD" in India */
  date: string;
  /** "HH:mm" 24-hour in India */
  time: string;
}

export function getIstNow(now: Date = new Date()): IstNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TEMPLE_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hour = get("hour") === "24" ? "00" : get("hour");
  return {
    weekday: weekdays.indexOf(get("weekday")),
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${hour}:${get("minute")}`,
  };
}

/** Format an ISO date "YYYY-MM-DD" for a locale, without any timezone shifting. */
export function formatDate(isoDate: string, locale: "ta" | "en" | "hi"): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const intlLocale = { ta: "ta-IN", en: "en-IN", hi: "hi-IN" }[locale];
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "18:30" -> "6:30 PM" style, in the locale's own digits/words. */
export function formatTime(hhmm: string, locale: "ta" | "en" | "hi"): string {
  const [h, m] = hhmm.split(":").map(Number);
  const intlLocale = { ta: "ta-IN", en: "en-IN", hi: "hi-IN" }[locale];
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(Date.UTC(2000, 0, 1, h, m)));
}

const INTL = { ta: "ta-IN", en: "en-IN", hi: "hi-IN" } as const;

/** Weekday name (0 = Sunday) in the visitor's language. */
export function weekdayName(weekday: number, locale: "ta" | "en" | "hi"): string {
  // 6 Dec 2026 is a Sunday
  return new Intl.DateTimeFormat(INTL[locale], { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 11, 6 + weekday)));
}

/** Money is stored in paise (integer). Shows e.g. ₹251. */
export function formatRupees(paise: number, locale: "ta" | "en" | "hi"): string {
  return new Intl.NumberFormat(INTL[locale], { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);
}
