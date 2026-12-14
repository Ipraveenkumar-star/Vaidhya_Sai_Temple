"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cancelBooking, lookupBooking, type LookupState } from "../actions";

const input = "mt-1 w-full rounded-lg border border-gold bg-white px-4 py-3 text-base";
const BADGE: Record<string, string> = {
  pending: "border-gold bg-gold-soft/40 text-gold-text",
  confirmed: "border-maroon bg-maroon text-ivory",
  rejected: "border-ink-soft/50 bg-white text-ink-soft",
  cancelled: "border-ink-soft/50 bg-white text-ink-soft",
  completed: "border-maroon bg-white text-maroon",
};

export function StatusForm() {
  const t = useTranslations("Booking");
  const locale = useLocale();
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupBooking, {});
  const [cancelState, cancelAction, cancelling] = useActionState<LookupState, FormData>(cancelBooking, {});
  const [asking, setAsking] = useState(false);

  // After a cancel attempt, show its outcome; otherwise show the lookup.
  const shown = cancelState.status ? cancelState : state;
  const result = shown.result;
  const errorKey = shown.status === "error" ? shown.errorKey : undefined;
  const canCancel = result && (result.status === "pending" || result.status === "confirmed") && shown.status !== "cancelled";

  return (
    <div>
      <form action={action} className="grid gap-4" noValidate onSubmit={() => setAsking(false)}>
        <input type="hidden" name="language" value={locale} />
        <div>
          <label htmlFor="reference" className="font-medium">{t("status.reference")}</label>
          <input id="reference" name="reference" type="text" autoComplete="off" autoCapitalize="characters" placeholder="SAI-1A2B3C4D" required defaultValue={state.typed?.reference ?? ""} key={`r-${state.typed?.reference ?? ""}-${state.status ?? ""}`} className={input} />
        </div>
        <div>
          <label htmlFor="phone" className="font-medium">{t("status.phone")}</label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={state.typed?.phone ?? ""} key={`p-${state.typed?.phone ?? ""}-${state.status ?? ""}`} className={input} />
        </div>
        {errorKey && <p role="alert" className="rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-maroon-deep">{t(`errors.${errorKey}`)}</p>}
        <div><button type="submit" disabled={pending} className="rounded-full bg-maroon px-8 py-3 font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">{pending ? t("status.checking") : t("status.check")}</button></div>
      </form>

      {result && (
        <section aria-live="polite" className="mt-8 rounded-2xl border-2 border-gold bg-cream p-6" data-testid="status-result">
          <p className="font-display text-2xl font-semibold tracking-wider text-maroon">{result.reference}</p>
          <p className="mt-2"><span className={`inline-block rounded-full border px-3 py-1 text-sm font-semibold ${BADGE[result.status]}`}>{t(`status.labels.${result.status}`)}</span></p>
          <p className="mt-3">{shown.status === "cancelled" ? t("status.cancelledOk") : t(`status.explain.${result.status}`)}</p>
          <dl className="mt-4 grid gap-1">
            <div><dt className="inline font-medium">{t("status.pooja")}: </dt><dd className="inline">{result.pooja}</dd></div>
            <div><dt className="inline font-medium">{t("status.when")}: </dt><dd className="inline">{result.when}</dd></div>
          </dl>
          {result.note && <p className="mt-4 rounded-lg border-l-4 border-gold bg-white/70 px-4 py-3"><strong>{t("status.temple")}:</strong> {result.note}</p>}

          {canCancel && (
            <div className="mt-6">
              {!asking ? (
                <button type="button" onClick={() => setAsking(true)} className="rounded-full border border-maroon px-5 py-2 font-semibold text-maroon hover:bg-ivory">{t("status.cancel")}</button>
              ) : (
                <form action={cancelAction} className="rounded-lg border border-maroon/40 bg-white/70 p-4">
                  <input type="hidden" name="language" value={locale} />
                  <input type="hidden" name="reference" value={shown.reference ?? result.reference} />
                  <input type="hidden" name="phone" value={shown.phone ?? ""} />
                  <p role="alert" className="font-medium text-maroon-deep">{t("status.cancelAsk")}</p>
                  <div className="mt-3 flex gap-3">
                    <button type="submit" disabled={cancelling} className="rounded-full bg-maroon px-5 py-2 font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">{t("status.cancelYes")}</button>
                    <button type="button" onClick={() => setAsking(false)} className="rounded-full border border-maroon px-5 py-2 font-semibold text-maroon hover:bg-cream">{t("status.cancelKeep")}</button>
                  </div>
                </form>
              )}
            </div>
          )}
          <p className="mt-6"><Link href="/book" className="font-medium text-maroon underline underline-offset-4">{t("status.back")}</Link></p>
        </section>
      )}
    </div>
  );
}
