import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getSiteMode } from "@/config/temple";
import { Link } from "@/i18n/navigation";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";
import { formatRupees } from "@/lib/time/ist";

type Props = { params: Promise<{ locale: string }> };
// Re-read the database at most every 5 minutes, so staff edits appear on the public site shortly after saving.
export const revalidate = 300;
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "poojas");

export default async function PoojasPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Poojas" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content: { poojas } } = await loadSiteData();

  return (
    <>
      <PageHeader locale={locale} title={n("poojas")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section>
        {poojas.length === 0 ? (
          <Notice>{t("empty")}</Notice>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2">
            {poojas.map((p) => (
              <li key={p.id} className="flex flex-col rounded-2xl border border-gold/50 bg-white/60 p-6">
                <h2 className="font-display text-xl font-semibold text-maroon">{p.name[locale]}</h2>
                <p className="mt-2 flex-1 text-ink-soft">{p.description[locale]}</p>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div><dt className="text-ink-soft">{t("offering")}</dt><dd className="font-semibold">{p.offeringPaise === null ? t("noFixed") : formatRupees(p.offeringPaise, locale)}</dd></div>
                  <div><dt className="text-ink-soft">{t("duration")}</dt><dd className="font-semibold">{t("minutes", { n: p.durationMin })}</dd></div>
                </dl>
                <p className="mt-3 text-sm font-medium text-gold-text">{p.requiresBooking ? t("needsRequest") : t("walkIn")}</p>
                {p.requiresBooking && <Link href="/book" className="mt-4 inline-block self-start rounded-full bg-maroon px-5 py-2 text-sm font-semibold text-ivory hover:bg-maroon-deep">{t("bookCta")}</Link>}
              </li>
            ))}
          </ul>
        )}
        {getSiteMode() === "demo" && <p className="mt-4 text-sm text-gold-text">{t("demoAmounts")}</p>}
      </Section>
    </>
  );
}
