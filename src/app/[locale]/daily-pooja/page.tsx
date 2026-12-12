import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";
import { formatTime, getIstNow, weekdayName } from "@/lib/time/ist";

type Props = { params: Promise<{ locale: string }> };
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "dailyPooja");
export const revalidate = 300;

export default async function DailyPoojaPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "DailyPooja" });
  const c = await getTranslations({ locale, namespace: "Common" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { content: { schedule } } = await loadSiteData();
  const { temple } = await loadSiteData();
  const today = getIstNow().weekday;
  const rows = [...schedule].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <>
      <PageHeader locale={locale} title={n("dailyPooja")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section>
        {rows.length === 0 ? (
          <Notice>{t("empty")}</Notice>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gold/50 bg-white/60" role="region" aria-label={n("dailyPooja")} tabIndex={0}>
            <table className="w-full min-w-[30rem] text-left">
              <caption className="sr-only">{n("dailyPooja")}</caption>
              <thead className="bg-cream text-sm text-maroon">
                <tr><th scope="col" className="px-4 py-3">{t("tableTime")}</th><th scope="col" className="px-4 py-3">{t("tableName")}</th><th scope="col" className="px-4 py-3">{t("tableDays")}</th></tr>
              </thead>
              <tbody className="divide-y divide-gold/30">
                {rows.map((r) => {
                  const isToday = !r.days || r.days.includes(today);
                  return (
                    <tr key={r.id} className={isToday ? "bg-gold-soft/30" : "text-ink-soft"}>
                      <td className="px-4 py-3 font-semibold text-maroon">{formatTime(r.time, locale)}</td>
                      <td className="px-4 py-3">{r.title[locale]}{isToday && <span className="ml-2 rounded-full bg-maroon px-2 py-0.5 text-xs text-ivory">{t("today")}</span>}</td>
                      <td className="px-4 py-3">{r.days ? t("onlyOn", { days: r.days.map((d) => weekdayName(d, locale)).join(", ") }) : t("everyDay")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!temple.verified.timings && <div className="mt-3"><Notice>{c("confirmWithTemple")}</Notice></div>}
      </Section>
    </>
  );
}
