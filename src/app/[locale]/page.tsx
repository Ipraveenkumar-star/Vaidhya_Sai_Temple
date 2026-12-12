import { loadSiteData } from "@/lib/content/load";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Link } from "@/i18n/navigation";
import { isLocale, type Locale } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { formatDate, formatTime, getIstNow } from "@/lib/time/ist";

// Re-generate every 5 minutes so "Today" stays correct on a statically built page.
export const revalidate = 300;

const QUICK: { slug: string; key: string; nav: string; icon: IconName }[] = [
  { slug: "darshan", key: "darshan", nav: "darshan", icon: "clock" },
  { slug: "daily-pooja", key: "dailyPooja", nav: "dailyPooja", icon: "flame" },
  { slug: "book", key: "book", nav: "book", icon: "calendar" },
  { slug: "donate", key: "donate", nav: "donate", icon: "heart" },
  { slug: "events", key: "events", nav: "events", icon: "star" },
  { slug: "contact", key: "location", nav: "contact", icon: "pin" },
];

function SectionTitle({ children, href, more }: { children: React.ReactNode; href?: string; more?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="font-display text-2xl font-semibold text-maroon">{children}</h2>
      {href && more && <Link href={href} className="text-sm font-medium text-gold-text underline underline-offset-4">{more}</Link>}
    </div>
  );
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  setRequestLocale(locale);

  const t = await getTranslations({ locale });
  const { temple } = await loadSiteData();
  const { content } = await loadSiteData();
  const now = getIstNow();

  const today = content.schedule
    .filter((s) => !s.days || s.days.includes(now.weekday))
    .sort((a, b) => a.time.localeCompare(b.time));
  const upcoming = content.events.filter((e) => e.date >= now.date).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="bg-maroon-deep text-ivory">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold-soft">{t("Home.welcomeKicker")}</p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">{temple.name[locale]}</h1>
            {temple.tagline[locale] && <p className="mt-4 text-lg text-ivory/90">{temple.tagline[locale]}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/book" className="rounded-full bg-gold px-6 py-3 font-semibold text-maroon-deep hover:bg-gold-soft">{t("Common.bookPooja")}</Link>
              <Link href="/darshan" className="rounded-full border border-gold-soft px-6 py-3 font-semibold text-ivory hover:bg-maroon">{t("Nav.darshan")}</Link>
            </div>
          </div>
          <div
            role="img"
            aria-label={t("Home.heroAlt")}
            className="flex aspect-[4/3] items-center justify-center rounded-2xl border-2 border-gold/70 bg-gradient-to-br from-maroon to-maroon-deep text-gold-soft"
          >
            <span className="text-sm">{t("Common.photoPlaceholder")}</span>
          </div>
        </div>
        <div className="gold-rule" />
      </section>

      {/* Quick links */}
      <section className="mx-auto max-w-6xl px-4 pt-14" aria-labelledby="quick-title">
        <h2 id="quick-title" className="sr-only">{t("Home.quickLinksTitle")}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK.map((q) => (
            <li key={q.slug}>
              <Link href={`/${q.slug}`} className="lift flex h-full items-start gap-4 rounded-2xl border border-gold/50 bg-white/60 p-5 hover:bg-cream">
                <span className="rounded-full bg-maroon p-3 text-gold-soft"><Icon name={q.icon} /></span>
                <span>
                  <span className="block font-display text-lg font-semibold text-maroon">{t(`Nav.${q.nav}`)}</span>
                  <span className="block text-sm text-ink-soft">{t(`Home.quick.${q.key}`)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Today + Events */}
      <section className="mx-auto mt-16 grid max-w-6xl gap-10 px-4 lg:grid-cols-2">
        <div>
          <SectionTitle href="/daily-pooja" more={t("Common.viewAll")}>{t("Home.todayTitle")}</SectionTitle>
          {today.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream p-5 text-ink-soft">{t("Home.todayEmpty")}</p>
          ) : (
            <>
              <ol className="mt-4 divide-y divide-gold/30 rounded-xl border border-gold/40 bg-white/60">
                {today.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <span>{s.title[locale]}</span>
                    <time className="font-semibold text-maroon" dateTime={s.time}>{formatTime(s.time, locale)}</time>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-sm text-gold-text">{temple.verified.timings ? "" : t("Home.todayNote")}</p>
            </>
          )}
        </div>

        <div>
          <SectionTitle href="/events" more={t("Common.viewAll")}>{t("Home.eventsTitle")}</SectionTitle>
          {upcoming.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream p-5 text-ink-soft">{t("Home.eventsEmpty")}</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {upcoming.map((e) => (
                <li key={e.id} className="rounded-xl border border-gold/40 bg-white/60 p-4">
                  <time dateTime={e.date} className="text-sm font-semibold text-gold-text">{formatDate(e.date, locale)}</time>
                  <p className="font-display text-lg font-semibold text-maroon">{e.title[locale]}</p>
                  <p className="text-sm text-ink-soft">{e.summary[locale]}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Announcements */}
      <section className="mx-auto mt-16 max-w-6xl px-4">
        <SectionTitle>{t("Home.announcementsTitle")}</SectionTitle>
        {content.announcements.length === 0 ? (
          <p className="mt-4 rounded-xl bg-cream p-5 text-ink-soft">{t("Home.announcementsEmpty")}</p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {content.announcements.map((a) => (
              <li key={a.id} className="rounded-xl border-l-4 border-gold bg-cream p-5">
                <p className="font-display text-lg font-semibold text-maroon">{a.title[locale]}</p>
                <p className="mt-1 text-ink-soft">{a.body[locale]}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Gallery preview */}
      {content.gallery.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-4">
          <SectionTitle href="/gallery" more={t("Common.viewAll")}>{t("Home.galleryTitle")}</SectionTitle>
          <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {content.gallery.slice(0, 4).map((g) => (
              <li key={g.id}>
                <figure>
                  {g.imageUrl ? (
                    <Image src={g.imageUrl} alt={g.alt?.[locale] || g.caption[locale]} width={400} height={400} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-square w-full rounded-xl border border-gold/50 object-cover" />
                  ) : (
                    <div role="img" aria-label={g.caption[locale]} className="flex aspect-square items-center justify-center rounded-xl border border-gold/50 bg-gradient-to-br from-cream to-gold-soft/60 text-sm text-gold-text">
                      {t("Common.photoPlaceholder")}
                    </div>
                  )}
                  <figcaption className="mt-1 text-sm text-ink-soft">{g.caption[locale]}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Calls to action */}
      <section className="mx-auto mt-16 grid max-w-6xl gap-6 px-4 md:grid-cols-2">
        <div className="rounded-2xl bg-maroon p-8 text-ivory">
          <h2 className="font-display text-2xl font-semibold text-gold-soft">{t("Home.ctaBookTitle")}</h2>
          <p className="mt-2 text-ivory/90">{t("Home.ctaBookText")}</p>
          <Link href="/book" className="mt-5 inline-block rounded-full bg-gold px-6 py-3 font-semibold text-maroon-deep hover:bg-gold-soft">{t("Common.bookPooja")}</Link>
        </div>
        <div className="rounded-2xl border-2 border-gold bg-cream p-8">
          <h2 className="font-display text-2xl font-semibold text-maroon">{t("Home.ctaDonateTitle")}</h2>
          <p className="mt-2 text-ink-soft">{t("Home.ctaDonateText")}</p>
          <Link href="/donate" className="mt-5 inline-block rounded-full border border-maroon px-6 py-3 font-semibold text-maroon hover:bg-ivory">{t("Common.donate")}</Link>
        </div>
      </section>
    </>
  );
}
