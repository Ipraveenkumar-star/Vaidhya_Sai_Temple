import { Logo } from "@/components/ui/Logo";
import { getSiteMode, getTemple } from "@/config/temple";
import { LanguageCards } from "./LanguageCards";

/** First-visit language chooser, shown at "/" (all three languages at once). */
export default function ChooserPage() {
  const temple = getTemple();
  const demo = getSiteMode() === "demo";
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-3xl text-center">
        <Logo className="mx-auto h-20 w-20" label="Logo placeholder" />
        <h1 className="mt-6 font-display text-2xl font-semibold text-maroon sm:text-3xl">{temple.name.en}</h1>
        <p lang="ta" className="mt-1 text-maroon">{temple.name.ta}</p>
        <p lang="hi" className="text-maroon">{temple.name.hi}</p>
        <div className="gold-rule mx-auto mt-6 w-40" />
        <h2 className="mt-6 text-lg font-medium text-ink">
          Choose your language · <span lang="ta">மொழியைத் தேர்ந்தெடுக்கவும்</span> · <span lang="hi">भाषा चुनें</span>
        </h2>
        <LanguageCards />
        <p className="mt-8 text-xs text-ink-soft">
          We remember your choice in one small cookie on your device. No tracking.
        </p>
        {demo && <p role="note" className="mt-4 text-xs font-medium text-maroon">DEMO SITE · placeholder content only</p>}
      </div>
    </main>
  );
}
