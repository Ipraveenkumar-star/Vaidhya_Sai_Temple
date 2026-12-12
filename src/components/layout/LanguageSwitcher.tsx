"use client";

import { useLocale, useTranslations } from "next-intl";
import { saveLocaleChoice } from "@/i18n/cookie";
import { Link, usePathname } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";

const LABELS: Record<Locale, string> = { ta: "தமிழ்", en: "English", hi: "हिन्दी" };

export function LanguageSwitcher() {
  const t = useTranslations("Common");
  const pathname = usePathname();
  const current = useLocale();

  return (
    <div role="group" aria-label={t("language")} className="inline-flex overflow-hidden rounded-full border border-gold/70 bg-ivory text-sm">
      {locales.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          lang={l}
          hrefLang={l}
          onClick={() => saveLocaleChoice(l)}
          aria-current={l === current ? "true" : undefined}
          className={
            "px-3 py-1.5 font-medium " +
            (l === current ? "bg-maroon text-ivory" : "text-maroon hover:bg-cream")
          }
        >
          {LABELS[l]}
        </Link>
      ))}
    </div>
  );
}
