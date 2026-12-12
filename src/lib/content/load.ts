import { cache } from "react";
import { demoContent } from "@/config/temple/demo-content";
import { getContent, getSiteMode, getTemple } from "@/config/temple";
import type { SiteContent, TempleDetails } from "@/config/temple";
import { galleryUrl } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
<<<<<<< HEAD
=======
import { readStatus } from "@/lib/admin/translation";
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
import { mapContent, mapTemple } from "./mappers";

export interface SiteData {
  temple: TempleDetails;
  content: SiteContent;
  source: "database" | "built-in";
<<<<<<< HEAD
=======
  /** Per language: is EVERY published translated text "temple approved"? Drives the public notice. */
  approved: Record<"ta" | "en" | "hi", boolean>;
}

const NOT_APPROVED = { ta: false, en: false, hi: false } as const;

/** A language counts as approved only if there is content and every row of it is temple_approved. */
function approvalOf(rowSets: (Record<string, unknown> | null)[][]): SiteData["approved"] {
  const rows = rowSets.flat().filter((r): r is Record<string, unknown> => r !== null);
  const ok = (lang: "ta" | "en" | "hi") => rows.length > 0 && rows.every((r) => readStatus(r.i18n_status)[lang] === "temple_approved");
  return { ta: ok("ta"), en: ok("en"), hi: ok("hi") };
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
}

/**
 * Everything the public pages show. Reads the database (as an anonymous visitor, so only
 * PUBLISHED rows come back). If Supabase is not set up, or cannot be reached, it falls back to
 * the built-in content in src/config/temple so the website never shows an error page.
 * `cache` means one read per page request, however many components ask.
 */
export const loadSiteData = cache(async (): Promise<SiteData> => {
<<<<<<< HEAD
  const builtIn: SiteData = { temple: getTemple(), content: getContent(), source: "built-in" };
=======
  const builtIn: SiteData = { temple: getTemple(), content: getContent(), source: "built-in", approved: { ...NOT_APPROVED } };
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
  const db = createPublicClient();
  if (!db) return builtIn;

  try {
    const [settings, hours, daily, poojas, events, announcements, gallery, songs, categories] = await Promise.all([
      db.from("temple_settings").select("*").eq("id", 1).maybeSingle(),
      db.from("opening_hours").select("*").order("weekday").order("session_no"),
      db.from("daily_poojas").select("*").order("at_time"),
      db.from("pooja_types").select("*").order("created_at"),
      db.from("events").select("*").order("event_date"),
      db.from("announcements").select("*").order("created_at", { ascending: false }),
      db.from("gallery_assets").select("*").order("sort_order"),
      db.from("songs").select("*").order("created_at"),
      db.from("donation_categories").select("*").order("sort_order"),
    ]);

    const failed = [settings, hours, daily, poojas, events, announcements, gallery, songs, categories].find((r) => r.error);
    if (failed?.error) throw new Error(failed.error.message);

    const mode = getSiteMode();
    const content = mapContent(
      {
        openingHours: hours.data ?? [], daily: daily.data ?? [], poojas: poojas.data ?? [], events: events.data ?? [],
        announcements: announcements.data ?? [], gallery: gallery.data ?? [], songs: songs.data ?? [],
        donationCategories: categories.data ?? [],
      },
      galleryUrl,
    );
    // Demo only: keep the labelled placeholder photos until real photos are uploaded.
    if (mode === "demo" && content.gallery.length === 0) content.gallery = demoContent.gallery;

    return {
      temple: settings.data ? mapTemple(settings.data, mode) : builtIn.temple,
      content,
      source: "database",
<<<<<<< HEAD
=======
      approved: approvalOf([[settings.data ?? null], daily.data ?? [], poojas.data ?? [], events.data ?? [], announcements.data ?? [], categories.data ?? []]),
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
    };
  } catch (error) {
    console.error("[content] Could not read the database; showing built-in content instead.", error instanceof Error ? error.message : error);
    return builtIn;
  }
});
