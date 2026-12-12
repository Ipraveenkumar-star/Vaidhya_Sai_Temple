import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StatusChips } from "@/components/admin/StatusChips";
import { getResource, titleOf } from "@/lib/admin/resources";
import { readStatus } from "@/lib/admin/translation";
import { requireStaff } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getResource((await params).resource);
  return { title: r?.label ?? "Content" };
}

export default async function ResourceList({ params, searchParams }: Props) {
  const { resource: key } = await params;
  const { saved, deleted, error } = await searchParams;
  const resource = getResource(key);
  if (!resource) notFound();
  const staff = await requireStaff();
  if (!resource.roles.includes(staff.role)) redirect("/admin?denied=1");
  if (resource.singleton) redirect(`/admin/content/${resource.key}/1`);

  const supabase = await createUserClient();
  const { data, error: loadError } = supabase
    ? await supabase.from(resource.table).select("*").order(resource.orderBy.column, { ascending: resource.orderBy.ascending })
    : { data: null, error: { message: "not connected" } };
  const rows = (data ?? []) as Record<string, unknown>[];
  const translated = resource.translated.length > 0;

  return (
    <>
      <p className="text-sm"><Link href="/admin/content" className="underline underline-offset-4">← Website content</Link></p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-maroon">{resource.label}</h1>
        <Link href={`/admin/content/${resource.key}/new`} className="rounded-full bg-maroon px-6 py-2.5 font-semibold text-ivory hover:bg-maroon-deep">Add {resource.singular}</Link>
      </div>
      <p className="mt-1 text-ink-soft">{resource.description}</p>

      {saved && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Saved. The public website updates within a few minutes.</p>}
      {deleted && <p role="status" className="mt-4 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Deleted.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{error}</p>}
      {loadError && <p role="alert" className="mt-4 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">Could not load this list.</p>}

      {rows.length === 0 && !loadError ? (
        <p className="mt-6 rounded-xl bg-cream p-6 text-ink-soft">Nothing here yet. Use “Add {resource.singular}” to create the first one.</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {rows.map((row) => (
            <li key={String(row.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-ivory p-4">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-maroon">
                  <Link href={`/admin/content/${resource.key}/${row.id}`} className="underline decoration-gold underline-offset-4 hover:text-maroon-deep">{titleOf(row, resource)}</Link>
                </p>
                <p className="text-sm text-ink-soft">
                  {resource.summary(row)}
                  {resource.publishable && <span className={"ml-2 rounded-full px-2 py-0.5 text-xs font-medium " + (row.is_published ? "bg-maroon text-ivory" : "border border-ink-soft/40 bg-white text-ink-soft")}>{row.is_published ? "Published" : "Not published"}</span>}
                </p>
              </div>
              {translated && <StatusChips status={readStatus(row.i18n_status)} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
