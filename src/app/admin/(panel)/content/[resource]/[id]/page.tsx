import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getResource, titleOf } from "@/lib/admin/resources";
import { readStatus } from "@/lib/admin/translation";
import { requireStaff } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";
import { deleteResource } from "../../actions";
import { ResourceForm } from "../../ResourceForm";

type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ confirmDelete?: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getResource((await params).resource);
  return { title: r ? `Edit ${r.singular}` : "Edit" };
}

export default async function EditResource({ params, searchParams }: Props) {
  const { resource: key, id } = await params;
  const { confirmDelete } = await searchParams;
  const resource = getResource(key);
  if (!resource) notFound();
  const staff = await requireStaff();
  if (!resource.roles.includes(staff.role)) redirect("/admin?denied=1");

  const isNew = id === "new";
  if (!isNew && !(resource.singleton ? id === "1" : UUID.test(id))) notFound();

  let row: Record<string, unknown> = {};
  if (!isNew) {
    const supabase = await createUserClient();
    const res = supabase ? await supabase.from(resource.table).select("*").eq("id", id).maybeSingle() : { data: null };
    if (!res.data) {
      if (!resource.singleton) notFound(); // singleton: an empty form lets staff create the first version
    } else row = res.data as Record<string, unknown>;
  }
  const exists = Object.keys(row).length > 0;
  const formId = resource.singleton ? (exists ? "1" : null) : isNew ? null : id;

  return (
    <>
      <p className="text-sm">
        <Link href={resource.singleton ? "/admin/content" : `/admin/content/${resource.key}`} className="underline underline-offset-4">← {resource.singleton ? "Website content" : resource.label}</Link>
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-maroon">
        {isNew ? `Add ${resource.singular}` : resource.singleton ? resource.label : `Edit: ${titleOf(row, resource)}`}
      </h1>
      <p className="mt-1 text-sm text-ink-soft">Fields marked * are required.</p>

      <div className="mt-6">
        <ResourceForm
          resourceKey={resource.key}
          id={formId}
          fields={resource.fields}
          translated={resource.translated}
          values={row}
          status={readStatus(row.i18n_status)}
          role={staff.role}
          singular={resource.singular}
        />
      </div>

      {!isNew && !resource.singleton && (
        <section className="mt-12 rounded-xl border border-maroon/40 p-5" aria-labelledby="danger">
          <h2 id="danger" className="font-display text-lg font-semibold text-maroon">Delete this {resource.singular}</h2>
          {confirmDelete ? (
            <form action={deleteResource.bind(null, resource.key, id)} className="mt-3">
              <p role="alert" className="text-sm text-maroon-deep">This permanently removes it from the website and cannot be undone. To hide it instead, untick “Published” above.</p>
              <div className="mt-3 flex gap-3">
                <button className="rounded-full bg-maroon px-6 py-2 font-semibold text-ivory hover:bg-maroon-deep">Yes, delete permanently</button>
                <Link href={`/admin/content/${resource.key}/${id}`} className="rounded-full border border-maroon px-6 py-2 font-semibold text-maroon hover:bg-cream">Cancel</Link>
              </div>
            </form>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">
              Prefer hiding it? Untick “Published”. To remove it for good: <Link href={`/admin/content/${resource.key}/${id}?confirmDelete=1`} className="font-medium text-maroon underline underline-offset-4">delete…</Link>
            </p>
          )}
        </section>
      )}
    </>
  );
}
