import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Link } from "@/i18n/navigation";
import { initPage, pageMetadata } from "@/lib/page";

type Props = { params: Promise<{ locale: string }> };
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "book");

export default async function BookPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Book" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const steps = ["step1", "step2", "step3"] as const;
  const statuses = ["pending", "confirmed", "declined"] as const;

  return (
    <>
      <PageHeader locale={locale} title={n("book")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section><Notice tone="warn">{t("notActive")}</Notice></Section>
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
          <Link href="/poojas" className="rounded-full bg-maroon px-6 py-3 font-semibold text-ivory hover:bg-maroon-deep">{t("viewPoojas")}</Link>
          <Link href="/contact" className="rounded-full border border-maroon px-6 py-3 font-semibold text-maroon hover:bg-cream">{t("contactTemple")}</Link>
        </div>
      </Section>
    </>
  );
}
