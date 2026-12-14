"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { planSlotDates } from "@/lib/booking/slotplan";
import { requireSection } from "@/lib/auth/staff";
import { friendlyError } from "@/lib/admin/errors";
import { createUserClient } from "@/lib/supabase/server";
import { getIstNow } from "@/lib/time/ist";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const back = (q: string) => redirect(`/admin/slots?${q}`);
const msg = (m: string) => `error=${encodeURIComponent(m)}`;
const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

function refresh() {
  revalidatePath("/admin/slots");
  revalidatePath("/[locale]/book", "page");
}

export async function createSlots(form: FormData): Promise<void> {
  await requireSection("slots");
  const poojaId = str(form, "pooja");
  if (!UUID.test(poojaId)) back(msg("Choose a pooja."));
  const weekdays = form.getAll("weekdays").filter((x): x is string => typeof x === "string" && /^[0-6]$/.test(x)).map(Number);
  const plan = planSlotDates({
    from: str(form, "from"), to: str(form, "to") || str(form, "from"), weekdays, time: str(form, "time"),
    capacity: Number(str(form, "capacity")), today: getIstNow().date,
  });
  if (!plan.ok) back(msg(plan.error));
  if (!plan.ok) return;

  const supabase = await createUserClient();
  if (!supabase) back(msg("The database is not connected."));
  if (!supabase) return;
  const rows = plan.dates.map((slot_date) => ({ pooja_type_id: poojaId, slot_date, start_time: str(form, "time"), capacity: Number(str(form, "capacity")), is_open: true }));
  // Dates that already exist are skipped, never changed.
  const { data, error } = await supabase.from("availability_slots").upsert(rows, { onConflict: "pooja_type_id,slot_date,start_time", ignoreDuplicates: true }).select("id");
  if (error) {
    console.error(`[admin] creating slots failed: ${error.code ?? ""} ${error.message}`);
    back(msg(friendlyError(error)));
  }
  const created = data?.length ?? 0;
  refresh();
  back(`created=${created}&skipped=${rows.length - created}`);
}

export async function updateSlot(slotId: string, form: FormData): Promise<void> {
  await requireSection("slots");
  if (!UUID.test(slotId)) back(msg("Invalid slot."));
  const capacity = Number(str(form, "capacity"));
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > 1000) back(msg("Places must be a whole number from 0 to 1000."));
  const supabase = await createUserClient();
  if (!supabase) back(msg("The database is not connected."));
  if (!supabase) return;
  const { data, error } = await supabase.from("availability_slots").update({ capacity, is_open: form.get("is_open") === "on" }).eq("id", slotId).select("id");
  if (error) {
    console.error(`[admin] updating slot failed: ${error.code ?? ""} ${error.message}`);
    back(msg(error.code === "23514" ? "That is fewer places than the requests already holding places. Decline or cancel some requests first, or choose a larger number." : friendlyError(error)));
  }
  if (!data?.length) back(msg("Your role is not allowed to change slots."));
  refresh();
  back("saved=1");
}

export async function deleteSlot(slotId: string): Promise<void> {
  await requireSection("slots");
  if (!UUID.test(slotId)) back(msg("Invalid slot."));
  const supabase = await createUserClient();
  if (!supabase) back(msg("The database is not connected."));
  if (!supabase) return;
  const { data, error } = await supabase.from("availability_slots").delete().eq("id", slotId).select("id");
  if (error) {
    console.error(`[admin] deleting slot failed: ${error.code ?? ""} ${error.message}`);
    back(msg(error.code === "23503" ? "This date has booking requests, so it cannot be deleted. Close it instead (untick “Open”)." : friendlyError(error)));
  }
  if (!data?.length) back(msg("Your role is not allowed to delete slots."));
  refresh();
  back("deleted=1");
}
