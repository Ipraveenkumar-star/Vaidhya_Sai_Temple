import { LANGS, isStatus, type Lang, type TranslationStatus } from "./translation";

export type FieldType = "text" | "textarea" | "l10n" | "l10n-area" | "number" | "rupees" | "time" | "date" | "bool" | "select" | "weekdays" | "slug";

export interface Field {
  /** Database column name. */
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Allow empty -> stored as NULL. */
  nullable?: boolean;
  help?: string;
  options?: { value: string; label: string }[];
  /** For select fields whose database column is a number. */
  asNumber?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
}

export type ParsedValues = Record<string, unknown>;
export type ParseResult =
  | { ok: true; values: ParsedValues; status: Record<Lang, TranslationStatus> | null }
  | { ok: false; errors: Record<string, string> };

const SLUG = /^[a-z0-9-]{2,60}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Rupees typed by a person ("251" or "251.50") -> whole paise (25100). null when not a valid amount. */
export function rupeesToPaise(input: string): number | null {
  const s = input.trim().replace(/,/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number((frac + "00").slice(0, 2));
}

export function paiseToRupees(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "";
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

function get(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Turns what a person typed into values safe to send to the database. Collects EVERY problem, not just the first. */
export function parseForm(fields: Field[], form: FormData, opts: { translated: boolean }): ParseResult {
  const values: ParsedValues = {};
  const errors: Record<string, string> = {};
  const fail = (name: string, msg: string) => { errors[name] = msg; };

  for (const f of fields) {
    switch (f.type) {
      case "text":
      case "textarea":
      case "slug": {
        const v = get(form, f.name);
        if (!v) { if (f.required) fail(f.name, "This is required."); else values[f.name] = f.nullable ? null : ""; break; }
        if (f.type === "slug" && !SLUG.test(v)) { fail(f.name, "Use 2–60 lowercase letters, numbers and hyphens only (for example: thursday-bhajan)."); break; }
        const max = f.maxLength ?? (f.type === "textarea" ? 5000 : 300);
        if (v.length > max) { fail(f.name, `Please keep this under ${max} characters.`); break; }
        values[f.name] = v;
        break;
      }
      case "l10n":
      case "l10n-area": {
        const obj: Record<string, string> = {};
        const max = f.maxLength ?? (f.type === "l10n-area" ? 5000 : 300);
        for (const l of LANGS) {
          const v = get(form, `${f.name}__${l}`);
          if (v.length > max) { fail(f.name, `Each language must be under ${max} characters.`); }
          if (v) obj[l] = v;
        }
        if (f.required && !obj.en) fail(f.name, "English text is required (it is shown when a translation is missing).");
        if (!errors[f.name]) values[f.name] = obj;
        break;
      }
      case "number": {
        const v = get(form, f.name);
        if (!v) { if (f.required) fail(f.name, "This is required."); else values[f.name] = f.nullable ? null : 0; break; }
        const n = Number(v);
        if (!/^-?\d+$/.test(v) || !Number.isSafeInteger(n)) { fail(f.name, "Enter a whole number."); break; }
        if (f.min !== undefined && n < f.min) { fail(f.name, `Must be at least ${f.min}.`); break; }
        if (f.max !== undefined && n > f.max) { fail(f.name, `Must be at most ${f.max}.`); break; }
        values[f.name] = n;
        break;
      }
      case "rupees": {
        const v = get(form, f.name);
        if (!v) { if (f.required) fail(f.name, "This is required."); else values[f.name] = null; break; }
        const paise = rupeesToPaise(v);
        if (paise === null || paise < 100) { fail(f.name, "Enter an amount in rupees, at least 1 (for example 251 or 251.50)."); break; }
        values[f.name] = paise;
        break;
      }
      case "time": {
        const v = get(form, f.name);
        if (!v) { if (f.required) fail(f.name, "This is required."); else values[f.name] = null; break; }
        if (!TIME.test(v)) { fail(f.name, "Use 24-hour time like 06:30 or 18:00."); break; }
        values[f.name] = v;
        break;
      }
      case "date": {
        const v = get(form, f.name);
        if (!v) { if (f.required) fail(f.name, "This is required."); else values[f.name] = null; break; }
        if (!isRealDate(v)) { fail(f.name, "Enter a real date."); break; }
        values[f.name] = v;
        break;
      }
      case "bool":
        values[f.name] = form.get(f.name) === "on";
        break;
      case "select": {
        const v = get(form, f.name);
        const allowed = (f.options ?? []).map((o) => o.value);
        if (!allowed.includes(v)) { fail(f.name, "Choose one of the options."); break; }
        values[f.name] = f.asNumber ? Number(v) : v;
        break;
      }
      case "weekdays": {
        const picked = form.getAll(f.name).filter((x): x is string => typeof x === "string" && /^[0-6]$/.test(x)).map(Number);
        const unique = [...new Set(picked)].sort();
        values[f.name] = unique.length === 0 || unique.length === 7 ? null : unique; // none or all = every day
        break;
      }
    }
  }

  let status: Record<Lang, TranslationStatus> | null = null;
  if (opts.translated) {
    const s = {} as Record<Lang, TranslationStatus>;
    let any = false;
    for (const l of LANGS) {
      const v = get(form, `status__${l}`);
      if (isStatus(v)) { s[l] = v; any = true; } else s[l] = "draft";
    }
    status = any ? s : null;
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, values, status };
}
