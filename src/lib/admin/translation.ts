import type { Role } from "@/lib/auth/permissions";

export const LANGS = ["en", "ta", "hi"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABELS: Record<Lang, string> = { en: "English", ta: "தமிழ் (Tamil)", hi: "हिन्दी (Hindi)" };

export const STATUSES = ["draft", "reviewed", "temple_approved"] as const;
export type TranslationStatus = (typeof STATUSES)[number];
export const STATUS_LABELS: Record<TranslationStatus, string> = {
  draft: "Draft",
  reviewed: "Reviewed",
  temple_approved: "Temple approved",
};

export function isStatus(v: unknown): v is TranslationStatus {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

/** Reads {"ta":"draft",...} from the database into a complete, safe object. */
export function readStatus(raw: unknown): Record<Lang, TranslationStatus> {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const get = (l: Lang): TranslationStatus => (isStatus(o[l]) ? (o[l] as TranslationStatus) : "draft");
  return { en: get("en"), ta: get("ta"), hi: get("hi") };
}

/**
 * Which review states may this person choose for a language that is currently `current`?
 * Mirrors the database rule (migration 0006) so the screen never offers a choice that would be refused:
 *  - super admin: anything
 *  - everyone else: draft or reviewed; and they can NOT change an approved language
 *    (editing its text sends it back to draft automatically)
 */
export function statusOptions(role: Role, current: TranslationStatus): TranslationStatus[] {
  if (role === "super_admin") return [...STATUSES];
  if (current === "temple_approved") return ["temple_approved"];
  return ["draft", "reviewed"];
}

export function canApprove(role: Role): boolean {
  return role === "super_admin";
}

/** Counts, per language, how many items are in each state. */
export function summarize(items: { status: Record<Lang, TranslationStatus> }[]): Record<Lang, Record<TranslationStatus, number>> {
  const out = {} as Record<Lang, Record<TranslationStatus, number>>;
  for (const l of LANGS) out[l] = { draft: 0, reviewed: 0, temple_approved: 0 };
  for (const it of items) for (const l of LANGS) out[l][it.status[l]]++;
  return out;
}
