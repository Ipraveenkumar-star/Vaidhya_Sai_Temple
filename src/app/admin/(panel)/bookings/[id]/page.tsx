import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { STATUS_TEXT, allowedDecisions, attachSlots } from "@/lib/booking/admin";
import { whatsappLink, whatsappMessage } from "@/lib/booking/whatsapp";
import { requireSection } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/time/ist";
import { decideBooking } from "../actions";

export const metadata: Metadata = { title: "Booking request" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const stamp = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const BUTTON: Record<string, { label: string; style: string }> = {
  confirmed: { label: "Confirm this request", style: "bg-maroon text-ivory hover:bg-maroon-deep" },
  rejected: { label: "Decline", style: "border border-maroon text-maroon hover:bg-cream" },
  cancelled: { label: "Cancel", style: "border border-maroon text-maroon hover:bg-cream" },
  completed: { label: "Mark as completed", style: "bg-maroon text-ivory hover:bg-maroon-deep" },
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> };

export default async function BookingDetail({ params, searchParams }: Props) {
  await requireSection("bookings");
  const { id } = await params;
  const { done, error } = await searchParams;
  if (!UUID.test(id)) notFound();

  const supabase = await createUserClient();
  if (!supabase) notFound();
  const { data: row } = await supabase.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!row) notFound();
  const [b] = await attachSlots(supabase, [row as Record<string, unknown>]);

  const { data: history } = await supabase.from("booking_status_history").select("id, from_status, to_status, changed_by, note, created_at").eq("booking_id", id).order("created_at", { ascending: true });
  const { data: people } = await supabase.from("profiles").select("id, full_name");
  const names = new Map((people ?? []).map((p) => [p.id, p.full_name]));

  const decisions = allowedDecisions(b.status);
  const whenEn = b.slotDate ? `${formatDate(b.slotDate, b.language)}, ${formatTime(b.startTime, b.language)}` : "";
  const message = whatsappMessage(b.language, { reference: b.reference, pooja: b.pooja[b.language], when: whenEn, status: b.status, note: b.decisionNote });

  return (
    <>
      <p className="text-sm"><Link href="/admin/bookings" className="underline underline-offset-4">← All booking requests</Link></p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-wide text-maroon">{b.reference}</h1>
      <p className="mt-1"><span className="rounded-full border border-maroon px-3 py-1 text-sm font-semibold text-maroon">{STATUS_TEXT[b.status]}</span></p>

      {done && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Saved: this request is now <strong>{STATUS_TEXT[done as keyof typeof STATUS_TEXT] ?? done}</strong>.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{error}</p>}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section aria-labelledby="who" className="rounded-xl border border-gold/50 bg-ivory p-5">
          <h2 id="who" className="font-display text-lg font-semibold text-maroon">Devotee</h2>
          <dl className="mt-2 grid gap-1 text-sm">
            <div><dt className="inline font-medium">Name: </dt><dd className="inline">{b.name}</dd></div>
            <div><dt className="inline font-medium">Phone: </dt><dd className="inline"><a className="underline" href={`tel:${b.phone}`}>{b.phone}</a></dd></div>
            {b.email && <div><dt className="inline font-medium">E-mail: </dt><dd className="inline"><a className="underline" href={`mailto:${b.email}`}>{b.email}</a></dd></div>}
            <div><dt className="inline font-medium">Language: </dt><dd className="inline">{{ en: "English", ta: "Tamil", hi: "Hindi" }[b.language]}</dd></div>
            {b.note && <div><dt className="font-medium">Their message:</dt><dd className="mt-1 whitespace-pre-line rounded bg-cream p-2">{b.note}</dd></div>}
          </dl>
          <p className="mt-3 flex flex-wrap gap-3 text-sm">
            <a href={whatsappLink(b.phone, message)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-maroon px-4 py-1.5 font-semibold text-maroon hover:bg-cream">Message on WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>
            <a href={`tel:${b.phone}`} className="rounded-full border border-maroon px-4 py-1.5 font-semibold text-maroon hover:bg-cream">Call</a>
          </p>
          <p className="mt-2 text-xs text-ink-soft">The WhatsApp message is written in the devotee&apos;s language, with their reference and the current status. You press Send yourself.</p>
        </section>

        <section aria-labelledby="what" className="rounded-xl border border-gold/50 bg-ivory p-5">
          <h2 id="what" className="font-display text-lg font-semibold text-maroon">Request</h2>
          <dl className="mt-2 grid gap-1 text-sm">
            <div><dt className="inline font-medium">Pooja: </dt><dd className="inline">{b.pooja.en}</dd></div>
            <div><dt className="inline font-medium">Date and time: </dt><dd className="inline">{b.slotDate ? `${formatDate(b.slotDate, "en")}, ${formatTime(b.startTime, "en")}` : "unavailable"}</dd></div>
            <div><dt className="inline font-medium">Requested: </dt><dd className="inline">{stamp.format(new Date(b.createdAt))}</dd></div>
            {b.decidedAt && <div><dt className="inline font-medium">Last decision: </dt><dd className="inline">{stamp.format(new Date(b.decidedAt))}</dd></div>}
            {b.decisionNote && <div><dt className="inline font-medium">Message shown to devotee: </dt><dd className="inline">{b.decisionNote}</dd></div>}
          </dl>
        </section>
      </div>

      <section aria-labelledby="decide" className="mt-8 rounded-xl border-2 border-gold bg-cream p-5">
        <h2 id="decide" className="font-display text-xl font-semibold text-maroon">Decision</h2>
        {decisions.length === 0 ? (
          <p className="mt-2 text-ink-soft">This request is {STATUS_TEXT[b.status].toLowerCase()} and cannot be changed.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-soft">The message below is shown to the devotee when they check their request (optional). Declining or cancelling gives the place back.</p>
            <form className="mt-3 grid gap-3">
              <div>
                <label htmlFor="note" className="font-medium">Message to the devotee (optional)</label>
                <textarea id="note" name="note" rows={3} maxLength={500} className="mt-1 w-full rounded-lg border border-gold bg-white px-3 py-2" />
              </div>
              <div className="flex flex-wrap gap-3">
                {decisions.map((d) => (
                  <button key={d} formAction={decideBooking.bind(null, b.id, d)} className={`rounded-full px-6 py-2.5 font-semibold ${BUTTON[d].style}`}>{BUTTON[d].label}</button>
                ))}
              </div>
            </form>
          </>
        )}
      </section>

      <section aria-labelledby="hist" className="mt-8">
        <h2 id="hist" className="font-display text-xl font-semibold text-maroon">History</h2>
        <ol className="mt-3 grid gap-2">
          {(history ?? []).map((h) => (
            <li key={h.id} className="rounded-lg border border-gold/40 bg-ivory px-4 py-2 text-sm">
              <strong>{h.from_status ? `${STATUS_TEXT[h.from_status as keyof typeof STATUS_TEXT]} → ` : ""}{STATUS_TEXT[h.to_status as keyof typeof STATUS_TEXT]}</strong>
              {" · "}{stamp.format(new Date(h.created_at))}{" · "}{h.changed_by ? names.get(h.changed_by) ?? "Former staff member" : "Devotee / website"}
              {h.note ? ` · “${h.note}”` : ""}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
