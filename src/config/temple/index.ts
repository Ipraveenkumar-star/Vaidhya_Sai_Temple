import { demoContent, demoTemple } from "./demo";
import { launchContent, launchTemple } from "./launch";
import type { SiteContent, SiteMode, TempleDetails } from "./types";

export type {
  AnnouncementItem, DonationCategory, EventItem, GalleryItem, L10n, OpeningHours, PoojaType,
  ScheduleItem, SiteContent, SiteMode, Song, TempleDetails,
} from "./types";

/** "demo" unless NEXT_PUBLIC_SITE_MODE is exactly "launch". */
export function getSiteMode(): SiteMode {
  return process.env.NEXT_PUBLIC_SITE_MODE === "launch" ? "launch" : "demo";
}

export function getTemple(): TempleDetails {
  return getSiteMode() === "launch" ? launchTemple : demoTemple;
}

export function getContent(): SiteContent {
  return getSiteMode() === "launch" ? launchContent : demoContent;
}
