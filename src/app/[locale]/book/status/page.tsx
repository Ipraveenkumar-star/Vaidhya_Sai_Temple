import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { initPage } from "@/lib/page";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { StatusForm } from "./StatusForm";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Booking" });
  return { title: t("status.title"), robots: { index: false } };
}

export default async function BookingStatusPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Booking" });
  const b = await getTranslations({ locale, namespace: "Book" });
  return (
    <>
      <PageHeader locale={locale} title={t("status.title")} intro={t("status.intro")} />
      <DemoNote locale={locale} />
      <Section>{isSupabaseConfigured() ? <StatusForm /> : <Notice tone="warn">{b("notActive")}</Notice>}</Section>
    </>
  );
}
