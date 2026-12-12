import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function PageHeader({ locale, title, intro }: { locale: string; title: string; intro?: string }) {
  const t = await getTranslations({ locale, namespace: "Nav" });
  return (
    <section className="border-b border-gold/40 bg-cream">
      <div className="mx-auto max-w-4xl px-4 py-12">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
          <Link href="/" className="underline underline-offset-4">{t("home")}</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{title}</span>
        </nav>
        <h1 className="mt-3 font-display text-3xl font-semibold text-maroon sm:text-4xl">{title}</h1>
        <div className="gold-rule mt-4 w-32" />
        {intro && <p className="mt-5 max-w-2xl text-lg text-ink-soft">{intro}</p>}
      </div>
    </section>
  );
}
