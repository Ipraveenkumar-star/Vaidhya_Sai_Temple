"use client";

import Link from "next/link";
import { saveLocaleChoice } from "@/i18n/cookie";
import type { Locale } from "@/i18n/routing";

const OPTIONS: { locale: Locale; native: string; pick: string }[] = [
  { locale: "ta", native: "தமிழ்", pick: "தமிழில் தொடரவும்" },
  { locale: "en", native: "English", pick: "Continue in English" },
  { locale: "hi", native: "हिन्दी", pick: "हिन्दी में जारी रखें" },
];

export function LanguageCards() {
  return (
    <ul className="mt-10 grid gap-4 sm:grid-cols-3">
      {OPTIONS.map((o) => (
        <li key={o.locale}>
          <Link
            href={`/${o.locale}`}
            lang={o.locale}
            onClick={() => saveLocaleChoice(o.locale)}
            className="lift block rounded-2xl border-2 border-gold bg-ivory px-6 py-8 text-center hover:bg-cream"
          >
            <span className="block font-display text-3xl font-semibold text-maroon">{o.native}</span>
            <span className="mt-3 block text-sm text-ink-soft">{o.pick}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
