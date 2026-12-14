"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { BookablePooja } from "@/lib/booking/slots";
import { submitBooking, type BookingState } from "./actions";

const input = "mt-1 w-full rounded-lg border border-gold bg-white px-4 py-3 text-base";

export function BookingForm({ poojas, requestKey }: { poojas: BookablePooja[]; requestKey: string }) {
  const t = useTranslations("Booking");
  const tp = useTranslations("Poojas");
  const locale = useLocale();
  const [state, action, pending] = useActionState<BookingState, FormData>(submitBooking, {});
  // One key per page load (made by the server). A double-click or a retry reuses it, so the temple never gets two requests.
  const raw = state.submitted;
  const fe = state.fieldErrors ?? {};
  const [poojaId, setPoojaId] = useState<string>(poojas.length === 1 ? poojas[0].id : "");
  const chosen = poojas.find((p) => p.id === poojaId);

  if (state.status === "ok" && state.receipt) {
    const r = state.receipt;
    return (
      <div role="status" className="rounded-2xl border-2 border-gold bg-cream p-6">
        <h2 className="font-display text-2xl font-semibold text-maroon">{t("success.title")}</h2>
        <p className="mt-2 font-medium">{t("success.text")}</p>
        <p className="mt-5 text-sm text-ink-soft">{t("success.reference")}</p>
        <p data-testid="reference" className="font-display text-4xl font-semibold tracking-wider text-maroon">{r.reference}</p>
        <dl className="mt-4 grid gap-1">
          <div><dt className="inline font-medium">{t("success.pooja")}: </dt><dd className="inline">{r.pooja}</dd></div>
          <div><dt className="inline font-medium">{t("success.when")}: </dt><dd className="inline">{r.when}</dd></div>
        </dl>
        <p className="mt-4 rounded-lg border-l-4 border-maroon bg-white/70 px-4 py-3 text-sm">{t("success.keepSafe")}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/book/status" className="rounded-full bg-maroon px-6 py-3 font-semibold text-ivory hover:bg-maroon-deep">{t("success.checkStatus")}</Link>
          <a href={`/${locale}/book`} className="rounded-full border border-maroon px-6 py-3 font-semibold text-maroon hover:bg-ivory">{t("success.another")}</a>
        </div>
      </div>
    );
  }

  const val = (name: string): string => raw?.[name]?.[0] ?? "";
  const errText = (k: string | undefined) => (k ? t(`errors.${k}`) : "");
  const fieldErr = (f: keyof typeof fe, id: string) => fe[f] && <p id={`${id}-err`} className="mt-1 text-sm font-medium text-maroon-deep">{errText(fe[f])}</p>;
  const hasErrors = Object.keys(fe).length > 0 || state.errorKey;

  return (
    <form action={action} className="grid gap-8" noValidate>
      {hasErrors && (
        <div role="alert" className="rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-maroon-deep">
          {state.errorKey ? errText(state.errorKey) : t("errors.summary")}
        </div>
      )}

      <fieldset>
        <legend className="font-display text-xl font-semibold text-maroon">{t("step1")}</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {poojas.map((p) => (
            <label key={p.id} className={"flex cursor-pointer gap-3 rounded-xl border-2 p-4 " + (poojaId === p.id ? "border-maroon bg-cream" : "border-gold/50 bg-white/60 hover:bg-cream/60")}>
              <input type="radio" name="poojaChoice" value={p.id} checked={poojaId === p.id} onChange={() => setPoojaId(p.id)} className="mt-1 h-5 w-5 accent-maroon" />
              <span>
                <span className="block font-semibold text-maroon">{p.name}</span>
                <span className="block text-sm text-ink-soft">{tp("minutes", { n: p.durationMin })}{p.offering ? ` · ${p.offering}` : ""}</span>
                {p.description && <span className="mt-1 block text-sm text-ink-soft">{p.description}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset aria-describedby={fe.slot ? "slot-err" : undefined}>
        <legend className="font-display text-xl font-semibold text-maroon">{t("step2")}</legend>
        {!chosen ? (
          <p className="mt-2 text-ink-soft">{t("chooseFirst")}</p>
        ) : (
          <div className="mt-3 grid gap-2">
            {chosen.slots.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-gold/50 bg-white/60 px-4 py-3 hover:bg-cream/60">
                <span className="flex items-center gap-3">
                  <input type="radio" name="slotId" value={s.id} defaultChecked={val("slotId") === s.id} key={`${s.id}${raw ? "r" : "i"}`} className="h-5 w-5 accent-maroon" />
                  <span>{s.label}</span>
                </span>
                <span className="text-sm text-gold-text">{t("placesLeft", { n: s.left })}</span>
              </label>
            ))}
          </div>
        )}
        {fieldErr("slot", "slot")}
      </fieldset>

      <fieldset>
        <legend className="font-display text-xl font-semibold text-maroon">{t("step3")}</legend>
        <div className="mt-3 grid gap-4">
          <div>
            <label htmlFor="name" className="font-medium">{t("fields.name")} <span aria-hidden="true" className="text-maroon">*</span></label>
            <input id="name" name="name" type="text" autoComplete="name" required defaultValue={val("name")} key={`n${raw ? "r" : "i"}`} className={input} aria-invalid={!!fe.name} aria-describedby={fe.name ? "name-err" : undefined} />
            {fieldErr("name", "name")}
          </div>
          <div>
            <label htmlFor="phone" className="font-medium">{t("fields.phone")} <span aria-hidden="true" className="text-maroon">*</span></label>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={val("phone")} key={`p${raw ? "r" : "i"}`} className={input} aria-invalid={!!fe.phone} aria-describedby={fe.phone ? "phone-err" : "phone-help"} />
            <p id="phone-help" className="mt-1 text-sm text-ink-soft">{t("fields.phoneHelp")}</p>
            {fieldErr("phone", "phone")}
          </div>
          <div>
            <label htmlFor="email" className="font-medium">{t("fields.email")}</label>
            <input id="email" name="email" type="email" autoComplete="email" defaultValue={val("email")} key={`e${raw ? "r" : "i"}`} className={input} aria-invalid={!!fe.email} aria-describedby={fe.email ? "email-err" : undefined} />
            {fieldErr("email", "email")}
          </div>
          <div>
            <label htmlFor="note" className="font-medium">{t("fields.note")}</label>
            <textarea id="note" name="note" rows={3} defaultValue={val("note")} key={`t${raw ? "r" : "i"}`} className={input} aria-invalid={!!fe.note} aria-describedby={fe.note ? "note-err" : "note-help"} />
            <p id="note-help" className="mt-1 text-sm text-ink-soft">{t("fields.noteHelp")}</p>
            {fieldErr("note", "note")}
          </div>
          <div>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="understand" defaultChecked={raw ? val("understand") === "on" : false} key={`u${raw ? "r" : "i"}`} className="mt-1 h-5 w-5 accent-maroon" aria-invalid={!!fe.consent} aria-describedby={fe.consent ? "consent-err" : undefined} />
              <span>{t("fields.understand")}</span>
            </label>
            {fieldErr("consent", "consent")}
          </div>
        </div>
      </fieldset>

      {/* Hidden from people; simple bots fill every box. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", height: 0, overflow: "hidden" }}>
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <input type="hidden" name="language" value={locale} />
      <input type="hidden" name="idempotencyKey" value={requestKey} />

      <div>
        <button type="submit" disabled={pending} className="rounded-full bg-maroon px-8 py-3 text-lg font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">
          {pending ? t("sending") : t("submit")}
        </button>
      </div>
    </form>
  );
}
