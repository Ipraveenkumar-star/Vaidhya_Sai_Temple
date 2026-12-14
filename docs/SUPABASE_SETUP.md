# Supabase setup: step by step (Phase 3, part A)

**What Supabase is:** a free hosted PostgreSQL database plus login (Auth) and file storage. The website talks to it; visitors never touch it directly.
**Time:** about 30–40 minutes. **Cost:** free plan. **Never paste a secret key into chat.**

Dashboard wording changes now and then. If a menu name differs slightly, look for the closest match, or send me a screenshot with any keys hidden.

---
## A. Create the account and project
1. Go to https://supabase.com → **Start your project** → sign in with your GitHub account.
2. Click **New project** (create an "organization" first if asked: any name, plan **Free**).
3. Fill in:
   - **Name:** `sai-temple-demo`
   - **Database password:** click *Generate a password*, then **save it in a password manager or a private note**. You will rarely need it, and Supabase cannot show it again.
   - **Region:** choose the closest to India (look for *South Asia (Mumbai)*).
4. Click **Create new project** and wait 1–2 minutes until the dashboard loads.

## B. Turn off public sign-ups (important)
Only temple staff should have accounts.
1. Left menu → **Authentication** → **Sign In / Providers** (older dashboards: *Providers* or *Settings*).
2. Find **Allow new users to sign up** and switch it **off**. Save.

## C. Build the database (5 files, in order)
For each file below: open it in VS Code, select all (**Ctrl+A**), copy (**Ctrl+C**).
In Supabase: left menu → **SQL Editor** → **New query** → paste → click **Run**. Wait for "Success".

1. `supabase/migrations/0001_foundation.sql`
2. `supabase/migrations/0002_content.sql`
3. `supabase/migrations/0003_bookings_donations.sql`
4. `supabase/migrations/0004_security.sql`
5. `supabase/migrations/0005_storage.sql`
6. `supabase/seed.sql` (demo placeholder data)

**If one fails:** stop. Do not skip ahead. Copy the red error text and send it to me. Running a file twice usually fails with "already exists"; that is normal and means it already worked.
If you ever need to start over: Project Settings → *General* → pause/delete the project and create a fresh one (this is only for the demo project).

## D. Check it worked
New query, paste, Run:
```sql
select count(*) as tables_without_security
from pg_tables where schemaname = 'public' and not rowsecurity;
```
**Expected: 0.** Then:
```sql
select (select count(*) from public.pooja_types)        as poojas,
       (select count(*) from public.availability_slots) as slots,
       (select count(*) from public.events)             as events;
```
**Expected:** poojas 4, events 3, slots 20 or more.
Also open **Table Editor**: every table should show an "RLS enabled" label. If the dashboard has an **Advisors / Security Advisor**, run it and send me anything it flags as an error.

## E. Create the first admin (you)
1. **Authentication → Users → Add user → Create new user.** Enter your e-mail and a strong password. Tick **Auto Confirm User**. Click Create.
2. Click the new user and copy the **User UID** (a long code like `3f2a…`).
3. SQL Editor → New query. Paste this, **replace the two placeholders**, then Run:
```sql
insert into public.profiles (id, full_name, role)
values ('PASTE-THE-USER-UID-HERE', 'Your Name', 'super_admin');
```
4. Check: `select full_name, role, is_active from public.profiles;` shows you.

Why by hand? Nobody can become staff by signing up. A super admin adds later staff from the admin area (Phase 4).

## F. Find the keys (needed in part B of Phase 3)
Project Settings → **API Keys** (and **Data API** for the URL):
| Setting | Value looks like | Safe to expose? |
|---|---|---|
| Project URL | `https://abcd1234.supabase.co` | Yes |
| **Publishable** key | `sb_publishable_…` | Yes (browser-safe) |
| **Secret** key | `sb_secret_…` | **NO. Server only** |

(Supabase is replacing the older *anon* and *service_role* keys with these. If your dashboard still shows only anon/service_role, they play the same two roles. Tell me which you see.)

**Where to put them:** in the project folder, copy `.env.example` to a new file `.env.local`, then fill in these three lines:
```
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
```
- In **Codespaces**: in the terminal run `cp .env.example .env.local`, then open `.env.local` in the editor and type the values. `.env.local` is blocked from Git by `.gitignore`. Codespaces you delete take this file with them; keep your keys in your password manager.
- If a secret key is ever shown to anyone (chat, screenshot, GitHub): in the dashboard **regenerate/rotate it immediately**.

