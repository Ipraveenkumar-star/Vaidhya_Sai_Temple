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
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "bhajans");

const LANG_NAMES = { ta: "தமிழ்", en: "English", hi: "हिन्दी" } as const;

export default async function BhajansPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Bhajans" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content: { songs } } = await loadSiteData();

  return (
    <>
      <PageHeader locale={locale} title={n("bhajans")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section>
        {songs.length === 0 ? <Notice>{t("empty")}</Notice> : (
          <ul className="grid gap-4">
            {songs.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-white/60 p-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-maroon">{s.title[locale]}</h2>
                  <p className="text-sm text-ink-soft">
                    {t(`kinds.${s.kind}`)} · {t("languagesLabel")}: {s.languages.map((l) => LANG_NAMES[l]).join(", ")}
                  </p>
                </div>
                <span className="rounded-full bg-cream px-3 py-1 text-sm text-ink-soft">{t("audioSoon")}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4"><Notice>{t("note")}</Notice></div>
      </Section>
    </>
  );
}
