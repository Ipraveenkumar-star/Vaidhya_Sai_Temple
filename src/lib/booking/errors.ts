/** Maps a database error from the booking functions to a translation key (Booking.errors.<key>). */
export function bookingErrorKey(message: string | undefined): string {
  const m = message ?? "";
  if (m.includes("slot_full")) return "slotFull";
  if (m.includes("slot_closed") || m.includes("pooja_unavailable") || m.includes("slot_too_far") || m.includes("slot_not_found")) return "slotClosed";
  if (m.includes("slot_in_past")) return "slotPast";
  if (m.includes("duplicate_request")) return "duplicate";
  if (m.includes("too_many_pending")) return "tooManyPending";
  if (m.includes("not_cancellable")) return "cannotCancel";
  if (m.includes("booking_not_found")) return "notFound";
  return "generic";
}

/** Staff-facing (English) explanation of a failed decision. */
export function decisionErrorText(message: string | undefined): string {
  const m = message ?? "";
  if (m.includes("invalid_transition")) return "That change is not allowed from the request's current status.";
  if (m.includes("forbidden")) return "Your role is not allowed to decide booking requests.";
  if (m.includes("booking_not_found")) return "That request no longer exists.";
  return "Could not save the decision. Please try again.";
}
