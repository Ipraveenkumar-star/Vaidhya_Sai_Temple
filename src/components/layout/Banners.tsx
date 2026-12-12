import { getTranslations } from "next-intl/server";
import { getSiteMode } from "@/config/temple";
<<<<<<< HEAD

/** Always-visible honesty banners. The demo banner can never be missed on a demo build. */
export async function Banners({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "Banner" });
  const demo = getSiteMode() === "demo";
=======
import { loadSiteData } from "@/lib/content/load";
import { isLocale } from "@/i18n/routing";

/**
 * Always-visible honesty banners.
 *  - Demo build: a DEMO banner on every page, and a "draft translation" note in Tamil/Hindi.
 *  - Launch build: a notice in any language that the temple has not fully approved yet.
 */
export async function Banners({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "Banner" });
  const demo = getSiteMode() === "demo";
  const { approved } = await loadSiteData();
  const unapproved = isLocale(locale) && !approved[locale];
  const showTranslationNote = demo ? locale !== "en" : unapproved;
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
  return (
    <div>
      {demo && (
        <p role="note" className="bg-maroon-deep px-4 py-2 text-center text-sm font-medium text-gold-soft">
          {t("demo")}
        </p>
      )}
<<<<<<< HEAD
      {demo && locale !== "en" && (
        <p role="note" className="bg-cream px-4 py-1.5 text-center text-xs text-ink-soft">
          {t("translation")}
=======
      {showTranslationNote && (
        <p role="note" className="bg-cream px-4 py-1.5 text-center text-xs text-ink-soft">
          {demo ? t("translation") : t("unapproved")}
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
        </p>
      )}
    </div>
  );
}
