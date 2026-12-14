"use server";

import { headers } from "next/headers";
import { bookingErrorKey } from "@/lib/booking/errors";
import { parseBookingForm, parseLookupForm, type FieldErrors } from "@/lib/booking/schema";
import { isLocale, type Locale } from "@/i18n/routing";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate, formatTime } from "@/lib/time/ist";
import { toL10n } from "@/lib/content/mappers";

export interface BookingState {
  status?: "ok" | "error";
  /** Translation key under Booking.errors for the whole form */
  errorKey?: string;
  fieldErrors?: FieldErrors;
  /** What was typed, so the form is not wiped after an error. */
  submitted?: Record<string, string[]>;
  receipt?: { reference: string; pooja: string; when: string };
}

export interface LookupResult { reference: string; status: "pending" | "confirmed" | "rejected" | "cancelled" | "completed"; pooja: string; when: string; note: string | null }
export interface LookupState {
  status?: "found" | "error" | "cancelled";
  /** What was typed in the lookup form, so it is not wiped after an error. */
  typed?: { reference: string; phone: string };
  errorKey?: string;
  result?: LookupResult;
  reference?: string;
  phone?: string;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** true = allowed. Fails CLOSED if the limiter cannot be reached. */
async function allowed(service: NonNullable<ReturnType<typeof createServiceClient>>, key: string, seconds: number, max: number): Promise<boolean> {
  const { data, error } = await service.rpc("record_rate_limit", { p_key: key, p_window_seconds: seconds, p_max: max });
  if (error) { console.error(`[booking] rate limiter error: ${error.message}`); return false; }
  return data === true;
}

function submittedOf(form: FormData): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) (out[k] ??= []).push(v);
  return out;
}

function typedOf(form: FormData) {
  const get = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string).trim() : "");
  return { reference: get("reference"), phone: get("phone") };
}

async function describe(service: NonNullable<ReturnType<typeof createServiceClient>>, reference: string, phone: string, locale: Locale): Promise<LookupResult | null> {
  const { data, error } = await service.rpc("lookup_booking", { p_reference: reference, p_phone: phone });
  if (error || !Array.isArray(data) || data.length === 0) return null;
  const r = data[0] as { reference: string; status: LookupResult["status"]; pooja_name: unknown; slot_date: string; start_time: string; decision_note: string | null };
  const name = toL10n(r.pooja_name)[locale];
  return {
    reference: r.reference,
    status: r.status,
    pooja: name,
    when: `${formatDate(r.slot_date, locale)} · ${formatTime(r.start_time.slice(0, 5), locale)}`,
    // "Cancelled by the devotee" is our own note, not something to show back as a message from the temple.
    note: r.decision_note && r.decision_note !== "Cancelled by the devotee" ? r.decision_note : null,
  };
}

export async function submitBooking(_prev: BookingState, form: FormData): Promise<BookingState> {
  const submitted = submittedOf(form);
  // Hidden "website" box: people never see it, simple bots fill it in.
  if (typeof form.get("website") === "string" && (form.get("website") as string).length > 0) return { status: "error", errorKey: "generic", submitted };

  const parsed = parseBookingForm(form);
  if (!parsed.ok) return { status: "error", errorKey: parsed.bad ? "generic" : undefined, fieldErrors: parsed.errors, submitted };
  const input = parsed.value;

  const service = createServiceClient();
  if (!service) return { status: "error", errorKey: "unavailable", submitted };

  // Limits: 20 requests per network address per hour (a temple Wi-Fi may be shared by many people),
  // and 6 per phone number per day.
  const ip = await clientIp();
  if (!(await allowed(service, `book:ip:${ip}`, 3600, 20)) || !(await allowed(service, `book:phone:${input.phone}`, 86400, 6))) {
    return { status: "error", errorKey: "rateLimited", submitted };
  }

  const { error } = await service.rpc("create_booking", {
    p_slot_id: input.slotId, p_name: input.name, p_phone: input.phone, p_email: input.email, p_note: input.note,
    p_language: input.language, p_idempotency_key: input.idempotencyKey,
  });
  if (error) {
    const key = bookingErrorKey(error.message);
    if (key === "generic") console.error(`[booking] create_booking failed: ${error.code ?? ""} ${error.message}`);
    return { status: "error", errorKey: key, submitted };
  }

  // Look the booking up again so the confirmation shows exactly what was saved (in the visitor's language).
  const { data } = await service.from("bookings").select("reference").eq("idempotency_key", input.idempotencyKey).maybeSingle();
  const receipt = data?.reference ? await describe(service, data.reference, input.phone, input.language) : null;
  if (!receipt) return { status: "error", errorKey: "generic", submitted };
  return { status: "ok", receipt: { reference: receipt.reference, pooja: receipt.pooja, when: receipt.when } };
}

export async function lookupBooking(_prev: LookupState, form: FormData): Promise<LookupState> {
  const locale = form.get("language");
  const lang: Locale = typeof locale === "string" && isLocale(locale) ? locale : "en";
  const typed = typedOf(form);
  const parsed = parseLookupForm(form);
  if (!parsed.ok) return { status: "error", errorKey: parsed.error, typed };

  const service = createServiceClient();
  if (!service) return { status: "error", errorKey: "unavailable", typed };
  const ip = await clientIp();
  if (!(await allowed(service, `lookup:ip:${ip}`, 900, 15)) || !(await allowed(service, `lookup:ref:${parsed.reference}`, 3600, 8))) {
    return { status: "error", errorKey: "rateLimited", typed };
  }
  const result = await describe(service, parsed.reference, parsed.phone, lang);
  // The same message whether the reference or the phone was wrong, so nobody can guess references.
  if (!result) return { status: "error", errorKey: "notFound", typed };
  return { status: "found", result, reference: parsed.reference, phone: parsed.phone, typed };
}

export async function cancelBooking(_prev: LookupState, form: FormData): Promise<LookupState> {
  const locale = form.get("language");
  const lang: Locale = typeof locale === "string" && isLocale(locale) ? locale : "en";
  const parsed = parseLookupForm(form);
  if (!parsed.ok) return { status: "error", errorKey: parsed.error };
  const service = createServiceClient();
  if (!service) return { status: "error", errorKey: "unavailable" };
  if (!(await allowed(service, `cancel:ip:${await clientIp()}`, 900, 10))) return { status: "error", errorKey: "rateLimited" };

  const { error } = await service.rpc("devotee_cancel_booking", { p_reference: parsed.reference, p_phone: parsed.phone });
  if (error) {
    const key = bookingErrorKey(error.message);
    if (key === "generic") console.error(`[booking] cancel failed: ${error.message}`);
    return { status: "error", errorKey: key === "slotPast" ? "cannotCancel" : key, reference: parsed.reference, phone: parsed.phone };
  }
  const result = await describe(service, parsed.reference, parsed.phone, lang);
  return result ? { status: "cancelled", result, reference: parsed.reference, phone: parsed.phone } : { status: "error", errorKey: "generic" };
}
