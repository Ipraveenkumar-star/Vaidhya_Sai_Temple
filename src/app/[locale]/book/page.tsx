import { randomUUID } from "node:crypto";
import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Link } from "@/i18n/navigation";
import { loadOpenSlots } from "@/lib/booking/load";
import { groupBookable } from "@/lib/booking/slots";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";
import { getSecretKey } from "@/lib/supabase/env";
import { formatRupees, getIstNow } from "@/lib/time/ist";
import { BookingForm } from "./BookingForm";

type Props = { params: Promise<{ locale: string }> };
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "book");
// Availability changes all the time, so this page is never cached.
export const dynamic = "force-dynamic";

export default async function BookPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Book" });
  const bk = await getTranslations({ locale, namespace: "Booking" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content, source } = await loadSiteData();
  const steps = ["step1", "step2", "step3"] as const;
  const statuses = ["pending", "confirmed", "declined"] as const;

  // The form needs the database AND our server key (which creates the request).
  const bookingEnabled = source === "database" && getSecretKey() !== "";
  const slots = bookingEnabled ? await loadOpenSlots() : [];
  const bookable = groupBookable(
    content.poojas.filter((p) => p.requiresBooking).map((p) => ({
      id: p.id, name: p.name[locale], description: p.description[locale], durationMin: p.durationMin,
      offering: p.offeringPaise === null ? null : formatRupees(p.offeringPaise, locale),
    })),
    slots, getIstNow().date, locale,
  );

  return (
    <>
      <PageHeader locale={locale} title={n("book")} intro={t("intro")} />
      <DemoNote locale={locale} />

      {bookingEnabled ? (
        bookable.length > 0 ? (
          <Section title={bk("formTitle")}><BookingForm poojas={bookable} requestKey={randomUUID()} /></Section>
        ) : (
          <Section><Notice tone="warn">{t("noDatesOpen")}</Notice></Section>
        )
      ) : (
        <Section><Notice tone="warn">{t("notActive")}</Notice></Section>
      )}

      <Section title={t("stepsTitle")}>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s} className="rounded-xl border border-gold/50 bg-white/60 p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-maroon font-semibold text-ivory" aria-hidden="true">{i + 1}</span>
              <p className="mt-3">{t(s)}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={t("statusTitle")}>
        <ul className="grid gap-2">{statuses.map((s) => <li key={s} className="rounded-lg bg-cream px-4 py-3">{t(s)}</li>)}</ul>
      </Section>
      <Section>
        <div className="flex flex-wrap gap-3">
          <Link href="/book/status" className="rounded-full bg-maroon px-6 py-3 font-semibold text-ivory hover:bg-maroon-deep">{t("statusLink")}</Link>
          <Link href="/poojas" className="rounded-full border border-maroon px-6 py-3 font-semibold text-maroon hover:bg-cream">{t("viewPoojas")}</Link>
          <Link href="/contact" className="rounded-full border border-maroon px-6 py-3 font-semibold text-maroon hover:bg-cream">{t("contactTemple")}</Link>
        </div>
      </Section>
    </>
  );
}
