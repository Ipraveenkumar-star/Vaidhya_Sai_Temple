import type { Role } from "@/lib/auth/permissions";
import type { Field } from "./fields";

export interface Resource {
  /** URL key: /admin/content/<key> */
  key: string;
  table: string;
  label: string;
  singular: string;
  description: string;
  /** Roles allowed to view/edit. The DATABASE enforces the same list. */
  roles: Role[];
  fields: Field[];
  /** Columns that hold {ta,en,hi} text (these get review states). */
  translated: string[];
  /** Has an is_published switch. */
  publishable: boolean;
  /** One row only, always row id 1. */
  singleton?: boolean;
  orderBy: { column: string; ascending: boolean };
  /** Cross-field checks that need several values together. */
  validate?: (values: Record<string, unknown>) => Record<string, string>;
  /** Shown under the title in lists. */
  summary: (row: Record<string, unknown>) => string;
  /** Which public pages show this content (for the "view on website" hint). */
  publicPath?: string;
}

const WEEKDAYS = [
  { value: "0", label: "Sunday" }, { value: "1", label: "Monday" }, { value: "2", label: "Tuesday" }, { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" }, { value: "5", label: "Friday" }, { value: "6", label: "Saturday" },
];
const dayName = (n: unknown) => WEEKDAYS.find((d) => d.value === String(n))?.label ?? "";
const hhmm = (t: unknown) => (typeof t === "string" ? t.slice(0, 5) : "");
const S = (v: unknown) => (typeof v === "string" ? v : "");
const published = { name: "is_published", label: "Published (visible on the website)", type: "bool" } as const;

const STAFF_CONTENT: Role[] = ["super_admin", "editor"];

export const RESOURCES: Resource[] = [
  {
    key: "settings", table: "temple_settings", label: "Temple details", singular: "temple details",
    description: "Name, address, phone, map and the “verified by temple” flags.",
    roles: STAFF_CONTENT, translated: ["name", "tagline", "address_line"], publishable: false, singleton: true,
    orderBy: { column: "id", ascending: true }, publicPath: "/",
    fields: [
      { name: "name", label: "Temple name", type: "l10n", required: true, maxLength: 200 },
      { name: "tagline", label: "Welcome line", type: "l10n", maxLength: 300 },
      { name: "address_line", label: "Street / landmark", type: "l10n", maxLength: 300 },
      { name: "city", label: "City / area", type: "text", maxLength: 100 },
      { name: "state", label: "State", type: "text", maxLength: 100 },
      { name: "postcode", label: "PIN code", type: "text", maxLength: 6, help: "6 digits, or leave empty." },
      { name: "phone", label: "Phone", type: "text", maxLength: 20, help: "Example: +91 98765 43210. Leave empty if not confirmed." },
      { name: "email", label: "E-mail", type: "text", maxLength: 200 },
      { name: "whatsapp", label: "WhatsApp number", type: "text", maxLength: 20 },
      { name: "map_query", label: "Map search text or coordinates", type: "text", maxLength: 300, help: "A place name, or exact coordinates such as 12.9716,79.1587." },
      { name: "coordinates_verified", label: "Map pin confirmed by the temple", type: "bool" },
      { name: "verified_timings", label: "Timings confirmed by the temple", type: "bool" },
      { name: "verified_address", label: "Address confirmed by the temple", type: "bool" },
      { name: "verified_contact", label: "Contact details confirmed by the temple", type: "bool" },
      { name: "verified_history", label: "History confirmed by the temple", type: "bool" },
    ],
    summary: (r) => [S(r.city), S(r.state)].filter(Boolean).join(", "),
  },
  {
    key: "pages", table: "pages", label: "Pages", singular: "page",
    description: "Longer texts such as the temple's history.",
    roles: STAFF_CONTENT, translated: ["title", "body"], publishable: true, orderBy: { column: "slug", ascending: true },
    fields: [
      { name: "slug", label: "Page code", type: "slug", required: true, help: "Short code, for example about-story. Cannot be changed later by the website." },
      { name: "title", label: "Title", type: "l10n", required: true, maxLength: 200 },
      { name: "body", label: "Text", type: "l10n-area", maxLength: 8000 },
      published,
    ],
    summary: (r) => S(r.slug),
  },
  {
    key: "announcements", table: "announcements", label: "Announcements", singular: "announcement",
    description: "Notices shown on the home page.",
    roles: STAFF_CONTENT, translated: ["title", "body"], publishable: true, orderBy: { column: "created_at", ascending: false }, publicPath: "/",
    fields: [
      { name: "title", label: "Headline", type: "l10n", required: true, maxLength: 200 },
      { name: "body", label: "Message", type: "l10n-area", maxLength: 2000 },
      { name: "starts_on", label: "Show from (optional)", type: "date", nullable: true },
      { name: "ends_on", label: "Show until (optional)", type: "date", nullable: true },
      published,
    ],
    validate: (v): Record<string, string> => (v.starts_on && v.ends_on && String(v.ends_on) < String(v.starts_on) ? { ends_on: "“Show until” cannot be before “Show from”." } : {}),
    summary: (r) => [r.starts_on ? `from ${S(r.starts_on)}` : "", r.ends_on ? `until ${S(r.ends_on)}` : ""].filter(Boolean).join(" · "),
  },
  {
    key: "hours", table: "opening_hours", label: "Opening hours", singular: "opening session",
    description: "The weekly timetable of when the temple is open (India time).",
    roles: STAFF_CONTENT, translated: [], publishable: false, orderBy: { column: "weekday", ascending: true }, publicPath: "/darshan",
    fields: [
      { name: "weekday", label: "Day", type: "select", required: true, asNumber: true, options: WEEKDAYS },
      { name: "session_no", label: "Session (1 = morning, 2 = evening, 3 = extra)", type: "select", required: true, asNumber: true, options: [{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }] },
      { name: "open_time", label: "Opens", type: "time", required: true },
      { name: "close_time", label: "Closes", type: "time", required: true },
    ],
    validate: (v): Record<string, string> => (v.open_time && v.close_time && String(v.close_time) <= String(v.open_time) ? { close_time: "Closing time must be after opening time." } : {}),
    summary: (r) => `${dayName(r.weekday)} · session ${S(String(r.session_no))} · ${hhmm(r.open_time)}–${hhmm(r.close_time)}`,
  },
  {
    key: "exceptions", table: "schedule_exceptions", label: "Special days", singular: "special day",
    description: "Festival or holiday days when the temple is closed or has different hours.",
    roles: STAFF_CONTENT, translated: [], publishable: false, orderBy: { column: "on_date", ascending: true }, publicPath: "/darshan",
    fields: [
      { name: "on_date", label: "Date", type: "date", required: true },
      { name: "is_closed", label: "Closed all day", type: "bool" },
      { name: "open_time", label: "Opens (if not closed)", type: "time", nullable: true },
      { name: "close_time", label: "Closes (if not closed)", type: "time", nullable: true },
      { name: "note", label: "Note for visitors", type: "l10n", maxLength: 300 },
    ],
    validate: (v): Record<string, string> => {
      if (v.is_closed) return {};
      if (!v.open_time || !v.close_time) return { open_time: "Enter opening and closing times, or tick “Closed all day”." };
      return String(v.close_time) <= String(v.open_time) ? { close_time: "Closing time must be after opening time." } : {};
    },
    summary: (r) => (r.is_closed ? "Closed" : `${hhmm(r.open_time)}–${hhmm(r.close_time)}`),
  },
  {
    key: "daily-poojas", table: "daily_poojas", label: "Daily pooja timetable", singular: "timetable entry",
    description: "Aarti and pooja times shown on the Daily Pooja page and the home page.",
    roles: STAFF_CONTENT, translated: ["title"], publishable: true, orderBy: { column: "at_time", ascending: true }, publicPath: "/daily-pooja",
    fields: [
      { name: "at_time", label: "Time", type: "time", required: true },
      { name: "title", label: "Name", type: "l10n", required: true, maxLength: 200 },
      { name: "weekdays", label: "Only on these days (leave all unticked for every day)", type: "weekdays" },
      published,
    ],
    summary: (r) => `${hhmm(r.at_time)} · ${Array.isArray(r.weekdays) && r.weekdays.length ? (r.weekdays as number[]).map(dayName).join(", ") : "every day"}`,
  },
  {
    key: "poojas", table: "pooja_types", label: "Poojas and sevas", singular: "pooja",
    description: "What devotees can request, with suggested offerings.",
    roles: ["super_admin", "editor", "booking_manager"], translated: ["name", "description"], publishable: true, orderBy: { column: "created_at", ascending: true }, publicPath: "/poojas",
    fields: [
      { name: "slug", label: "Code", type: "slug", required: true, help: "Short code, for example abhishekam." },
      { name: "name", label: "Name", type: "l10n", required: true, maxLength: 200 },
      { name: "description", label: "Description", type: "l10n-area", maxLength: 1000 },
      { name: "duration_min", label: "Duration (minutes)", type: "number", required: true, min: 1, max: 600 },
      { name: "offering_paise", label: "Suggested offering (₹)", type: "rupees", help: "Leave empty for “no fixed amount”." },
      { name: "requires_booking", label: "Needs an advance request", type: "bool" },
      published,
    ],
    summary: (r) => `${S(r.slug)} · ${r.offering_paise ? "₹" + Number(r.offering_paise) / 100 : "no fixed amount"}`,
  },
  {
    key: "events", table: "events", label: "Events and festivals", singular: "event",
    description: "Festivals, special bhajans and gatherings.",
    roles: STAFF_CONTENT, translated: ["title", "summary", "body"], publishable: true, orderBy: { column: "event_date", ascending: false }, publicPath: "/events",
    fields: [
      { name: "slug", label: "Code", type: "slug", required: true, help: "Short code, for example pongal-2027." },
      { name: "event_date", label: "Date", type: "date", required: true },
      { name: "start_time", label: "Start time (optional)", type: "time", nullable: true },
      { name: "title", label: "Title", type: "l10n", required: true, maxLength: 200 },
      { name: "summary", label: "Short summary", type: "l10n", maxLength: 300 },
      { name: "body", label: "Details", type: "l10n-area", maxLength: 5000 },
      published,
    ],
    summary: (r) => `${S(r.event_date)}${r.start_time ? " · " + hhmm(r.start_time) : ""}`,
  },
  {
    key: "donation-categories", table: "donation_categories", label: "Donation categories", singular: "donation category",
    description: "The “ways to give” shown on the Donate page.",
    roles: ["super_admin", "finance"], translated: ["name", "description"], publishable: true, orderBy: { column: "sort_order", ascending: true }, publicPath: "/donate",
    fields: [
      { name: "slug", label: "Code", type: "slug", required: true },
      { name: "name", label: "Name", type: "l10n", required: true, maxLength: 200 },
      { name: "description", label: "Description", type: "l10n", maxLength: 300 },
      { name: "sort_order", label: "Order (1 = first)", type: "number", required: true, min: 0, max: 1000 },
      published,
    ],
    summary: (r) => `${S(r.slug)} · order ${S(String(r.sort_order))}`,
  },
];

export function getResource(key: string): Resource | undefined {
  return RESOURCES.find((r) => r.key === key);
}
export function resourcesFor(role: Role): Resource[] {
  return RESOURCES.filter((r) => r.roles.includes(role));
}
export const TRANSLATED_RESOURCES = RESOURCES.filter((r) => r.translated.length > 0);

/** First non-empty text of a {ta,en,hi} value, English first. */
export function titleOf(row: Record<string, unknown>, resource: Resource): string {
  const field = resource.fields.find((f) => f.type === "l10n" || f.type === "l10n-area");
  if (field) {
    const v = row[field.name];
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      for (const k of ["en", "ta", "hi"]) if (typeof o[k] === "string" && o[k]) return o[k] as string;
    }
  }
  return resource.summary(row) || resource.singular;
}