## G. Free-plan facts to remember
- A free project **pauses after about a week without activity**. Open the dashboard and click *Restore* if the site shows errors after a quiet week.
- The free plan has no automatic backups. Fine for demo data. **Before a real launch** we upgrade or set up exports (Phase 10).
- Limits: 500 MB database, 1 GB file storage.

## H. What to send me when you finish
1. "Parts A–E done", plus the two check results from part D (the numbers).
2. Any error text from part C.
3. Which key names your dashboard shows (publishable/secret, or anon/service_role).
**Do not send:** passwords, the secret key, or `.env.local`.

Then I build part B: the Supabase connection code, the admin login, role-protected admin pages, and the real data feeding the public pages.

---
# Part I: Connect the website to your database (Phase 3B)

## I1. Get the new files
Update your repository with `sai-temple-website-phase3b.zip` the same way as before (`docs/BEGINNER_GUIDE.md`, section J), then in the terminal:
```
npm install
```
(`npm install` downloads the two new Supabase libraries.)

## I2. Put your keys in `.env.local`
You did this in part F. Check the file exists in the project folder and has these three lines filled in (no spaces around `=`, no quotes):
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
```
Old-style dashboards: you may instead use `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Both styles work.

> **Important:** the website reads `.env.local` only when it starts. After ANY change to this file, stop the site (**Ctrl + C**) and run `npm run dev` again. (For a production build, run `npm run build` again.)

## I3. Run the connection check
```
npm run check:supabase
```
It never prints your keys. You want the last line to say **ALL CHECKS PASSED: your Supabase project is ready.**
It tests that a visitor CAN read the public content and CANNOT read bookings, donations, enquiries or staff.

