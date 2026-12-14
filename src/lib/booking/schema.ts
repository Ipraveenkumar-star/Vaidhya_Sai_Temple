import { z } from "zod";
import { normalizePhone } from "./phone";

export const REFERENCE = /^SAI-[0-9A-F]{8}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^[A-Za-z0-9-]{16,100}$/;
const noControlChars = (s: string) => !/[\u0000-\u001f\u007f]/.test(s);

export type BookingField = "slot" | "name" | "phone" | "email" | "note" | "consent";
export type FieldErrors = Partial<Record<BookingField, string>>;

export interface BookingInput {
  slotId: string;
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
  language: "ta" | "en" | "hi";
  idempotencyKey: string;
}

const text = (form: FormData, key: string): string => {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
};

/** Validates a booking request. Error values are translation keys (Booking.errors.<key>), never raw text. */
export function parseBookingForm(form: FormData): { ok: true; value: BookingInput } | { ok: false; errors: FieldErrors; bad?: "key" | "language" } {
  const errors: FieldErrors = {};
  const slotId = text(form, "slotId");
  if (!UUID.test(slotId)) errors.slot = "slotRequired";

  const name = text(form, "name").replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 100 || !noControlChars(name)) errors.name = "nameInvalid";

  const phone = normalizePhone(text(form, "phone"));
  if (!phone) errors.phone = "phoneInvalid";

  const emailRaw = text(form, "email");
  const email = emailRaw === "" ? null : emailRaw.toLowerCase();
  if (email !== null && (email.length > 200 || !z.string().email().safeParse(email).success)) errors.email = "emailInvalid";

  const noteRaw = text(form, "note");
  if (noteRaw.length > 500 || !noControlChars(noteRaw.replace(/[\r\n\t]/g, " "))) errors.note = "noteLong";
  const note = noteRaw === "" ? null : noteRaw;

  if (form.get("understand") !== "on") errors.consent = "consentRequired";

  const language = text(form, "language");
  if (language !== "ta" && language !== "en" && language !== "hi") return { ok: false, errors, bad: "language" };
  const idempotencyKey = text(form, "idempotencyKey");
  if (!KEY.test(idempotencyKey)) return { ok: false, errors, bad: "key" };

  if (Object.keys(errors).length || !phone) return { ok: false, errors };
  return { ok: true, value: { slotId, name, phone, email, note, language, idempotencyKey } };
}

export function parseLookupForm(form: FormData): { ok: true; reference: string; phone: string } | { ok: false; error: "referenceInvalid" | "phoneInvalid" } {
  const reference = text(form, "reference").toUpperCase().replace(/\s+/g, "");
  if (!REFERENCE.test(reference)) return { ok: false, error: "referenceInvalid" };
  const phone = normalizePhone(text(form, "phone"));
  if (!phone) return { ok: false, error: "phoneInvalid" };
  return { ok: true, reference, phone };
}
