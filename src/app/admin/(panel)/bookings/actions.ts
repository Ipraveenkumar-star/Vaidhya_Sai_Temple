"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { decisionErrorText } from "@/lib/booking/errors";
import { requireSection } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECISIONS = ["confirmed", "rejected", "cancelled", "completed"] as const;

/**
 * Staff decision on a booking request. The database function decide_booking re-checks the person's
 * role and that the change is allowed, and gives the place back when a request is declined or cancelled.
 */
export async function decideBooking(bookingId: string, newStatus: string, form: FormData): Promise<void> {
  await requireSection("bookings");
  const back = `/admin/bookings/${bookingId}`;
  if (!UUID.test(bookingId) || !(DECISIONS as readonly string[]).includes(newStatus)) redirect("/admin/bookings");

  const noteRaw = form.get("note");
  const note = typeof noteRaw === "string" ? noteRaw.trim() : "";
  if (note.length > 500) redirect(`${back}?error=${encodeURIComponent("Please keep the message under 500 characters.")}`);

  const supabase = await createUserClient();
  if (!supabase) redirect(back);
  const { error } = await supabase.rpc("decide_booking", { p_booking_id: bookingId, p_new_status: newStatus, p_note: note || null });
  if (error) {
    console.error(`[admin] decide_booking failed: ${error.code ?? ""} ${error.message}`);
    redirect(`${back}?error=${encodeURIComponent(decisionErrorText(error.message))}`);
  }
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  redirect(`${back}?done=${newStatus}`);
}
