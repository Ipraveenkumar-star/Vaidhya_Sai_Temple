import type { Metadata } from "next";
import { isRole } from "@/lib/auth/permissions";
import { requireSection } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { CreateStaffForm, StaffRow } from "./StaffForms";

export const metadata: Metadata = { title: "Staff accounts" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const me = await requireSection("staff");
  const supabase = await createUserClient();
  const service = createServiceClient();

  const { data } = supabase ? await supabase.from("profiles").select("id, full_name, role, is_active").order("full_name") : { data: [] };
  const emails = new Map<string, string>();
  if (service) {
    const { data: users } = await service.auth.admin.listUsers({ page: 1, perPage: 200 });
    users?.users.forEach((u) => emails.set(u.id, u.email ?? ""));
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">Staff accounts</h1>
      <p className="mt-1 max-w-3xl text-ink-soft">Only people listed here can use the staff area. Roles decide what each person can see and change. There must always be at least one active super admin.</p>
      <div className="mt-6"><CreateStaffForm canCreate={!!service} /></div>
      <h2 className="mt-10 font-display text-xl font-semibold text-maroon">Current staff</h2>
      <ul className="mt-3 grid gap-3">
        {(data ?? []).filter((p) => isRole(p.role)).map((p) => (
          <StaffRow key={p.id} id={p.id} name={p.full_name} email={emails.get(p.id) ?? ""} role={p.role} active={p.is_active} isSelf={p.id === me.id} />
        ))}
      </ul>
    </>
  );
}
