import { LANGS, STATUS_LABELS, type Lang, type TranslationStatus } from "@/lib/admin/translation";

const STYLE: Record<TranslationStatus, string> = {
  draft: "border-ink-soft/40 bg-white text-ink-soft",
  reviewed: "border-gold bg-gold-soft/40 text-gold-text",
  temple_approved: "border-maroon bg-maroon text-ivory",
};
const SHORT: Record<Lang, string> = { en: "EN", ta: "TA", hi: "HI" };

/** One small label per language. The state is written in words, never colour alone. */
export function StatusChips({ status }: { status: Record<Lang, TranslationStatus> }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Translation status">
      {LANGS.map((l) => (
        <li key={l} className={`rounded-full border px-2 py-0.5 text-xs font-medium ${STYLE[status[l]]}`}>
          {SHORT[l]}: {STATUS_LABELS[status[l]]}
        </li>
      ))}
    </ul>
  );
}
