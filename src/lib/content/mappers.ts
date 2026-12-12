import type {
  AnnouncementItem, DonationCategory, EventItem, GalleryItem, L10n, OpeningHours, PoojaType,
  ScheduleItem, SiteContent, SiteMode, Song, TempleDetails,
} from "@/config/temple";

/**
 * Pure functions: turn rows from the database into the shapes the pages already use.
 * No network calls here, so they are easy to test.
 */

/** Turns {"en": "...", "ta": "..."} into a complete {ta, en, hi}. A missing language falls back to another one, never to blank. */
export function toL10n(raw: unknown): L10n {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string).trim() : "");
  const fallback = str("en") || str("ta") || str("hi");
  return { en: str("en") || fallback, ta: str("ta") || fallback, hi: str("hi") || fallback };
}

/** "06:30:00" -> "06:30" */
export const hhmm = (t: unknown): string => (typeof t === "string" ? t.slice(0, 5) : "");

const text = (v: unknown): string => (typeof v === "string" ? v : "");
const bool = (v: unknown): boolean => v === true;

type Row = Record<string, unknown>;

export function mapTemple(row: Row, mode: SiteMode): TempleDetails {
  return {
    mode,
    name: toL10n(row.name),
    tagline: toL10n(row.tagline),
    address: {
      line1: toL10n(row.address_line),
      city: text(row.city),
      state: text(row.state),
      postcode: text(row.postcode),
      country: text(row.country) || "India",
    },
    contact: { phone: text(row.phone), email: text(row.email), whatsapp: text(row.whatsapp) },
    social: { facebook: "", instagram: "", youtube: "" },
    map: { query: text(row.map_query), coordinatesVerified: bool(row.coordinates_verified) },
    verified: {
      timings: bool(row.verified_timings),
      address: bool(row.verified_address),
      contact: bool(row.verified_contact),
      history: bool(row.verified_history),
    },
  };
}

export function mapOpeningHours(rows: Row[]): OpeningHours[] {
  const byDay = new Map<number, { no: number; open: string; close: string }[]>();
  for (const r of rows) {
    const day = Number(r.weekday);
    if (!Number.isInteger(day) || day < 0 || day > 6) continue;
    const list = byDay.get(day) ?? [];
    list.push({ no: Number(r.session_no), open: hhmm(r.open_time), close: hhmm(r.close_time) });
    byDay.set(day, list);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a - b)
    .map(([weekday, list]) => ({
      weekday,
      sessions: list.sort((a, b) => a.no - b.no).map(({ open, close }) => ({ open, close })),
    }));
}

export function mapSchedule(rows: Row[]): ScheduleItem[] {
  return rows.map((r) => ({
    id: text(r.id),
    time: hhmm(r.at_time),
    title: toL10n(r.title),
    ...(Array.isArray(r.weekdays) && r.weekdays.length ? { days: (r.weekdays as number[]).map(Number) } : {}),
  }));
}

export function mapPoojas(rows: Row[]): PoojaType[] {
  return rows.map((r) => ({
    id: text(r.id),
    name: toL10n(r.name),
    description: toL10n(r.description),
    durationMin: Number(r.duration_min) || 0,
    offeringPaise: r.offering_paise === null || r.offering_paise === undefined ? null : Number(r.offering_paise),
    requiresBooking: bool(r.requires_booking),
  }));
}

export function mapEvents(rows: Row[]): EventItem[] {
  return rows.map((r) => ({
    id: text(r.id),
    date: text(r.event_date),
    ...(r.start_time ? { time: hhmm(r.start_time) } : {}),
    title: toL10n(r.title),
    summary: toL10n(r.summary),
  }));
}

export function mapAnnouncements(rows: Row[]): AnnouncementItem[] {
  return rows.map((r) => ({ id: text(r.id), title: toL10n(r.title), body: toL10n(r.body) }));
}

const GALLERY_CATEGORIES = ["temple", "pooja", "events", "festivals"] as const;

export function mapGallery(rows: Row[], toUrl: (path: string) => string | undefined): GalleryItem[] {
  return rows
    .filter((r) => (GALLERY_CATEGORIES as readonly string[]).includes(text(r.category)))
    .map((r) => ({
      id: text(r.id),
      category: text(r.category) as GalleryItem["category"],
      caption: toL10n(r.caption),
      alt: toL10n(r.alt_text),
      imageUrl: toUrl(text(r.storage_path)),
    }));
}

export function mapSongs(rows: Row[]): Song[] {
  return rows.map((r) => ({
    id: text(r.id),
    title: toL10n(r.title),
    kind: r.kind === "aarti" ? "aarti" : "bhajan",
    languages: (Array.isArray(r.languages) ? r.languages : []).filter((l): l is "ta" | "en" | "hi" => l === "ta" || l === "en" || l === "hi"),
  }));
}

export function mapDonationCategories(rows: Row[]): DonationCategory[] {
  return rows.map((r) => ({ id: text(r.id), name: toL10n(r.name), description: toL10n(r.description) }));
}

export type DbRows = {
  openingHours: Row[]; daily: Row[]; poojas: Row[]; events: Row[]; announcements: Row[];
  gallery: Row[]; songs: Row[]; donationCategories: Row[];
};

export function mapContent(rows: DbRows, toUrl: (path: string) => string | undefined): SiteContent {
  return {
    openingHours: mapOpeningHours(rows.openingHours),
    schedule: mapSchedule(rows.daily),
    poojas: mapPoojas(rows.poojas),
    events: mapEvents(rows.events),
    announcements: mapAnnouncements(rows.announcements),
    gallery: mapGallery(rows.gallery, toUrl),
    songs: mapSongs(rows.songs),
    donationCategories: mapDonationCategories(rows.donationCategories),
  };
}
