import type { Locale } from "@/i18n/routing";

/** Text that exists in all three languages. */
export type L10n = Record<Locale, string>;

export type SiteMode = "demo" | "launch";

export interface TempleDetails {
  mode: SiteMode;
  /** Temple name in each language. */
  name: L10n;
  /** Short welcome line shown on the home page. */
  tagline: L10n;
  /** Postal address lines. Empty string = not supplied yet. */
  address: { line1: L10n; city: string; state: string; postcode: string; country: string };
  /** Contact details. Empty string = not supplied -> hidden on the website. */
  contact: { phone: string; email: string; whatsapp: string };
  /** Social links. Empty string = hidden. */
  social: { facebook: string; instagram: string; youtube: string };
  /**
   * Map settings. `query` is what Google Maps searches for. Replace it with the exact
   * coordinates ("12.9716,79.1587") or the temple's Google Maps place name once the
   * temple confirms the entrance pin.
   */
  map: { query: string; coordinatesVerified: boolean };
  /** Management sign-off flags. Anything `false` is shown as "confirm with temple". */
  verified: { timings: boolean; address: boolean; contact: boolean; history: boolean };
}

export interface ScheduleItem {
  id: string;
  /** 24-hour time in India time, "HH:mm" */
  time: string;
  title: L10n;
  /** Which weekdays (0 = Sunday … 6 = Saturday). Omit = every day. */
  days?: number[];
}

export interface EventItem {
  id: string;
  /** ISO date "YYYY-MM-DD" (India time) */
  date: string;
  /** Optional start time "HH:mm" */
  time?: string;
  title: L10n;
  summary: L10n;
}

export interface AnnouncementItem {
  id: string;
  title: L10n;
  body: L10n;
}

export interface GalleryItem {
  id: string;
  category: "temple" | "pooja" | "events" | "festivals";
  caption: L10n;
  /** Public URL of the photo. Missing = show a placeholder tile. */
  imageUrl?: string;
  /** Description for screen readers. */
  alt?: L10n;
}

/** One opening session, India time, "HH:mm". */
export interface OpeningHours {
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  sessions: { open: string; close: string }[];
}

export interface PoojaType {
  id: string;
  name: L10n;
  description: L10n;
  durationMin: number;
  /** Suggested offering in paise (₹1 = 100 paise). null = no fixed amount. */
  offeringPaise: number | null;
  requiresBooking: boolean;
}

export interface Song {
  id: string;
  title: L10n;
  kind: "aarti" | "bhajan";
  languages: Locale[];
}

export interface DonationCategory {
  id: string;
  name: L10n;
  description: L10n;
}

export interface SiteContent {
  openingHours: OpeningHours[];
  poojas: PoojaType[];
  songs: Song[];
  donationCategories: DonationCategory[];
  schedule: ScheduleItem[];
  events: EventItem[];
  announcements: AnnouncementItem[];
  gallery: GalleryItem[];
}
