/** Turns a database error into a sentence a non-technical person can act on. Technical detail goes to the server log. */
export function friendlyError(error: { code?: string; message?: string; details?: string | null }): string {
  const msg = error.message ?? "";
  if (msg.includes("only_super_admin_can_approve")) return "Only a super admin can approve a translation.";
  if (msg.includes("only_super_admin_can_withdraw_approval")) return "Only a super admin can withdraw an approval. Editing the text will send that language back to draft instead.";
  if (error.code === "42501" || /row-level security|permission denied/i.test(msg)) return "Your role is not allowed to do that.";
  if (error.code === "23505") return "Something with the same code, date or name already exists. Please change it and try again.";
  if (error.code === "23503") return "This item is still used by something else (for example bookings), so it cannot be deleted. Unpublish it instead.";
  if (error.code === "23514") return "The database rejected a value as invalid. Please check the dates, times and amounts.";
  return "Could not save. Please try again, and tell the website administrator if it keeps happening.";
}

export function staffError(message: string): string {
  if (message.includes("cannot_remove_last_super_admin")) return "There must always be at least one active super admin, so this change was not made.";
  if (/row-level security|permission denied/i.test(message)) return "Your role is not allowed to do that.";
  return "Could not complete that. Please try again.";
}
