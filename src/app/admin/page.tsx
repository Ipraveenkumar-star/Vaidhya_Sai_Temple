import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ROLE_LABELS, sectionsFor } from "@/lib/auth/permissions";
import { getStaffState } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

async function countRows(table: string, filter?: [string, string]): Promise<number | null> {
  const supabase = await createUserClient();
  if (!supabase) return null;
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  if (filter) query = query.eq(filter[0], filter[1]);
  const { count, error } = await query;
  return error ? null : count;
}

export default async function AdminDashboard() {
  const state = await getStaffState();
  if (state.status === "anonymous" || state.status === "not-configured") redirect("/admin/login");

  if (state.status === "no-access") {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <h1 className="font-display text-2xl font-semibold text-maroon">No staff access</h1>
        <p className="mt-3">{state.email} is signed in, but is not an active staff member. Please ask a super admin to add you.</p>
        <form action={logoutAction} className="mt-6"><button className="rounded-full border border-maroon px-5 py-2 font-semibold text-maroon hover:bg-ivory">Sign out</button></form>
      </main>
    );
  }

  const { staff } = state;
  const sections = sectionsFor(staff.role);
  const canBookings = sections.some((s) => s.key === "bookings");
  const canEnquiries = sections.some((s) => s.key === "enquiries");

  const [pending, newEnquiries, events] = await Promise.all([
    canBookings ? countRows("bookings", ["status", "pending"]) : Promise.resolve(null),
    canEnquiries ? countRows("contact_enquiries", ["status", "new"]) : Promise.resolve(null),
    countRows("events"),
  ]);
  const show = (n: number | null) => (n === null ? "–" : String(n));

  const stats = [
    ...(canBookings ? [{ label: "Pending booking requests", value: show(pending) }] : []),
    ...(canEnquiries ? [{ label: "New enquiries", value: show(newEnquiries) }] : []),
    { label: "Events (visible to you)", value: show(events) },
  ];

  return (
    <>
      <header className="border-b border-gold/60 bg-ivory">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <p className="font-display text-lg font-semibold text-maroon">Temple staff area</p>
          <div className="flex items-center gap-4 text-sm">
            <span>{staff.name} · <strong>{ROLE_LABELS[staff.role]}</strong></span>
            <form action={logoutAction}><button className="rounded-full border border-maroon px-4 py-1.5 font-semibold text-maroon hover:bg-cream">Sign out</button></form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-display text-3xl font-semibold text-maroon">Welcome, {staff.name}</h1>
        <p className="mt-1 text-ink-soft">You are signed in as {staff.email}. You can open only the sections your role allows.</p>

        <h2 className="mt-8 font-display text-xl font-semibold text-maroon">At a glance</h2>
        <ul className="mt-3 grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <li key={s.label} className="rounded-xl border border-gold/50 bg-ivory p-5">
              <p className="text-3xl font-semibold text-maroon">{s.value}</p>
              <p className="text-sm text-ink-soft">{s.label}</p>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 font-display text-xl font-semibold text-maroon">Your sections</h2>
        <ul className="mt-3 grid gap-4 md:grid-cols-2">
          {sections.map((s) => (
            <li key={s.key} className="rounded-xl border border-gold/50 bg-ivory p-5">
              <h3 className="font-display text-lg font-semibold text-maroon">{s.label}</h3>
              <p className="text-ink-soft">{s.description}</p>
              <p className="mt-2 inline-block rounded-full bg-cream px-3 py-1 text-xs text-ink-soft">Coming in Phase {s.phase}</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
