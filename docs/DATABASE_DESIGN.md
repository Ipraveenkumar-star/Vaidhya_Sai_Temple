# Database design (Supabase Postgres) — written and tested in Phase 3A

| Area | Tables |
|---|---|
| Access | `profiles` (role: `super_admin`, `editor`, `booking_manager`, `finance`) |
| Content | `temple_settings`, `pages` (translated), `announcements` |
| Timings | `opening_hours`, `schedule_exceptions`, `daily_poojas` |
| Poojas | `pooja_types`, `availability_slots` (capacity) |
| Bookings | `bookings` (`pending`, `confirmed`, `rejected`, `cancelled`, `completed`), `booking_status_history` |
| Events | `events`, `event_translations` |
| Media | `gallery_assets`, `songs` |
| Donations | `donation_categories`, `donations`, `payment_attempts`, `webhook_events` (unique event id) |
| Other | `contact_enquiries`, `admin_audit_logs`, `rate_limits` |

## Rules
- Translated text stored as `{"ta":"…","en":"…","hi":"…"}` with per-language status `draft | reviewed | temple_approved`.
- **Double-booking prevention:** `create_booking()` function locks the slot row and checks capacity in one transaction; capacity check constraint; unique idempotency key.
- **RLS on every table:** public reads only published content; public cannot read bookings, donations or enquiries; public writes go through server routes; admin policies check `profiles.role`.
- Money stored as integer paise. Every table has timestamps, foreign keys, indexes.
- Bookings always start `pending`; an admin must confirm (approved by you).
- **Demo data:** `supabase/seed.sql` will be clearly labelled DEMO; launch uses an empty database that admins fill.

## Who can do what (enforced by the database, not just the website)
| Data | Visitor | Editor | Booking manager | Finance | Super admin |
|---|---|---|---|---|---|
| Published content (pages, events, poojas, songs, photos…) | read | read + write | read | read | read + write |
| Unpublished content | – | read + write | – | – | read + write |
| Pooja types | read published | write | write | – | write |
| Booking slots | read open/future | – | write (never `booked_count`) | – | write |
| Bookings + history | – | – | read, approve/reject | – | read, approve/reject |
| Donations, payments, webhooks | – | – | – | read | read |
| Donation categories | read published | – | – | write | write |
| Contact enquiries | – | read, mark status | read, mark status | – | read, mark status |
| Audit log | – | – | – | – | read (nobody can edit/delete) |
| Staff profiles | – | own only | own only | own only | all, manage |
Creating a booking, looking one up, and rate limiting run only on our server (secret key). Visitors and logged-in users cannot call them directly.

## Safety rules built in
- Pending requests hold a place; rejecting/cancelling gives it back; capacity can never be exceeded (database constraint + row lock).
- Booking status moves only along allowed paths (pending → confirmed/rejected/cancelled; confirmed → cancelled/completed).
- The last active super admin cannot be demoted, deactivated or deleted.
- Photos cannot be published without a stored file and confirmed permission; lyrics/audio cannot be stored without confirmed rights.
- Audit log records who changed which columns, never names or phone numbers.
- Every row of demo data has `is_demo = true`; `supabase/clear_demo.sql` removes it all before launch.

## How it was tested
<<<<<<< HEAD
120 automated database checks (security rules, booking logic, a race test and the seed) run on a local PostgreSQL 16 that imitates Supabase's roles. Real Supabase differs in small ways, so your first run in the dashboard is the final check.
=======
138 automated database checks (security rules, translation workflow, booking logic, a race test and the seed) run on a local PostgreSQL 16 that imitates Supabase's roles. Real Supabase differs in small ways, so your first run in the dashboard is the final check.

## Translation review rules (migration 0006)
Per language: `draft → reviewed → temple_approved`.
1. Only a super admin can set `temple_approved`, or take it away.
2. Editing the text of a language that is reviewed/approved sends it back to `draft` (a super admin may re-approve in the same save).
3. Items created by staff always start as `draft` in all languages.
4. Editing one language never changes another language's state.
5. Our server and the seed script (no logged-in person) are not restricted.
Applies to: temple_settings, pages, announcements, daily_poojas, pooja_types, events, donation_categories.
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
