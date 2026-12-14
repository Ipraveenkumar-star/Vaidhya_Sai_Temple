# Architecture (approved in Phase 0)

```
Devotee browser (ta / en / hi)
        │
        ▼
Next.js App Router (TypeScript, Tailwind) ── Vercel (demo hosting)
 ├─ Public pages  /ta /en /hi/...      server-rendered, cached
 ├─ Admin area    /admin/...           login + server-side role check   (Phase 3–4)
 └─ Route handlers /api/...            Zod validation, rate limiting    (Phase 5+)
        │                    │
        ▼                    ▼
Supabase                   Razorpay (TEST mode only)
 ├─ Postgres + RLS          ├─ order created on server
 ├─ Auth (admin users)      ├─ signature verified on server
 └─ Storage (images)        └─ webhook verified + idempotent
```

## Decisions
- **Languages:** `next-intl`; routes `/ta`, `/en`, `/hi`. `/` is a chooser; choice saved in one functional cookie `NEXT_LOCALE`. `src/proxy.ts` does the routing (Next.js 16 renamed *middleware* to *proxy*).
- **Fonts:** Inter, Noto Serif, Noto Sans Tamil, Noto Sans Devanagari via `@fontsource-variable/*` (free, self-hosted, no Google request at runtime).
- **Demo vs launch:** `NEXT_PUBLIC_SITE_MODE`. Demo content is labelled and noindex; launch mode has no fake data.
- **Times:** always India time (`Asia/Kolkata`) through `src/lib/time/ist.ts`.
- **Translation honesty:** Tamil/Hindi are drafts until reviewed (status `draft → reviewed → temple_approved` once the database exists).
- **Hosting caveat:** Vercel Hobby is non-commercial; Supabase Free pauses after a week idle and has no backups. Fine for a demo, to be re-decided before real launch.

## Phase 1 folder layout
```
src/proxy.ts                 language routing
src/i18n/                    routing, request config, navigation, cookie helper
src/config/temple/           demo.ts · launch.ts · types.ts · index.ts (mode switch)
src/config/pages.ts          the 11 section routes
src/app/(chooser)/           "/" language chooser
src/app/[locale]/            layout, home, [slug] placeholder pages, 404
src/components/              layout/ (header, footer, banners, switcher) · ui/
src/lib/time/ist.ts          India-time helpers
messages/                    ta.json en.json hi.json
tests/unit/                  25 unit tests      scripts/smoke.mjs   63 route checks
```

## Phase 3B additions
```
src/lib/supabase/   env.ts · public.ts (visitor) · server.ts (logged-in staff, cookies) · service.ts (secret key, server-only) · proxy-session.ts
src/lib/content/    mappers.ts (database rows → page data) · load.ts (reads DB, falls back to built-in content)
src/lib/auth/       permissions.ts (roles → sections) · staff.ts (who is logged in + role from the database)
src/app/admin/      login/ · page.tsx (dashboard) · actions.ts (sign in/out, rate limit) · layout.tsx (noindex)
scripts/check-supabase.mjs   self-check for your project
```
- Public pages: read as an anonymous visitor (RLS returns published rows only); refreshed every 5 minutes (`revalidate = 300`).
- If Supabase is missing or unreachable the pages use `src/config/temple/*` instead; they never crash.
- `NEXT_PUBLIC_*` values are fixed when the site is built or started: restart after editing `.env.local`.

## Phase 4 additions
```
src/lib/admin/       resources.ts (the 9 editable areas + who may edit) · fields.ts (strict form parser) · translation.ts (review states) · errors.ts · password.ts
src/app/admin/(panel)/   layout (login check + navigation) · content/ (hub, list, edit, actions) · translations/ · staff/ · audit/ · account/
supabase/migrations/0006_translation_workflow.sql   review rules enforced by the database
```
- One generic editor drives all 9 content areas from `resources.ts`; adding a new editable area means adding one entry there.
- Saving writes as the LOGGED-IN person (not the server), so the database applies that person's role and the activity log records them. The secret key is used only to create/reset staff logins.
- After a save, `revalidatePath("/[locale]", "layout")` makes the public pages refresh on the next visit.

## Phase 5 additions (booking)
```
src/lib/booking/     phone.ts · schema.ts · errors.ts · slots.ts · slotplan.ts · whatsapp.ts · admin.ts · load.ts
src/app/[locale]/book/        page (form) · BookingForm.tsx · actions.ts · status/ (lookup + cancel)
src/app/admin/(panel)/bookings/   queue · [id] detail + decision · actions.ts
src/app/admin/(panel)/slots/      open dates in bulk, capacity, close, delete
supabase/migrations/0007_booking_rules.sql    duplicate/limit rules + devotee cancellation
```
- A booking request is created ONLY by our server (secret key) through the `create_booking` database function; visitors and staff cannot insert bookings directly.
- Protection against spam: hidden bot field, 20 requests per address per hour, 6 per phone per day, 3 open requests per phone, validation on the server (never trusts the browser).
- Status lookups and cancellations need reference AND phone, are rate limited, and give the same message whether the reference or the phone was wrong.
- The booking page is never cached (`force-dynamic`) because availability changes constantly.
- No e-mail/SMS provider is used (no cost). Staff share decisions with the free WhatsApp "click to chat" link; the devotee can always check their status online.