| If you see | It means | Fix |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL is set…` FAIL | the URL line is empty or wrong | copy Project URL again |
| `can read published poojas (0 found)` | seed data missing | run `supabase/seed.sql` (part C step 6) |
| `can see the staff profiles (0…)` | you are not in the profiles table | part E, step 3 |
| `photo bucket "gallery"` FAIL | migration 0005 not run | run `0005_storage.sql` |
| `CANNOT read private table…` FAIL | **security problem** | re-run `0004_security.sql` and send me the line |
| every line fails with "fetch failed" | project paused or wrong URL | open the Supabase dashboard; click *Restore* if paused |

## I4. See the website read from the database
```
npm run dev
```
Open http://localhost:3000/en (Codespaces: click *Open in Browser*). It looks the same as before, but the content now comes from Supabase.
**Proof:** in Supabase → Table Editor → `announcements` → edit the English title of the first row, save, then refresh the home page. In `npm run dev` the change shows at once. On the live (built) site it appears within about 5 minutes.
If the database is ever unreachable, the website quietly shows its built-in demo content instead of an error page. Check the terminal for a line starting `[content]` to see why.

## I5. Sign in to the staff area
Open http://localhost:3000/admin → you are sent to the sign-in page → enter the e-mail and password you created in part E.
You should see **Welcome, <your name>**, your role (**Super admin**) and the list of sections. The sections are placeholders until Phase 4 and later.

| If you see | It means | Fix |
|---|---|---|
| "Incorrect e-mail or password." | wrong password, OR the site cannot reach Supabase | look at the terminal for a line starting `[login]`; it gives the real reason |
| "…is signed in but is not an active staff member" | your login exists but has no row in `profiles` | part E, step 3 |
| "The staff area is not connected to Supabase yet" | `.env.local` missing/not loaded | part I2, then restart |

Also try: **Sign out**, then open /admin again. You should be asked to sign in.

## I6. What to send me
1. The output of `npm run check:supabase` (it contains no secrets).
2. A screenshot of the dashboard after signing in.
3. Anything that did not work, with the exact text, plus any `[login]` or `[content]` terminal line.
**Never send:** the keys, your password, or `.env.local`.

## How the safety works (plain language)
- **Visitors** use only the *publishable* key and no login: the database lets them read published content and nothing else.
- **Staff** log in with e-mail and password. Every admin page asks Supabase "is this login real?" AND "is this person active staff, and with what role?" before showing anything. The role is read from the database, never from the browser.
- The **secret key** is used only inside server code (login rate limiting now; bookings and payments later). The build fails if someone imports it into browser code.
- Wrong passwords always get the same message, and the site allows 10 attempts per visitor per 15 minutes.

---
# Part J: Phase 4 (content editing, translation review, staff)

## J1. Run the new database file
Phase 4 adds **one** new SQL file. In Supabase → **SQL Editor** → **New query**: paste the whole of
`supabase/migrations/0006_translation_workflow.sql` → **Run**. Wait for "Success".
(It adds the rules: only a super admin can approve a translation; editing text sends that language back to Draft.)
If it says something already exists, it was run before. That is fine.

Quick check (new query, Run). Expect **7**:
```sql
select count(*) from pg_trigger where tgname like '%_i18n_workflow';
```

## J2. Update the website files
Update your repository with `sai-temple-website-phase4.zip` ([BEGINNER_GUIDE.md](BEGINNER_GUIDE.md), section J), then `npm install`, then **restart** `npm run dev`.
Your `.env.local` stays as it is. **Adding staff needs `SUPABASE_SECRET_KEY` filled in** (you did this in Part F).

## J3. Try it (15 minutes)
Sign in at `/admin` as the super admin, then:
1. **Website content → Events and festivals → Add event.** Leave "Code" empty and press Save → you should see clear messages. Then fill: code `test-event`, a date, an English title, tick Published, Save. Open the public Events page (`/en/events`): the event is there within a few minutes (immediately in `npm run dev`).
2. Open it again: the three review boxes all say **Draft**. Set Hindi to **Reviewed** and Save.
3. Change the Tamil text and Save: the Tamil box goes back to Draft by itself.
4. **Translation review** → click **Approve** on something → "Status updated."
5. **Staff accounts → Add a staff member** (use a second e-mail of yours). Copy the temporary password. Open a private/incognito window, sign in as that person (role *Editor*) and check: no "Staff accounts" or "Activity log", and no Approve buttons.
6. Back as super admin: **Activity log** → you should see your changes with the field names.
7. **My account** → change your password.
8. Delete your `test-event` (or untick Published).

## J4. What to send me
- "Part J done", and the result of the quick check in J1 (the number).
- Anything that did not behave as described, with the exact text on screen.
- Not: passwords, keys, `.env.local`.

---
# Part K: Phase 5 (pooja booking requests)

## K1. Run the new database file
Supabase → **SQL Editor** → **New query** → paste the whole of `supabase/migrations/0007_booking_rules.sql` → **Run** → "Success".
Quick check (expect **1**):
```sql
select count(*) from pg_indexes where indexname = 'bookings_one_live_request_per_phone_slot';
```

## K2. Update the website and restart
Update your repository with `sai-temple-website-phase5.zip`, run `npm install`, then restart `npm run dev`.
**Booking needs `SUPABASE_SECRET_KEY` in `.env.local`.** Without it the Book page shows the information page and says online requests are not available.

## K3. Try it as a devotee (10 minutes)
1. Sign in at `/admin` → **Booking slots → Open new dates**: pick a published pooja that has "Needs an advance request" ticked, time 08:00, 5 places, a date range of two weeks, tick Thursday, **Create slots**.
2. Open the public page `/en/book`. Choose the pooja and a date. Fill your name and your **own** mobile number, tick the box, **Send request**. You get a reference.
3. `/en/book/status`: enter the reference and number. You should see **Waiting for approval**.
4. Try again with the same number and date: you should be told you already have a request.
5. Open `/ta/book` and `/hi/book` and check the wording.

## K4. Try it as staff
1. **Pooja bookings** → open your request → write a short message → **Confirm this request**.
2. Check the devotee page again: **Confirmed** and your message.
3. Click **Message on WhatsApp** (opens WhatsApp with a prepared message; do not send it unless you want to).
4. Make a second request, then **Decline** it: the date shows the place free again.
5. On the status page, cancel a pending request as the devotee: the staff list shows it as Cancelled.

## K5. What to send me
- "Part K done" and the number from K1.
- Anything that behaved differently, with the exact words on screen.
- Not: passwords, keys, `.env.local`, or other people's phone numbers.
