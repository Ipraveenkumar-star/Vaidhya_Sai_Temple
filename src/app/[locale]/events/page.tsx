import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import type { EventItem } from "@/config/temple";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";
import { formatDate, formatTime, getIstNow } from "@/lib/time/ist";

type Props = { params: Promise<{ locale: string }> };
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "events");
export const revalidate = 300;

export default async function EventsPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Events" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content: { events } } = await loadSiteData();
  const today = getIstNow().date;
  const upcoming = events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date));

  const card = (e: EventItem, muted = false) => (
    <li key={e.id} className={`rounded-xl border border-gold/40 p-5 ${muted ? "bg-cream/60 text-ink-soft" : "bg-white/60"}`}>
      <time dateTime={e.date} className="text-sm font-semibold text-gold-text">
        {formatDate(e.date, locale)}{e.time ? ` · ${t("at")} ${formatTime(e.time, locale)}` : ""}
      </time>
      <h3 className="font-display text-lg font-semibold text-maroon">{e.title[locale]}</h3>
      <p>{e.summary[locale]}</p>
    </li>
  );

  return (
    <>
      <PageHeader locale={locale} title={n("events")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section title={t("upcomingTitle")}>
        {upcoming.length === 0 ? <Notice>{t("empty")}</Notice> : <ul className="grid gap-4">{upcoming.map((e) => card(e))}</ul>}
      </Section>
      {past.length > 0 && (
        <Section title={t("pastTitle")}><ul className="grid gap-4">{past.map((e) => card(e, true))}</ul></Section>
      )}
    </>
  );
}
