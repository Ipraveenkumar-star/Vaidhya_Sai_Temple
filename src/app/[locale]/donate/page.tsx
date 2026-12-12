import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";

type Props = { params: Promise<{ locale: string }> };
// Re-read the database at most every 5 minutes, so staff edits appear on the public site shortly after saving.
export const revalidate = 300;
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "donate");

export default async function DonatePage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Donate" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content: { donationCategories } } = await loadSiteData();

  return (
    <>
      <PageHeader locale={locale} title={n("donate")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section><Notice tone="warn">{t("notActive")}</Notice></Section>
      <Section title={t("categoriesTitle")}>
        {donationCategories.length === 0 ? (
          <Notice>{t("empty")}</Notice>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {donationCategories.map((d) => (
              <li key={d.id} className="rounded-xl border border-gold/50 bg-white/60 p-5">
                <h3 className="font-display text-lg font-semibold text-maroon">{d.name[locale]}</h3>
                <p className="text-ink-soft">{d.description[locale]}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title={t("safetyTitle")}><Notice tone="warn">{t("safetyText")}</Notice></Section>
      <Section title={t("receiptsTitle")}><p>{t("receiptsText")}</p></Section>
    </>
  );
}
