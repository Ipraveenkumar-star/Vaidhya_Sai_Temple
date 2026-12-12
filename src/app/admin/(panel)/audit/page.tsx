import type { Metadata } from "next";
import Link from "next/link";
import { requireSection } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Activity log" };
export const dynamic = "force-dynamic";

const ENTITIES = ["profiles", "temple_settings", "pages", "announcements", "opening_hours", "schedule_exceptions", "daily_poojas", "pooja_types", "availability_slots", "events", "donation_categories", "bookings", "donations", "contact_enquiries"];
const when = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ entity?: string }> }) {
  await requireSection("audit");
  const { entity } = await searchParams;
  const filter = ENTITIES.includes(entity ?? "") ? entity! : null;
  const supabase = await createUserClient();

  let query = supabase?.from("admin_audit_logs").select("id, actor_id, action, entity, entity_id, details, created_at").order("created_at", { ascending: false }).limit(200);
  if (query && filter) query = query.eq("entity", filter);
  const { data: logs } = query ? await query : { data: [] };
  const { data: people } = supabase ? await supabase.from("profiles").select("id, full_name") : { data: [] };
  const names = new Map((people ?? []).map((p) => [p.id, p.full_name]));

  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">Activity log</h1>
      <p className="mt-1 max-w-3xl text-ink-soft">The latest 200 changes. It records <strong>who</strong> changed <strong>which fields</strong> and when (India time). It never records names or phone numbers, and nobody can edit or delete it.</p>
      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="entity" className="block text-sm font-medium">Show only</label>
          <select id="entity" name="entity" defaultValue={filter ?? ""} className="mt-1 rounded-lg border border-gold bg-white px-3 py-2">
            <option value="">Everything</option>
            {ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <button className="rounded-full bg-maroon px-5 py-2 font-semibold text-ivory hover:bg-maroon-deep">Filter</button>
        {filter && <Link href="/admin/audit" className="py-2 text-sm underline underline-offset-4">Clear</Link>}
      </form>
      <div className="mt-6 overflow-x-auto rounded-xl border border-gold/50 bg-ivory" role="region" aria-label="Activity log" tabIndex={0}>
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">Recent changes</caption>
          <thead className="bg-cream text-maroon"><tr><th scope="col" className="px-3 py-2">When</th><th scope="col" className="px-3 py-2">Who</th><th scope="col" className="px-3 py-2">What</th><th scope="col" className="px-3 py-2">Where</th><th scope="col" className="px-3 py-2">Fields changed</th></tr></thead>
          <tbody className="divide-y divide-gold/30">
            {(logs ?? []).length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-ink-soft">No activity yet.</td></tr>}
            {(logs ?? []).map((l) => {
              const changed = Array.isArray((l.details as { changed?: unknown })?.changed) ? ((l.details as { changed: string[] }).changed) : [];
              return (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-3 py-2">{when.format(new Date(l.created_at))}</td>
                  <td className="px-3 py-2">{l.actor_id ? names.get(l.actor_id) ?? "Former staff member" : "Website (automatic)"}</td>
                  <td className="px-3 py-2">{l.action === "INSERT" ? "Created" : l.action === "UPDATE" ? "Changed" : l.action === "DELETE" ? "Deleted" : l.action}</td>
                  <td className="px-3 py-2">{l.entity}</td>
                  <td className="px-3 py-2 text-ink-soft">{changed.join(", ") || "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
