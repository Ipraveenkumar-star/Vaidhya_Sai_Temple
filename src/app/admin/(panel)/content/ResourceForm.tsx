"use client";

import { useActionState } from "react";
import type { Field } from "@/lib/admin/fields";
import { LANGS, LANG_LABELS, STATUS_LABELS, statusOptions, type Lang, type TranslationStatus } from "@/lib/admin/translation";
import type { Role } from "@/lib/auth/permissions";
import { saveResource, type SaveState } from "./actions";

type Values = Record<string, unknown>;

interface Props {
  resourceKey: string;
  id: string | null;
  fields: Field[];
  translated: string[];
  values: Values;
  status: Record<Lang, TranslationStatus>;
  role: Role;
  singular: string;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const inputClass = "mt-1 w-full rounded-lg border border-gold bg-white px-3 py-2 text-base";
const LANG_ATTR: Record<Lang, string> = { en: "en", ta: "ta", hi: "hi" };

export function ResourceForm({ resourceKey, id, fields, translated, values, status, role, singular }: Props) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveResource.bind(null, resourceKey, id), {});
  const raw = state.submitted;
  const errors = state.errors ?? {};
  const errorCount = Object.keys(errors).length;

  // After a failed save, show what the person typed (not the original values).
  const text = (name: string, initial: unknown): string => (raw ? (raw[name]?.[0] ?? "") : initial === null || initial === undefined ? "" : String(initial));
  const checked = (name: string, initial: unknown): boolean => (raw ? raw[name]?.[0] === "on" : initial === true);
  const l10n = (name: string, lang: Lang): string => {
    if (raw) return raw[`${name}__${lang}`]?.[0] ?? "";
    const v = values[name];
    return v && typeof v === "object" && typeof (v as Record<string, unknown>)[lang] === "string" ? ((v as Record<string, string>)[lang]) : "";
  };
  const days = (name: string): number[] => (raw ? (raw[name] ?? []).map(Number) : Array.isArray(values[name]) ? (values[name] as number[]) : []);
  const statusOf = (lang: Lang): TranslationStatus => {
    const v = raw?.[`status__${lang}`]?.[0];
    return v === "draft" || v === "reviewed" || v === "temple_approved" ? v : status[lang];
  };

  const label = (f: Field) => (
    <>
      {f.label}
      {f.required && <span aria-hidden="true" className="text-maroon"> *</span>}
    </>
  );
  const err = (f: Field) => errors[f.name] && <p id={`${f.name}-err`} className="mt-1 text-sm font-medium text-maroon-deep">{errors[f.name]}</p>;
  const desc = (f: Field) => (errors[f.name] ? `${f.name}-err` : f.help ? `${f.name}-help` : undefined);
  const help = (f: Field) => f.help && <p id={`${f.name}-help`} className="mt-1 text-sm text-ink-soft">{f.help}</p>;

  return (
    <form action={action} className="grid gap-6" noValidate>
      {(errorCount > 0 || state.message) && (
        <div role="alert" className="rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">
          {state.message ?? `Nothing was saved. Please fix ${errorCount} problem${errorCount > 1 ? "s" : ""} marked below.`}
        </div>
      )}

      {fields.map((f) => {
        if (f.type === "l10n" || f.type === "l10n-area") {
          return (
            <fieldset key={f.name} className="rounded-xl border border-gold/50 bg-ivory p-4">
              <legend className="px-2 font-semibold text-maroon">{label(f)}</legend>
              <div className="grid gap-3">
                {LANGS.map((l) => (
                  <div key={l}>
                    <label htmlFor={`${f.name}__${l}`} className="text-sm font-medium">{LANG_LABELS[l]}</label>
                    {f.type === "l10n-area" ? (
                      <textarea id={`${f.name}__${l}`} name={`${f.name}__${l}`} lang={LANG_ATTR[l]} rows={4} defaultValue={l10n(f.name, l)} key={`${f.name}${l}${raw ? "r" : "i"}`} className={inputClass} aria-describedby={desc(f)} aria-invalid={!!errors[f.name]} />
                    ) : (
                      <input id={`${f.name}__${l}`} name={`${f.name}__${l}`} lang={LANG_ATTR[l]} type="text" defaultValue={l10n(f.name, l)} key={`${f.name}${l}${raw ? "r" : "i"}`} className={inputClass} aria-describedby={desc(f)} aria-invalid={!!errors[f.name]} />
                    )}
                  </div>
                ))}
              </div>
              {err(f)}
            </fieldset>
          );
        }
        if (f.type === "bool") {
          return (
            <div key={f.name}>
              <label className="flex items-center gap-3 font-medium">
                <input type="checkbox" name={f.name} defaultChecked={checked(f.name, values[f.name])} key={`${f.name}${raw ? "r" : "i"}`} className="h-5 w-5 accent-maroon" />
                {f.label}
              </label>
              {help(f)}
            </div>
          );
        }
        if (f.type === "weekdays") {
          return (
            <fieldset key={f.name} className="rounded-xl border border-gold/50 bg-ivory p-4">
              <legend className="px-2 font-semibold text-maroon">{f.label}</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {WEEKDAYS.map((d, i) => (
                  <label key={d} className="flex items-center gap-2">
                    <input type="checkbox" name={f.name} value={i} defaultChecked={days(f.name).includes(i)} key={`${f.name}${i}${raw ? "r" : "i"}`} className="h-5 w-5 accent-maroon" />
                    {d}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        const common = { id: f.name, name: f.name, className: inputClass, "aria-describedby": desc(f), "aria-invalid": !!errors[f.name] || undefined } as const;
        const initial = f.type === "rupees" ? (values[f.name] === null || values[f.name] === undefined ? "" : String(Number(values[f.name]) % 100 === 0 ? Number(values[f.name]) / 100 : (Number(values[f.name]) / 100).toFixed(2))) : (values[f.name] as unknown);
        return (
          <div key={f.name}>
            <label htmlFor={f.name} className="font-medium">{label(f)}</label>
            {f.type === "textarea" ? (
              <textarea {...common} rows={5} defaultValue={text(f.name, initial)} key={`${f.name}${raw ? "r" : "i"}`} />
            ) : f.type === "select" ? (
              <select {...common} defaultValue={text(f.name, initial)} key={`${f.name}${raw ? "r" : "i"}`}>
                {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input
                {...common}
                type={f.type === "time" ? "time" : f.type === "date" ? "date" : "text"}
                inputMode={f.type === "number" ? "numeric" : f.type === "rupees" ? "decimal" : undefined}
                defaultValue={text(f.name, initial)}
                key={`${f.name}${raw ? "r" : "i"}`}
                autoComplete="off"
              />
            )}
            {help(f)}
            {err(f)}
          </div>
        );
      })}

      {translated.length > 0 && (
        <fieldset className="rounded-xl border-2 border-gold bg-cream p-4">
          <legend className="px-2 font-semibold text-maroon">Translation review</legend>
          <p className="text-sm text-ink-soft">
            Each language has its own review state. <strong>Changing the text of a language sends it back to Draft.</strong>{" "}
            {role === "super_admin" ? "As a super admin you can approve." : "Only a super admin can mark a language as Temple approved."}
            {!id && " New items always start as Draft."}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {LANGS.map((l) => {
              const options = statusOptions(role, status[l]);
              return (
                <div key={l}>
                  <label htmlFor={`status__${l}`} className="text-sm font-medium">{LANG_LABELS[l]}</label>
                  {id ? (
                    <select id={`status__${l}`} name={`status__${l}`} defaultValue={statusOf(l)} key={`s${l}${raw ? "r" : "i"}`} className={inputClass}>
                      {options.map((o) => <option key={o} value={o}>{STATUS_LABELS[o]}</option>)}
                    </select>
                  ) : (
                    <p className={`${inputClass} bg-white/60`}>{STATUS_LABELS.draft}</p>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      )}

      <div>
        <button type="submit" disabled={pending} className="rounded-full bg-maroon px-8 py-3 font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">
          {pending ? "Saving…" : id || resourceKey === "settings" ? "Save changes" : `Create ${singular}`}
        </button>
      </div>
    </form>
  );
}
