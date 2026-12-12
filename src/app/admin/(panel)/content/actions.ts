"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyError } from "@/lib/admin/errors";
import { parseForm } from "@/lib/admin/fields";
import { getResource, type Resource } from "@/lib/admin/resources";
import { LANGS, isStatus, readStatus, type Lang, type TranslationStatus } from "@/lib/admin/translation";
import { requireStaff } from "@/lib/auth/staff";
import { createUserClient } from "@/lib/supabase/server";

export interface SaveState {
  errors?: Record<string, string>;
  /** What the person typed, so the form is not wiped after an error. */
  submitted?: Record<string, string[]>;
  message?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function submittedOf(form: FormData): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) (out[k] ??= []).push(v);
  return out;
}

function publishChanges() {
  // Public pages are rebuilt on the next visit, in every language.
  revalidatePath("/[locale]", "layout");
}

async function authorise(resource: Resource) {
  const staff = await requireStaff();
  if (!resource.roles.includes(staff.role)) redirect("/admin?denied=1");
  return staff;
}

export async function saveResource(resourceKey: string, id: string | null, _prev: SaveState, form: FormData): Promise<SaveState> {
  const resource = getResource(resourceKey);
  if (!resource) return { message: "Unknown section." };
  await authorise(resource);
  const submitted = submittedOf(form);

  const parsed = parseForm(resource.fields, form, { translated: resource.translated.length > 0 });
  if (!parsed.ok) return { errors: parsed.errors, submitted };
  const extra = resource.validate?.(parsed.values) ?? {};
  if (Object.keys(extra).length) return { errors: extra, submitted };

  const supabase = await createUserClient();
  if (!supabase) return { message: "The database is not connected.", submitted };

  const payload: Record<string, unknown> = { ...parsed.values };
  if (parsed.status && id) payload.i18n_status = parsed.status; // on create the database starts everything as draft

  let error: { code?: string; message?: string } | null = null;
  if (resource.singleton) {
    const existing = await supabase.from(resource.table).select("id").eq("id", 1).maybeSingle();
    if (existing.data) {
      const r = await supabase.from(resource.table).update(payload).eq("id", 1).select("id");
      error = r.error ?? (r.data?.length ? null : { code: "42501", message: "row-level security" });
    } else {
      error = (await supabase.from(resource.table).insert({ id: 1, ...payload })).error;
    }
  } else if (id) {
    if (!UUID.test(id)) return { message: "Bad item code.", submitted };
    const r = await supabase.from(resource.table).update(payload).eq("id", id).select("id");
    error = r.error ?? (r.data?.length ? null : { code: "42501", message: "row-level security" });
  } else {
    error = (await supabase.from(resource.table).insert(payload)).error;
  }

  if (error) {
    console.error(`[admin] saving ${resource.table} failed: ${error.code ?? ""} ${error.message ?? ""}`);
    return { message: friendlyError(error), submitted };
  }
  publishChanges();
  redirect(`/admin/content/${resource.key}?saved=1`);
}

export async function deleteResource(resourceKey: string, id: string): Promise<void> {
  const resource = getResource(resourceKey);
  if (!resource || resource.singleton) redirect("/admin/content");
  await authorise(resource);
  if (!UUID.test(id)) redirect(`/admin/content/${resource.key}`);
  const supabase = await createUserClient();
  if (!supabase) redirect(`/admin/content/${resource.key}`);
  const r = await supabase.from(resource.table).delete().eq("id", id).select("id");
  if (r.error) {
    console.error(`[admin] deleting from ${resource.table} failed: ${r.error.code ?? ""} ${r.error.message}`);
    redirect(`/admin/content/${resource.key}?error=${encodeURIComponent(friendlyError(r.error))}`);
  }
  if (!r.data?.length) redirect(`/admin/content/${resource.key}?error=${encodeURIComponent("Your role is not allowed to delete this.")}`);
  publishChanges();
  redirect(`/admin/content/${resource.key}?deleted=1`);
}

/** One-click review step used by the Translation review page (no text change). */
export async function setTranslationStatus(resourceKey: string, id: string, lang: string, status: string): Promise<void> {
  const resource = getResource(resourceKey);
  if (!resource || resource.translated.length === 0) redirect("/admin/translations");
  await authorise(resource);
  const back = "/admin/translations";
  // The temple-details record is a single row with id 1; everything else uses a UUID.
  const validId = resource.singleton ? id === "1" : UUID.test(id);
  if (!(LANGS as readonly string[]).includes(lang) || !isStatus(status) || !validId) redirect(`${back}?error=${encodeURIComponent("Invalid request.")}`);
  const supabase = await createUserClient();
  if (!supabase) redirect(back);

  const current = await supabase.from(resource.table).select("i18n_status").eq("id", id).maybeSingle();
  if (!current.data) redirect(`${back}?error=${encodeURIComponent("Item not found.")}`);
  const next: Record<Lang, TranslationStatus> = { ...readStatus(current.data.i18n_status), [lang as Lang]: status as TranslationStatus };
  const r = await supabase.from(resource.table).update({ i18n_status: next }).eq("id", id).select("id");
  if (r.error || !r.data?.length) {
    if (r.error) console.error(`[admin] status change on ${resource.table} failed: ${r.error.code ?? ""} ${r.error.message}`);
    redirect(`${back}?error=${encodeURIComponent(r.error ? friendlyError(r.error) : "Your role is not allowed to do that.")}`);
  }
  publishChanges();
  redirect(`${back}?done=1`);
}
