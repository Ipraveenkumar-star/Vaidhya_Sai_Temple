import { createPublicClient } from "@/lib/supabase/public";
import { getIstNow } from "@/lib/time/ist";
import type { SlotRow } from "./slots";

/**
 * Open, upcoming slots as an anonymous visitor sees them (the database already hides closed and past ones).
 * Returns [] if the database is not configured or cannot be read.
 */
export async function loadOpenSlots(): Promise<SlotRow[]> {
  const db = createPublicClient();
  if (!db) return [];
  const today = getIstNow().date;
  const { data, error } = await db
    .from("availability_slots")
    .select("id, pooja_type_id, slot_date, start_time, capacity, booked_count")
    .eq("is_open", true) // belt and braces: the database already hides closed dates from visitors
    .gte("slot_date", today)
    .order("slot_date")
    .order("start_time");
  if (error) {
    console.error(`[booking] could not read slots: ${error.message}`);
    return [];
  }
  return (data ?? []) as SlotRow[];
}
