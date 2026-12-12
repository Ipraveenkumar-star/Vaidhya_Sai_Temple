import Image from "next/image";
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
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "gallery");

const CATEGORIES = ["temple", "pooja", "events", "festivals"] as const;

export default async function GalleryPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Gallery" });
  const c = await getTranslations({ locale, namespace: "Common" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content: { gallery } } = await loadSiteData();

  return (
    <>
      <PageHeader locale={locale} title={n("gallery")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section>
        {gallery.length === 0 ? <Notice>{t("empty")}</Notice> : gallery.some((g) => !g.imageUrl) ? <Notice>{t("note")}</Notice> : null}
      </Section>
      {CATEGORIES.map((cat) => {
        const items = gallery.filter((g) => g.category === cat);
        if (items.length === 0) return null;
        return (
          <Section key={cat} id={cat} title={t(`categories.${cat}`)}>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {items.map((g) => (
                <li key={g.id}>
                  <figure>
                    {g.imageUrl ? (
                      <Image src={g.imageUrl} alt={g.alt?.[locale] || g.caption[locale]} width={640} height={480} sizes="(min-width: 768px) 33vw, 50vw" className="aspect-[4/3] w-full rounded-xl border border-gold/50 object-cover" />
                    ) : (
                      <div role="img" aria-label={g.caption[locale]} className="flex aspect-[4/3] items-center justify-center rounded-xl border border-gold/50 bg-gradient-to-br from-cream to-gold-soft/60 text-sm text-gold-text">{c("photoPlaceholder")}</div>
                    )}
                    <figcaption className="mt-1 text-sm text-ink-soft">{g.caption[locale]}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
    </>
  );
}
