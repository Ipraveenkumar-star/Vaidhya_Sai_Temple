import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { initPage, pageMetadata } from "@/lib/page";

type Props = { params: Promise<{ locale: string }> };
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "policies");

const POLICIES = ["privacy", "terms", "booking", "donations", "accessibility"] as const;

export default async function PoliciesPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Policies" });
  const n = await getTranslations({ locale, namespace: "Nav" });

  return (
    <>
      <PageHeader locale={locale} title={n("policies")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section><Notice tone="warn">{t("draft")}</Notice></Section>
      {POLICIES.map((p) => (
        <Section key={p} id={p} title={t(`${p}.title`)}>
          <ul className="list-disc space-y-2 pl-6">{(t.raw(`${p}.items`) as string[]).map((i) => <li key={i}>{i}</li>)}</ul>
        </Section>
      ))}
    </>
  );
}
