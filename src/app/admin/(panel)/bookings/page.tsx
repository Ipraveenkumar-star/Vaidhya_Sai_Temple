import type { Metadata } from "next";
import Link from "next/link";
import { BOOKING_STATUSES, STATUS_TEXT, attachSlots, countByStatus, sortBookings, type BookingStatus } from "@/lib/booking/admin";
import { requireSection } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/time/ist";

export const metadata: Metadata = { title: "Pooja bookings" };
export const dynamic = "force-dynamic";

const BADGE: Record<BookingStatus, string> = {
  pending: "border-gold bg-gold-soft/40 text-gold-text", confirmed: "border-maroon bg-maroon text-ivory",
  rejected: "border-ink-soft/50 bg-white text-ink-soft", cancelled: "border-ink-soft/50 bg-white text-ink-soft", completed: "border-maroon bg-white text-maroon",
};
const created = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireSection("bookings");
  const { status } = await searchParams;
  const filter = (BOOKING_STATUSES as string[]).includes(status ?? "") ? (status as BookingStatus) : null;

  const supabase = await createUserClient();
  const { data, error } = supabase ? await supabase.from("bookings").select("*").order("created_at", { ascending: false }).limit(300) : { data: [], error: null };
  const all = supabase ? await attachSlots(supabase, (data ?? []) as Record<string, unknown>[]) : [];
  const counts = countByStatus(all);
  const shown = sortBookings(all).filter((b) => (filter ? b.status === filter : true));

  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">Pooja bookings</h1>
      <p className="mt-1 max-w-3xl text-ink-soft">Requests from devotees. A request holds a place until you confirm or decline it. Declining or cancelling gives the place back.</p>
      {error && <p role="alert" className="mt-4 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">Could not load bookings.</p>}

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        <Link href="/admin/bookings" aria-current={!filter ? "page" : undefined} className={"rounded-full border px-4 py-1.5 text-sm font-semibold " + (!filter ? "border-maroon bg-maroon text-ivory" : "border-maroon text-maroon hover:bg-cream")}>All ({all.length})</Link>
        {BOOKING_STATUSES.map((s) => (
          <Link key={s} href={`/admin/bookings?status=${s}`} aria-current={filter === s ? "page" : undefined} className={"rounded-full border px-4 py-1.5 text-sm font-semibold " + (filter === s ? "border-maroon bg-maroon text-ivory" : "border-maroon text-maroon hover:bg-cream")}>{STATUS_TEXT[s]} ({counts[s]})</Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="mt-6 rounded-xl bg-cream p-6 text-ink-soft">{all.length === 0 ? "No booking requests yet." : "Nothing in this view."}</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {shown.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-ivory p-4">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-maroon">
                  <Link href={`/admin/bookings/${b.id}`} className="underline decoration-gold underline-offset-4 hover:text-maroon-deep">{b.reference}</Link>
                  <span className="ml-3 text-base font-normal text-ink">{b.name}</span>
                </p>
                <p className="text-sm text-ink-soft">
                  {b.pooja.en} · {b.slotDate ? `${formatDate(b.slotDate, "en")}, ${formatTime(b.startTime, "en")}` : "date unavailable"} · requested {created.format(new Date(b.createdAt))}
                </p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${BADGE[b.status]}`}>{STATUS_TEXT[b.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
