"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { staffError } from "@/lib/admin/errors";
import { generateTempPassword } from "@/lib/admin/password";
import { ROLES } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export interface StaffActionState {
  error?: string;
  ok?: string;
  /** Shown ONCE on screen. Never stored or e-mailed. */
  credentials?: { name: string; email: string; password: string };
}

async function requireSuperAdmin() {
  const staff = await requireStaff();
  if (staff.role !== "super_admin") redirect("/admin?denied=1");
  return staff;
}

const createSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().min(2).max(100),
  role: z.enum(ROLES),
});

export async function createStaff(_prev: StaffActionState, form: FormData): Promise<StaffActionState> {
  await requireSuperAdmin();
  const parsed = createSchema.safeParse({ email: form.get("email"), name: form.get("name"), role: form.get("role") });
  if (!parsed.success) return { error: "Enter a valid e-mail, a name (at least 2 letters) and choose a role." };

  const service = createServiceClient();
  const supabase = await createUserClient();
  if (!service || !supabase) return { error: "Creating staff needs the secret key (SUPABASE_SECRET_KEY) in .env.local." };

  const password = generateTempPassword();
  const created = await service.auth.admin.createUser({ email: parsed.data.email, password, email_confirm: true, user_metadata: { full_name: parsed.data.name } });
  if (created.error || !created.data.user) {
    console.error(`[staff] could not create login: ${created.error?.message}`);
    return { error: /already|registered|exists/i.test(created.error?.message ?? "") ? "That e-mail already has a login. Ask the person to sign in, or use a different e-mail." : "Could not create the login." };
  }

  // The profile is added as the SUPER ADMIN (not the server), so the activity log records who did it.
  const profile = await supabase.from("profiles").insert({ id: created.data.user.id, full_name: parsed.data.name, role: parsed.data.role });
  if (profile.error) {
    console.error(`[staff] profile insert failed: ${profile.error.message}`);
    await service.auth.admin.deleteUser(created.data.user.id); // undo, so no half-made account remains
    return { error: staffError(profile.error.message) };
  }
  revalidatePath("/admin/staff");
  return { ok: `Staff account created for ${parsed.data.name}.`, credentials: { name: parsed.data.name, email: parsed.data.email, password } };
}

const updateSchema = z.object({ role: z.enum(ROLES), active: z.boolean() });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateStaff(profileId: string, _prev: StaffActionState, form: FormData): Promise<StaffActionState> {
  await requireSuperAdmin();
  const parsed = updateSchema.safeParse({ role: form.get("role"), active: form.get("active") === "on" });
  if (!parsed.success || !UUID.test(profileId)) return { error: "Invalid request." };
  const supabase = await createUserClient();
  if (!supabase) return { error: "The database is not connected." };
  const r = await supabase.from("profiles").update({ role: parsed.data.role, is_active: parsed.data.active }).eq("id", profileId).select("id");
  if (r.error) { console.error(`[staff] update failed: ${r.error.message}`); return { error: staffError(r.error.message) }; }
  if (!r.data?.length) return { error: "Your role is not allowed to do that." };
  revalidatePath("/admin/staff");
  return { ok: "Saved." };
}

export async function resetStaffPassword(profileId: string, name: string, email: string): Promise<StaffActionState> {
  await requireSuperAdmin();
  if (!UUID.test(profileId)) return { error: "Invalid request." };
  const service = createServiceClient();
  if (!service) return { error: "Needs the secret key (SUPABASE_SECRET_KEY) in .env.local." };
  const password = generateTempPassword();
  const r = await service.auth.admin.updateUserById(profileId, { password });
  if (r.error) { console.error(`[staff] password reset failed: ${r.error.message}`); return { error: "Could not reset the password." }; }
  return { ok: `New temporary password set for ${name}.`, credentials: { name, email, password } };
}
