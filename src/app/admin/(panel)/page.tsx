import type { Metadata } from "next";
import Link from "next/link";
import { sectionsFor } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

async function countRows(table: string, filter?: [string, string]): Promise<number | null> {
  const supabase = await createUserClient();
  if (!supabase) return null;
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  if (filter) query = query.eq(filter[0], filter[1]);
  const { count, error } = await query;
  return error ? null : count;
}

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  const { denied } = await searchParams;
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
    ...(canBookings ? [{ label: "Pending booking requests", value: show(pending), href: "/admin/bookings?status=pending" }] : []),
    ...(canEnquiries ? [{ label: "New enquiries", value: show(newEnquiries) }] : []),
    { label: "Events (visible to you)", value: show(events) },
  ];

  return (
    <>
      {denied && <p role="alert" className="mb-6 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">Your role does not have access to that section.</p>}
      <h1 className="font-display text-3xl font-semibold text-maroon">Welcome, {staff.name}</h1>
      <p className="mt-1 text-ink-soft">You are signed in as {staff.email}. You can open only the sections your role allows.</p>

      <h2 className="mt-8 font-display text-xl font-semibold text-maroon">At a glance</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <li key={s.label} className="rounded-xl border border-gold/50 bg-ivory p-5">
            <p className="text-3xl font-semibold text-maroon">{s.value}</p>
            <p className="text-sm text-ink-soft">{"href" in s && s.href ? <Link href={s.href} className="underline decoration-gold underline-offset-4">{s.label}</Link> : s.label}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 font-display text-xl font-semibold text-maroon">Your sections</h2>
      <ul className="mt-3 grid gap-4 md:grid-cols-2">
        {sections.map((s) => (
          <li key={s.key} className="rounded-xl border border-gold/50 bg-ivory p-5">
            <h3 className="font-display text-lg font-semibold text-maroon">
              {s.href ? <Link href={s.href} className="underline decoration-gold underline-offset-4 hover:text-maroon-deep">{s.label}</Link> : s.label}
            </h3>
            <p className="text-ink-soft">{s.description}</p>
            {!s.href && <p className="mt-2 inline-block rounded-full bg-cream px-3 py-1 text-xs text-ink-soft">Coming in Phase {s.phase}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
