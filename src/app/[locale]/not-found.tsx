import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-semibold text-maroon">{t("title")}</h1>
      <p className="mt-3 text-ink-soft">{t("text")}</p>
      <Link href="/" className="mt-8 inline-block rounded-full bg-maroon px-6 py-3 font-semibold text-ivory hover:bg-maroon-deep">{t("back")}</Link>
    </div>
  );
}
