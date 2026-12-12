/** Public page routes (after the language) and the translation key of their title in messages/*.json -> "Nav". */
export const PAGES = {
  about: "about",
  darshan: "darshan",
  "daily-pooja": "dailyPooja",
  poojas: "poojas",
  book: "book",
  events: "events",
  donate: "donate",
  gallery: "gallery",
  bhajans: "bhajans",
  contact: "contact",
  policies: "policies",
} as const;

export type PageSlug = keyof typeof PAGES;
export const pageSlugs = Object.keys(PAGES) as PageSlug[];

export function isPageSlug(value: string): value is PageSlug {
  return Object.prototype.hasOwnProperty.call(PAGES, value);
}

/** Links shown in the main navigation bar (donate/book are buttons, not repeated here). */
export const MAIN_NAV: PageSlug[] = ["about", "darshan", "daily-pooja", "poojas", "events", "gallery", "bhajans", "contact"];
