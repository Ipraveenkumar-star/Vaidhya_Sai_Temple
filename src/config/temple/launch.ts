import type { SiteContent, TempleDetails } from "./types";

/**
 * ============================================================
 *  LAUNCH DETAILS — THIS IS THE FILE YOU FILL IN WITH REAL DATA
 * ============================================================
 * Used only when NEXT_PUBLIC_SITE_MODE=launch (see README).
 *
 * How to fill it:
 *  1. Get each detail from temple management IN WRITING.
 *  2. Type it below, replacing the empty "" text. Do the 3 languages (en / ta / hi).
 *  3. Only after management confirms a group is correct, change its flag in
 *     `verified` from false to true. While false, the website shows
 *     "Please confirm with the temple".
 *  4. Leave anything unknown as "" — the website simply hides empty phone/e-mail/social links.
 *
 * Never invent details. Never type bank accounts, UPI IDs or passwords here:
 * this file is public code. Payment secrets go in .env.local only.
 */
export const launchTemple: TempleDetails = {
  mode: "launch",
  name: {
    en: "Shirdi Chenguttai Vaidhiya Saaye Temple", // ← confirm exact spelling
    ta: "", // ← official Tamil name
    hi: "", // ← official Hindi name
  },
  tagline: { en: "", ta: "", hi: "" },
  address: {
    line1: { en: "", ta: "", hi: "" }, // ← street / landmark lines
    city: "Katpadi, Vellore",
    state: "Tamil Nadu",
    postcode: "632007", // ← confirm
    country: "India",
  },
  contact: {
    phone: "", // ← e.g. "+91 98765 43210"
    email: "",
    whatsapp: "",
  },
  social: { facebook: "", instagram: "", youtube: "" },
  map: {
    query: "", // ← exact "latitude,longitude" or the Google Maps place name
    coordinatesVerified: false,
  },
  verified: { timings: false, address: false, contact: false, history: false },
};

/**
 * Launch-mode schedule, events, announcements and gallery will come from the
 * database (admin dashboard) from Phase 3–4 onward. Until then they are empty,
 * and the website says "details coming soon" instead of showing fake data.
 */
export const launchContent: SiteContent = {
  openingHours: [],
  poojas: [],
  songs: [],
  donationCategories: [],
  schedule: [],
  events: [],
  announcements: [],
  gallery: [],
};
