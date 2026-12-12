import { getTranslations } from "next-intl/server";
import { getSiteMode } from "@/config/temple";

/** Always-visible honesty banners. The demo banner can never be missed on a demo build. */
export async function Banners({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "Banner" });
  const demo = getSiteMode() === "demo";
  return (
    <div>
      {demo && (
        <p role="note" className="bg-maroon-deep px-4 py-2 text-center text-sm font-medium text-gold-soft">
          {t("demo")}
        </p>
      )}
      {demo && locale !== "en" && (
        <p role="note" className="bg-cream px-4 py-1.5 text-center text-xs text-ink-soft">
          {t("translation")}
        </p>
      )}
    </div>
  );
}
