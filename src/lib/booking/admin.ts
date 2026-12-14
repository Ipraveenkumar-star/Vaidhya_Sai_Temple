import type { SupabaseClient } from "@supabase/supabase-js";
import { toL10n } from "@/lib/content/mappers";

export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";
export const BOOKING_STATUSES: BookingStatus[] = ["pending", "confirmed", "rejected", "cancelled", "completed"];
export const STATUS_TEXT: Record<BookingStatus, string> = { pending: "Pending", confirmed: "Confirmed", rejected: "Declined", cancelled: "Cancelled", completed: "Completed" };

export interface AdminBooking {
  id: string; reference: string; name: string; phone: string; email: string | null; note: string | null;
  language: "ta" | "en" | "hi"; status: BookingStatus; createdAt: string; decidedAt: string | null; decisionNote: string | null;
  slotId: string; slotDate: string; startTime: string; pooja: { en: string; ta: string; hi: string };
}

const chunks = <T,>(list: T[], n: number): T[][] => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const uniq = <T,>(list: T[]) => [...new Set(list)];
type Row = Record<string, unknown>;

/** Joins bookings with their slot and pooja (two small extra queries, no database views needed). */
export async function attachSlots(supabase: SupabaseClient, rows: Row[]): Promise<AdminBooking[]> {
  const slotIds = uniq(rows.map((r) => String(r.slot_id)));
  const slots: Row[] = [];
  for (const ids of chunks(slotIds, 80)) {
    const { data } = await supabase.from("availability_slots").select("id, pooja_type_id, slot_date, start_time").in("id", ids);
    slots.push(...((data ?? []) as Row[]));
  }
  const poojaIds = uniq(slots.map((s) => String(s.pooja_type_id)));
  const poojas: Row[] = [];
  for (const ids of chunks(poojaIds, 80)) {
    const { data } = await supabase.from("pooja_types").select("id, name").in("id", ids);
    poojas.push(...((data ?? []) as Row[]));
  }
  const slotById = new Map(slots.map((s) => [String(s.id), s]));
  const poojaById = new Map(poojas.map((p) => [String(p.id), p]));

  return rows.map((r) => {
    const slot = slotById.get(String(r.slot_id));
    const pooja = slot ? poojaById.get(String(slot.pooja_type_id)) : undefined;
    return {
      id: String(r.id), reference: String(r.reference), name: String(r.devotee_name), phone: String(r.phone),
      email: (r.email as string | null) ?? null, note: (r.note as string | null) ?? null,
      language: (["ta", "en", "hi"].includes(String(r.language)) ? r.language : "en") as AdminBooking["language"],
      status: r.status as BookingStatus, createdAt: String(r.created_at), decidedAt: (r.decided_at as string | null) ?? null,
      decisionNote: (r.decision_note as string | null) ?? null, slotId: String(r.slot_id),
      slotDate: slot ? String(slot.slot_date) : "", startTime: slot ? String(slot.start_time).slice(0, 5) : "",
      pooja: toL10n(pooja?.name),
    };
  });
}

/** Pending first (soonest date first), then everything else (latest date first). */
export function sortBookings(list: AdminBooking[]): AdminBooking[] {
  return [...list].sort((a, b) => {
    const ap = a.status === "pending" ? 0 : 1, bp = b.status === "pending" ? 0 : 1;
    if (ap !== bp) return ap - bp;
    const ak = a.slotDate + a.startTime, bk = b.slotDate + b.startTime;
    return ap === 0 ? ak.localeCompare(bk) : bk.localeCompare(ak);
  });
}

export function countByStatus(list: { status: BookingStatus }[]): Record<BookingStatus, number> {
  const out: Record<BookingStatus, number> = { pending: 0, confirmed: 0, rejected: 0, cancelled: 0, completed: 0 };
  for (const b of list) out[b.status]++;
  return out;
}

/** Which decisions staff may make from a status. Mirrors the database function decide_booking. */
export function allowedDecisions(status: BookingStatus): Exclude<BookingStatus, "pending">[] {
  if (status === "pending") return ["confirmed", "rejected", "cancelled"];
  if (status === "confirmed") return ["cancelled", "completed"];
  return [];
}
