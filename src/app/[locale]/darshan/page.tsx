import { getTranslations } from "next-intl/server";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";
import { formatTime, getIstNow, weekdayName } from "@/lib/time/ist";

type Props = { params: Promise<{ locale: string }> };
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "darshan");
export const revalidate = 300;

export default async function DarshanPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Darshan" });
  const c = await getTranslations({ locale, namespace: "Common" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const dp = await getTranslations({ locale, namespace: "DailyPooja" });
  const { content: { openingHours } } = await loadSiteData();
  const { temple } = await loadSiteData();
  const today = getIstNow().weekday;
  const guidelines = t.raw("guidelines") as string[];
  // Monday first, Sunday last
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <>
      <PageHeader locale={locale} title={n("darshan")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section title={t("hoursTitle")}>
        {openingHours.length === 0 ? (
          <Notice>{c("detailsSoon")}</Notice>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gold/50 bg-white/60" role="region" aria-label={t("hoursTitle")} tabIndex={0}>
            <table className="w-full min-w-[32rem] text-left">
              <caption className="sr-only">{t("hoursTitle")}</caption>
              <thead className="bg-cream text-sm text-maroon">
                <tr><th scope="col" className="px-4 py-3">{t("day")}</th><th scope="col" className="px-4 py-3">{t("session1")}</th><th scope="col" className="px-4 py-3">{t("session2")}</th></tr>
              </thead>
              <tbody className="divide-y divide-gold/30">
                {order.map((d) => {
                  const row = openingHours.find((h) => h.weekday === d);
                  return (
                    <tr key={d} className={d === today ? "bg-gold-soft/30 font-semibold" : ""}>
                      <th scope="row" className="px-4 py-3 font-medium">{weekdayName(d, locale)}{d === today && <span className="ml-2 text-xs text-gold-text">({dp("today")})</span>}</th>
                      {[0, 1].map((i) => (
                        <td key={i} className="px-4 py-3">
                          {row?.sessions[i] ? `${formatTime(row.sessions[i].open, locale)} – ${formatTime(row.sessions[i].close, locale)}` : t("closed")}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!temple.verified.timings && <div className="mt-3"><Notice>{c("confirmWithTemple")}</Notice></div>}
      </Section>
      <Section title={t("specialTitle")}><p>{t("specialText")}</p></Section>
      <Section title={t("guidelinesTitle")}>
        <ul className="list-disc space-y-1 pl-6">{guidelines.map((g) => <li key={g}>{g}</li>)}</ul>
      </Section>
      <Section title={t("accessTitle")}><p>{t("accessText")}</p></Section>
    </>
  );
}
