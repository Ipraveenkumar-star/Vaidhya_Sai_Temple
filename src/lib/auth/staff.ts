import "server-only";
<<<<<<< HEAD
import { createUserClient } from "@/lib/supabase/server";
import { isRole, type Role } from "./permissions";
=======
import { cache } from "react";
import { redirect } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";
import { canAccess, isRole, type Role } from "./permissions";
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)

export interface Staff {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export type StaffState =
  | { status: "not-configured" }
  | { status: "anonymous" }
  | { status: "no-access"; email: string }
  | { status: "staff"; staff: Staff };

/**
 * Who is logged in, and are they ACTIVE staff? Uses getUser(), which asks the Supabase Auth
 * server to verify the login every time (a forged cookie is rejected). The role then comes
 * from the profiles table, never from anything the browser sends.
 */
<<<<<<< HEAD
export async function getStaffState(): Promise<StaffState> {
=======
export const getStaffState = cache(async (): Promise<StaffState> => {
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
  const supabase = await createUserClient();
  if (!supabase) return { status: "not-configured" };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "anonymous" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active || !isRole(profile.role)) {
    return { status: "no-access", email: user.email ?? "" };
  }
  return { status: "staff", staff: { id: user.id, email: user.email ?? "", name: profile.full_name, role: profile.role } };
<<<<<<< HEAD
=======
});

/** For admin pages: returns the staff member, or sends everyone else to the sign-in page. */
export async function requireStaff(): Promise<Staff> {
  const state = await getStaffState();
  if (state.status === "staff") return state.staff;
  redirect("/admin/login");
}

/** Like requireStaff, but also checks the person's role may open this section. */
export async function requireSection(key: string): Promise<Staff> {
  const staff = await requireStaff();
  if (!canAccess(staff.role, key)) redirect("/admin?denied=1");
  return staff;
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
}
