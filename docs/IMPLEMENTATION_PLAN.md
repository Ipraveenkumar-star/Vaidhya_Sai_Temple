# Implementation plan

| Phase | Delivers | Status |
|---|---|---|
| 0 | Inspection, architecture, plan | ✅ approved |
| 1 | Setup, design system, language chooser, header/footer, home page, routes for all sections | ✅ done, tested |
| 2 | All 11 public pages with DEMO content (About, Darshan, Daily Pooja, Poojas, Book info, Events, Donate info, Gallery, Bhajans, Contact + map, Policies), sitemap, robots | ✅ done, tested |
| 3A | Database: migrations, security rules, storage, demo seed, tests | ✅ written + tested locally; **you run it in Supabase** |
| 3B | App connection, admin login, role-protected admin shell, public pages read from the database (with built-in fallback) | ✅ built + tested against a stand-in Supabase; **you verify against your real project** |
<<<<<<< HEAD
| 4 | Admin dashboard + translation review workflow | |
=======
| 4 | Admin content editing (9 areas), translation review workflow, staff accounts, activity log, password change | ✅ built + tested against a stand-in Supabase; **you verify against your real project** |
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
| 5 | Pooja booking, capacity, admin approval, status lookup | |
| 6 | Donations in TEST mode, signature + webhook checks | |
| 7 | Gallery, bhajans/audio, map, contact | |
| 8 | Full test run, accessibility + security review | |
| 9 | Demo deployment guide | |
| 10 | Launch-readiness review (live payments stay OFF) | |
