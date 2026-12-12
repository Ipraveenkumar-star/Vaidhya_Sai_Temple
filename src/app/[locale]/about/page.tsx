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
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "about");

export default async function AboutPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "About" });
  const c = await getTranslations({ locale, namespace: "Common" });
  const { temple } = await loadSiteData();
  const values = ["prayer", "service", "community"] as const;

  return (
    <>
      <PageHeader locale={locale} title={(await getTranslations({ locale, namespace: "Nav" }))("about")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section title={t("storyTitle")}>
        <p className="text-lg">{t("storyText")}</p>
        {!temple.verified.history && <div className="mt-4"><Notice>{c("confirmWithTemple")}</Notice></div>}
      </Section>
      <Section title={t("teachingsTitle")}>
        <blockquote className="rounded-xl border-l-4 border-gold bg-cream p-6 font-display text-xl text-maroon">{t("teachingsText")}</blockquote>
      </Section>
      <Section title={t("valuesTitle")}>
        <ul className="grid gap-4 md:grid-cols-3">
          {values.map((v) => (
            <li key={v} className="rounded-xl border border-gold/50 bg-white/60 p-5">
              <h3 className="font-display text-lg font-semibold text-maroon">{t(`values.${v}`)}</h3>
              <p className="mt-1 text-ink-soft">{t(`values.${v}Text`)}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t("teamTitle")}>
        <p className="text-ink-soft">{t("teamText")}</p>
      </Section>
    </>
  );
}
