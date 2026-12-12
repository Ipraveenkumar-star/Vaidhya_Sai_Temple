import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { isLocale, type Locale } from "@/i18n/routing";

/** Validates the language in the address and tells next-intl which language this page uses. */
export async function initPage(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return locale;
}

/** Page <title> from the "Nav" translations, e.g. navKey "about". */
export async function pageMetadata(params: Promise<{ locale: string }>, navKey: string): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "Nav" });
  return { title: t(navKey) };
}
