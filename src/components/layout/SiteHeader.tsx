"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Link } from "@/i18n/navigation";
import { MAIN_NAV, PAGES } from "@/config/pages";
import type { Locale } from "@/i18n/routing";

export function SiteHeader({ names }: { names: Record<Locale, string> }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);
  const btnGold = "rounded-full bg-gold px-5 py-2 text-sm font-semibold text-maroon-deep hover:bg-gold-soft";
  const btnLine = "rounded-full border border-maroon px-5 py-2 text-sm font-semibold text-maroon hover:bg-cream";

  return (
    <header className="sticky top-0 z-40 border-b border-gold/60 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex min-w-0 items-center gap-3" onClick={close}>
          <Logo label={t("Common.logoPlaceholder")} />
          <span className="font-display text-base font-semibold leading-snug text-maroon sm:text-lg">{names[locale]}</span>
        </Link>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher />
          <Link href="/book" className={btnLine}>{t("Common.bookPooja")}</Link>
          <Link href="/donate" className={btnGold}>{t("Common.donate")}</Link>
        </div>

        <button
          type="button"
          className="rounded-md border border-maroon px-3 py-2 text-sm font-medium text-maroon lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? t("Common.closeMenu") : t("Common.menu")}
        </button>
      </div>

      {/* Desktop navigation */}
      <nav aria-label={t("Nav.primary")} className="hidden border-t border-gold/30 lg:block">
        <ul className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-6 gap-y-1 px-4 py-2 text-sm font-medium text-ink">
          {MAIN_NAV.map((slug) => (
            <li key={slug}>
              <Link href={`/${slug}`} className="rounded px-1 py-1 hover:text-maroon hover:underline hover:decoration-gold hover:underline-offset-4">
                {t(`Nav.${PAGES[slug]}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Mobile / tablet menu */}
      {open && (
        <div id="mobile-menu" className="border-t border-gold/40 bg-ivory px-4 pb-6 pt-4 lg:hidden">
          <LanguageSwitcher />
          <nav aria-label={t("Nav.primary")} className="mt-4">
            <ul className="grid gap-1">
              {MAIN_NAV.map((slug) => (
                <li key={slug}>
                  <Link href={`/${slug}`} onClick={close} className="block rounded-md px-3 py-3 text-base font-medium text-ink hover:bg-cream">
                    {t(`Nav.${PAGES[slug]}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/book" onClick={close} className={btnLine}>{t("Common.bookPooja")}</Link>
            <Link href="/donate" onClick={close} className={btnGold}>{t("Common.donate")}</Link>
          </div>
        </div>
      )}
    </header>
  );
}
