import type { Metadata } from "next";
import Link from "next/link";
import { StatusChips } from "@/components/admin/StatusChips";
import { TRANSLATED_RESOURCES, titleOf } from "@/lib/admin/resources";
import { LANGS, LANG_LABELS, STATUSES, STATUS_LABELS, canApprove, isStatus, readStatus, summarize, type Lang, type TranslationStatus } from "@/lib/admin/translation";
import { requireSection } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { setTranslationStatus } from "../content/actions";

export const metadata: Metadata = { title: "Translation review" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string; status?: string; done?: string; error?: string }> };

interface Item { resourceKey: string; resourceLabel: string; id: string; title: string; status: Record<Lang, TranslationStatus>; published: boolean | null }

export default async function TranslationsPage({ searchParams }: Props) {
  const staff = await requireSection("translations");
  const { lang, status, done, error } = await searchParams;
  const langFilter = (LANGS as readonly string[]).includes(lang ?? "") ? (lang as Lang) : null;
  const statusFilter = isStatus(status) ? status : null;

  const supabase = await createUserClient();
  const items: Item[] = [];
  if (supabase) {
    for (const r of TRANSLATED_RESOURCES.filter((x) => x.roles.includes(staff.role))) {
      const { data } = await supabase.from(r.table).select("*").order(r.orderBy.column, { ascending: r.orderBy.ascending });
      for (const row of (data ?? []) as Record<string, unknown>[]) {
        items.push({ resourceKey: r.key, resourceLabel: r.label, id: String(row.id), title: titleOf(row, r), status: readStatus(row.i18n_status), published: r.publishable ? row.is_published === true : null });
      }
    }
  }

  const counts = summarize(items);
  const shown = items.filter((i) => {
    const langs = langFilter ? [langFilter] : [...LANGS];
    return statusFilter ? langs.some((l) => i.status[l] === statusFilter) : true;
  });
  const approver = canApprove(staff.role);

  const action = (it: Item, l: Lang, to: TranslationStatus, label: string) => (
    <form action={setTranslationStatus.bind(null, it.resourceKey, it.id, l, to)} className="inline">
      <button className="rounded-full border border-maroon px-2.5 py-0.5 text-xs font-semibold text-maroon hover:bg-cream">
        {label}<span className="sr-only"> {LANG_LABELS[l]} for {it.title}</span>
      </button>
    </form>
  );

  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">Translation review</h1>
      <p className="mt-1 max-w-3xl text-ink-soft">
        Every text has a review state per language: <strong>Draft</strong> → <strong>Reviewed</strong> (checked by a fluent speaker) → <strong>Temple approved</strong> (signed off by management; super admin only).
        Editing a text sends that language back to Draft.
      </p>

      {done && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Status updated.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{error}</p>}

      <h2 className="mt-8 font-display text-xl font-semibold text-maroon">Summary</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-gold/50 bg-ivory" role="region" aria-label="Summary by language" tabIndex={0}>
        <table className="w-full min-w-[28rem] text-left">
          <caption className="sr-only">Number of items in each review state, per language</caption>
          <thead className="bg-cream text-sm text-maroon">
            <tr><th scope="col" className="px-4 py-2">Language</th>{STATUSES.map((s) => <th key={s} scope="col" className="px-4 py-2">{STATUS_LABELS[s]}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gold/30">
            {LANGS.map((l) => (
              <tr key={l}>
                <th scope="row" className="px-4 py-2 font-medium">{LANG_LABELS[l]}</th>
                {STATUSES.map((s) => <td key={s} className="px-4 py-2">{counts[l][s]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="lang" className="block text-sm font-medium">Language</label>
          <select id="lang" name="lang" defaultValue={langFilter ?? ""} className="mt-1 rounded-lg border border-gold bg-white px-3 py-2">
            <option value="">All</option>
            {LANGS.map((l) => <option key={l} value={l}>{LANG_LABELS[l]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="block text-sm font-medium">Show items with state</label>
          <select id="status" name="status" defaultValue={statusFilter ?? ""} className="mt-1 rounded-lg border border-gold bg-white px-3 py-2">
            <option value="">Any</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </div>
        <button className="rounded-full bg-maroon px-5 py-2 font-semibold text-ivory hover:bg-maroon-deep">Filter</button>
        {(langFilter || statusFilter) && <Link href="/admin/translations" className="py-2 text-sm underline underline-offset-4">Clear filter</Link>}
      </form>

      <h2 className="mt-8 font-display text-xl font-semibold text-maroon">Items ({shown.length})</h2>
      {shown.length === 0 ? (
        <p className="mt-3 rounded-xl bg-cream p-6 text-ink-soft">Nothing matches. Everything may already be reviewed.</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {shown.map((it) => (
            <li key={it.resourceKey + it.id} className="rounded-xl border border-gold/50 bg-ivory p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-semibold text-maroon">
                    <Link href={`/admin/content/${it.resourceKey}/${it.id}`} className="underline decoration-gold underline-offset-4 hover:text-maroon-deep">{it.title}</Link>
                  </p>
                  <p className="text-sm text-ink-soft">{it.resourceLabel}{it.published === false ? " · not published" : ""}</p>
                </div>
                <StatusChips status={it.status} />
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {(langFilter ? [langFilter] : [...LANGS]).map((l) => (
                  <li key={l} className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{LANG_LABELS[l]}:</span>
                    {it.status[l] === "draft" && action(it, l, "reviewed", "Mark reviewed")}
                    {approver && it.status[l] !== "temple_approved" && action(it, l, "temple_approved", "Approve")}
                    {approver && it.status[l] === "temple_approved" && action(it, l, "reviewed", "Withdraw approval")}
                    {it.status[l] === "reviewed" && !approver && <span className="text-ink-soft">waiting for a super admin</span>}
                    {it.status[l] === "temple_approved" && !approver && <span className="text-ink-soft">approved</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
