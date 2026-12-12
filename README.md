# Shirdi Chenguttai Vaidhiya Saaye Temple — Website

Multilingual (தமிழ் · English · हिन्दी) temple website for Katpadi, Vellore, Tamil Nadu.
Built with Next.js, TypeScript, Tailwind CSS, next-intl. Database/auth (Supabase) and test-mode payments (Razorpay) arrive in later phases.

<<<<<<< HEAD
> **Status: Phases 1–3 complete** (3 = database + staff sign-in; you run the Supabase steps in `docs/SUPABASE_SETUP.md`).
=======
> **Status: Phases 1–4 complete** (4 = staff editing, translation review, staff accounts; see `docs/ADMIN_GUIDE.md`).
> **Phases 1–3 —** (3 = database + staff sign-in; you run the Supabase steps in `docs/SUPABASE_SETUP.md`).
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
> Earlier: Phases 1–2 — — foundation, language chooser, and all 11 public pages (About, Darshan, Daily Pooja, Poojas, Book info, Events, Donate info, Gallery, Bhajans, Contact + map, Policies) in 3 languages.
> Everything shown is **DEMO placeholder content**, not official temple information.

## Run it (details in `docs/BEGINNER_GUIDE.md`)
```bash
npm install
npm run dev        # open http://localhost:3000
```

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Start the site for development |
| `npm run build` then `npm start` | Production build and run |
| `npm test` | Unit tests (translations, India time, config, routing) |
| `npm run lint` | Code-style check |
| `npm run typecheck` | TypeScript check |
| `npm run smoke` | Check every page in all 3 languages (server must be running) |
| `npm run check:supabase` | Checks your `.env.local` keys and that the database security works (never prints keys) |

## Where do I add the temple's real details?
| What | File |
|---|---|
| **Real** name, address, phone, e-mail, map, "verified" flags | `src/config/temple/launch.ts` (you fill this) |
| Demo placeholders (fake, for the college demo) | `src/config/temple/demo.ts` |
| Button/menu/page wording in each language | `messages/en.json`, `messages/ta.json`, `messages/hi.json` |
| Switch between demo and launch | `NEXT_PUBLIC_SITE_MODE` in `.env.local` |

## Staff area
<<<<<<< HEAD
`/admin` — sign-in for temple staff (needs Supabase set up). Roles: super admin, editor, booking manager, finance. Each sees only their own sections.
=======
`/admin` — sign-in for temple staff (needs Supabase set up). Roles: super admin, editor, booking manager, finance. Each sees only their own sections. Staff handbook: `docs/ADMIN_GUIDE.md`.
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)

## Folder map
`src/app` pages · `src/components` building blocks · `src/config` temple details · `src/i18n` language routing · `src/lib` helpers · `messages` translations · `tests` automated tests · `docs` plans and guides · `scripts` smoke test.
