import { getTranslations } from "next-intl/server";
import { MapEmbed } from "@/components/contact/MapEmbed";
import { DemoNote } from "@/components/ui/DemoNote";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Link } from "@/i18n/navigation";
import { loadSiteData } from "@/lib/content/load";
import { initPage, pageMetadata } from "@/lib/page";

type Props = { params: Promise<{ locale: string }> };
// Re-read the database at most every 5 minutes, so staff edits appear on the public site shortly after saving.
export const revalidate = 300;
export const generateMetadata = ({ params }: Props) => pageMetadata(params, "contact");

export default async function ContactPage({ params }: Props) {
  const locale = await initPage(params);
  const t = await getTranslations({ locale, namespace: "Contact" });
  const c = await getTranslations({ locale, namespace: "Common" });
  const n = await getTranslations({ locale, namespace: "Nav" });
  const { temple } = await loadSiteData();
  const a = temple.address;
  const address = [a.line1[locale], a.city, a.state, a.postcode].filter(Boolean).join(", ");
  const phoneHref = temple.contact.phone.replace(/[^\d+]/g, "");
  const waHref = temple.contact.whatsapp.replace(/\D/g, "");
  const q = temple.map.query.trim();

  const row = (label: string, value: React.ReactNode) => (
    <div className="rounded-xl border border-gold/50 bg-white/60 p-5">
      <dt className="text-sm font-semibold text-gold-text">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );

  return (
    <>
      <PageHeader locale={locale} title={n("contact")} intro={t("intro")} />
      <DemoNote locale={locale} />
      <Section>
        <dl className="grid gap-4 md:grid-cols-2">
          {row(t("addressTitle"), <address className="not-italic">{address || c("notSupplied")}{!temple.verified.address && <span className="mt-2 block text-sm text-gold-text">{c("confirmWithTemple")}</span>}</address>)}
          {row(t("phoneTitle"), temple.contact.phone ? <a className="underline" href={`tel:${phoneHref}`}>{temple.contact.phone}</a> : c("notSupplied"))}
          {row(t("emailTitle"), temple.contact.email ? <a className="underline" href={`mailto:${temple.contact.email}`}>{temple.contact.email}</a> : c("notSupplied"))}
          {row(t("whatsappTitle"), waHref ? <a className="underline" href={`https://wa.me/${waHref}`} target="_blank" rel="noopener noreferrer">{temple.contact.whatsapp} <span className="sr-only">({c("opensIn")})</span></a> : c("notSupplied"))}
        </dl>
      </Section>
      <Section title={t("mapTitle")}>
        {q ? (
          <>
            <MapEmbed query={q} showLabel={t("showMap")} privacy={t("mapPrivacy")} frameTitle={t("mapFrameTitle")} />
            <div className="mt-3 flex flex-wrap gap-3">
              <a className="rounded-full border border-maroon px-5 py-2 text-sm font-semibold text-maroon hover:bg-cream" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`}>{t("openMaps")} <span className="sr-only">({c("opensIn")})</span></a>
              <a className="rounded-full bg-maroon px-5 py-2 text-sm font-semibold text-ivory hover:bg-maroon-deep" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`}>{t("directions")} <span className="sr-only">({c("opensIn")})</span></a>
            </div>
            {!temple.map.coordinatesVerified && <div className="mt-3"><Notice>{t("mapUnverified")}</Notice></div>}
          </>
        ) : <Notice>{c("notSupplied")}</Notice>}
      </Section>
      <Section title={t("reachTitle")}>
        <p>{t("reachText")}</p>
        <p className="mt-3"><Link href="/darshan" className="font-medium text-gold-text underline underline-offset-4">{t("hoursLink")}</Link></p>
      </Section>
      <Section title={t("enquiryTitle")}><Notice>{t("enquiryText")}</Notice></Section>
    </>
  );
}
