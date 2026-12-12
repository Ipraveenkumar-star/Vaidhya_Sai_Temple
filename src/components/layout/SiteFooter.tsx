import { loadSiteData } from "@/lib/content/load";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MAIN_NAV, PAGES } from "@/config/pages";
import type { Locale } from "@/i18n/routing";

export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale });
  const { temple } = await loadSiteData();
  const a = temple.address;
  const line = [a.line1[locale], a.city, a.state, a.postcode].filter(Boolean).join(", ");

  return (
    <footer className="mt-20 bg-maroon-deep text-ivory">
      <div className="gold-rule" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-xl font-semibold text-gold-soft">{temple.name[locale]}</p>
          <h2 className="mt-4 text-sm font-semibold uppercase tracking-wide text-gold-soft">{t("Footer.address")}</h2>
          <address className="mt-1 not-italic text-ivory/90">{line || "—"}</address>
          {!temple.verified.address && <p className="mt-1 text-sm text-gold-soft">{t("Footer.addressUnverified")}</p>}
          {temple.contact.phone && <p className="mt-2"><a className="underline" href={`tel:${temple.contact.phone.replace(/\s/g, "")}`}>{temple.contact.phone}</a></p>}
          {temple.contact.email && <p><a className="underline" href={`mailto:${temple.contact.email}`}>{temple.contact.email}</a></p>}
        </div>
        <nav aria-label={t("Footer.explore")}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gold-soft">{t("Footer.explore")}</h2>
          <ul className="mt-2 grid gap-1">
            {MAIN_NAV.map((slug) => (
              <li key={slug}><Link href={`/${slug}`} className="hover:underline">{t(`Nav.${PAGES[slug]}`)}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("Footer.legal")}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gold-soft">{t("Footer.legal")}</h2>
          <ul className="mt-2 grid gap-1">
            <li><Link href="/policies" className="hover:underline">{t("Nav.policies")}</Link></li>
            <li><Link href="/donate" className="hover:underline">{t("Nav.donate")}</Link></li>
            <li><Link href="/book" className="hover:underline">{t("Nav.book")}</Link></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-gold/30 px-4 py-4 text-center text-sm text-ivory/70">{t("Footer.rights")}</p>
    </footer>
  );
}
