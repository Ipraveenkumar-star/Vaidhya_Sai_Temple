import type { Metadata } from "next";
import Link from "next/link";
import { addDays } from "@/lib/booking/slotplan";
import { requireSection } from "@/lib/auth/staff";
import { toL10n } from "@/lib/content/mappers";
import { createUserClient } from "@/lib/supabase/server";
import { formatDate, formatTime, getIstNow } from "@/lib/time/ist";
import { createSlots, deleteSlot, updateSlot } from "./actions";

export const metadata: Metadata = { title: "Booking slots" };
export const dynamic = "force-dynamic";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const field = "mt-1 w-full rounded-lg border border-gold bg-white px-3 py-2";

type Props = { searchParams: Promise<{ pooja?: string; past?: string; confirm?: string; created?: string; skipped?: string; saved?: string; deleted?: string; error?: string }> };

export default async function SlotsPage({ searchParams }: Props) {
  await requireSection("slots");
  const q = await searchParams;
  const today = getIstNow().date;
  const supabase = await createUserClient();

  const { data: poojaRows } = supabase ? await supabase.from("pooja_types").select("id, name, requires_booking").order("created_at") : { data: [] };
  const poojas = (poojaRows ?? []).map((p) => ({ id: String(p.id), name: toL10n(p.name).en, requiresBooking: p.requires_booking === true }));
  const poojaFilter = poojas.some((p) => p.id === q.pooja) ? q.pooja! : null;

  let query = supabase?.from("availability_slots").select("id, pooja_type_id, slot_date, start_time, capacity, booked_count, is_open").order("slot_date").order("start_time").limit(400);
  if (query) query = q.past ? query.gte("slot_date", addDays(today, -60)).lt("slot_date", today) : query.gte("slot_date", today);
  if (query && poojaFilter) query = query.eq("pooja_type_id", poojaFilter);
  const { data: slots } = query ? await query : { data: [] };
  const poojaName = new Map(poojas.map((p) => [p.id, p.name]));

  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">Booking slots</h1>
      <p className="mt-1 max-w-3xl text-ink-soft">A slot is a date and time for one pooja, with a number of places. Devotees can request only open slots that still have places, up to 120 days ahead.</p>

      {q.created && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Created {q.created} slot(s){Number(q.skipped) > 0 ? `; ${q.skipped} already existed and were left unchanged` : ""}.</p>}
      {q.saved && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Saved.</p>}
      {q.deleted && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Deleted.</p>}
      {q.error && <p role="alert" className="mt-4 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{q.error}</p>}

      <section aria-labelledby="add" className="mt-8 rounded-xl border border-gold/50 bg-ivory p-5">
        <h2 id="add" className="font-display text-xl font-semibold text-maroon">Open new dates</h2>
        <form action={createSlots} className="mt-3 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pooja" className="font-medium">Pooja</label>
              <select id="pooja" name="pooja" required className={field}>
                {poojas.map((p) => <option key={p.id} value={p.id}>{p.name}{p.requiresBooking ? "" : " (no advance request)"}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label htmlFor="time" className="font-medium">Time</label><input id="time" name="time" type="time" required defaultValue="08:00" className={field} /></div>
              <div><label htmlFor="capacity" className="font-medium">Places per date</label><input id="capacity" name="capacity" type="number" min={1} max={500} required defaultValue={5} className={field} /></div>
            </div>
            <div><label htmlFor="from" className="font-medium">From date</label><input id="from" name="from" type="date" required min={today} className={field} /></div>
            <div><label htmlFor="to" className="font-medium">To date (leave empty for just one day)</label><input id="to" name="to" type="date" min={today} className={field} /></div>
          </div>
          <fieldset>
            <legend className="font-medium">On these days of the week</legend>
            <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2">
              {DAYS.map((d, i) => <label key={d} className="flex items-center gap-2"><input type="checkbox" name="weekdays" value={i} className="h-5 w-5 accent-maroon" />{d}</label>)}
            </div>
          </fieldset>
          <div><button className="rounded-full bg-maroon px-6 py-2.5 font-semibold text-ivory hover:bg-maroon-deep">Create slots</button></div>
          <p className="text-sm text-ink-soft">Dates that already exist for that pooja and time are skipped. At most 200 slots at a time.</p>
        </form>
      </section>

      <h2 className="mt-10 font-display text-xl font-semibold text-maroon">{q.past ? "Past slots (last 60 days)" : "Upcoming slots"}</h2>
      <form method="get" className="mt-3 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="filter-pooja" className="block text-sm font-medium">Show</label>
          <select id="filter-pooja" name="pooja" defaultValue={poojaFilter ?? ""} className="mt-1 rounded-lg border border-gold bg-white px-3 py-2">
            <option value="">All poojas</option>
            {poojas.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {q.past && <input type="hidden" name="past" value="1" />}
        <button className="rounded-full bg-maroon px-5 py-2 font-semibold text-ivory hover:bg-maroon-deep">Filter</button>
        <Link href={q.past ? "/admin/slots" : "/admin/slots?past=1"} className="py-2 text-sm underline underline-offset-4">{q.past ? "Show upcoming" : "Show past slots"}</Link>
      </form>

      {(slots ?? []).length === 0 ? (
        <p className="mt-4 rounded-xl bg-cream p-6 text-ink-soft">No slots here yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {(slots ?? []).map((s) => (
            <li key={s.id} className="rounded-xl border border-gold/50 bg-ivory p-4" data-testid={`slot-${s.slot_date}`}>
              <p className="font-display text-lg font-semibold text-maroon">{formatDate(s.slot_date, "en")} · {formatTime(String(s.start_time).slice(0, 5), "en")}</p>
              <p className="text-sm text-ink-soft">{poojaName.get(s.pooja_type_id) ?? "Pooja"} · <strong>{s.booked_count}</strong> of <strong>{s.capacity}</strong> places held{!s.is_open ? " · closed" : ""}</p>
              {!q.past && (
                <form action={updateSlot.bind(null, s.id)} className="mt-3 flex flex-wrap items-end gap-4">
                  <div><label htmlFor={`cap-${s.id}`} className="text-sm font-medium">Places</label><input id={`cap-${s.id}`} name="capacity" type="number" min={0} max={1000} defaultValue={s.capacity} className="mt-1 w-24 rounded-lg border border-gold bg-white px-3 py-2" /></div>
                  <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="is_open" defaultChecked={s.is_open} className="h-5 w-5 accent-maroon" />Open for requests</label>
                  <button className="rounded-full border border-maroon px-5 py-2 font-semibold text-maroon hover:bg-cream">Save</button>
                  {q.confirm === s.id ? (
                    <span className="flex items-center gap-2 pb-1 text-sm">
                      <span role="alert" className="font-medium text-maroon-deep">Delete this date?</span>
                      <button formAction={deleteSlot.bind(null, s.id)} className="rounded-full bg-maroon px-4 py-1.5 font-semibold text-ivory hover:bg-maroon-deep">Yes, delete</button>
                      <Link href="/admin/slots" className="underline underline-offset-4">No</Link>
                    </span>
                  ) : (
                    <Link href={`/admin/slots?confirm=${s.id}`} className="pb-2 text-sm font-medium text-maroon underline underline-offset-4">Delete…</Link>
                  )}
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
