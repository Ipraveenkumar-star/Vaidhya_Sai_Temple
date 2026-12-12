"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export interface PasswordState { error?: string; ok?: boolean }

const schema = z.object({
  current: z.string().min(1).max(200),
  next: z.string().min(12, "The new password must be at least 12 characters.").max(72, "The new password is too long (72 characters at most)."),
  confirm: z.string(),
});

export async function changePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const staff = await requireStaff();
  const parsed = schema.safeParse({ current: form.get("current"), next: form.get("next"), confirm: form.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please fill in all three boxes." };
  const { current, next, confirm } = parsed.data;
  if (next !== confirm) return { error: "The two new passwords do not match." };
  if (next === current) return { error: "Choose a password different from your current one." };

  const supabase = await createUserClient();
  if (!supabase) return { error: "The database is not connected." };

  const service = createServiceClient();
  if (service) {
    const { data: allowed } = await service.rpc("record_rate_limit", { p_key: `pw:${staff.id}`, p_window_seconds: 900, p_max: 5 });
    if (allowed === false) return { error: "Too many attempts. Please wait 15 minutes." };
  }

  // Prove it is really them: the current password must be right.
  const check = await supabase.auth.signInWithPassword({ email: staff.email, password: current });
  if (check.error) return { error: "Your current password is not correct." };
  const update = await supabase.auth.updateUser({ password: next });
  if (update.error) { console.error(`[account] password change failed: ${update.error.message}`); return { error: "Could not change the password. It may be too weak; try a longer one." }; }
  return { ok: true };
}
