\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;

-- ---------- Cast of characters ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test'),
  ('00000000-0000-0000-0000-0000000000a2', 'editor@test'),
  ('00000000-0000-0000-0000-0000000000a3', 'bookings@test'),
  ('00000000-0000-0000-0000-0000000000a4', 'finance@test'),
  ('00000000-0000-0000-0000-0000000000a5', 'nobody@test'),
  ('00000000-0000-0000-0000-0000000000a6', 'fired-editor@test');
insert into public.profiles (id, full_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000a1', 'Test Admin',   'super_admin',     true),
  ('00000000-0000-0000-0000-0000000000a2', 'Test Editor',  'editor',          true),
  ('00000000-0000-0000-0000-0000000000a3', 'Test Booking', 'booking_manager', true),
  ('00000000-0000-0000-0000-0000000000a4', 'Test Finance', 'finance',         true),
  ('00000000-0000-0000-0000-0000000000a6', 'Old Editor',   'editor',          false);

insert into public.pooja_types (slug, name, duration_min, is_published, is_demo)
  values ('t-pooja', '{"en":"Test Pooja"}', 30, true, true), ('t-hidden', '{"en":"Hidden"}', 30, false, true);
insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo)
  select id, public.ist_today() + 3, '08:00', 1, true from public.pooja_types where slug = 't-pooja';
insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_open, is_demo)
  select id, public.ist_today() + 4, '08:00', 5, false, true from public.pooja_types where slug = 't-pooja';
insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo)
  select id, public.ist_today() - 1, '08:00', 5, true from public.pooja_types where slug = 't-pooja';
insert into public.contact_enquiries (name, phone, message) values ('Visitor', '9876543210', 'Hello temple, a question');
insert into public.donations (reference, amount_paise, idempotency_key, is_demo) values ('DON-AAAAAAAA', 10100, 'donation-key-0000001', true);

insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo)
  select id, public.ist_today() + 5, '08:00', 5, true from public.pooja_types where slug = 't-pooja';
select id as slot_roomy  from public.availability_slots where capacity = 5 and is_open and slot_date = public.ist_today() + 5 \gset
select id as slot_main   from public.availability_slots where capacity = 1 \gset
select id as slot_closed from public.availability_slots where not is_open \gset
select id as slot_past   from public.availability_slots where slot_date < public.ist_today() \gset

\echo '== 1. Structure =='
select t.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
            'RLS is enabled on EVERY table in the public schema');
select t.ok((select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r') = 21,
            'exactly the 21 expected tables exist');

\echo '== 2. Visitor (anon) =='
set role anon;
select t.ok(t.rows('select 1 from public.pooja_types') = 1, 'anon sees only the PUBLISHED pooja (hidden one invisible)');
select t.ok(t.rows('select 1 from public.availability_slots') = 2, 'anon sees only open, future slots (not the closed or past ones)');
select t.ok(t.rows('select 1 from public.temple_settings') >= 0, 'anon can read temple settings');
select t.refused('select * from public.bookings', 'anon cannot read bookings', 'permission denied');
select t.refused('select * from public.donations', 'anon cannot read donations', 'permission denied');
select t.refused('select * from public.contact_enquiries', 'anon cannot read enquiries', 'permission denied');
select t.refused('select * from public.profiles', 'anon cannot read staff profiles', 'permission denied');
select t.refused('select * from public.admin_audit_logs', 'anon cannot read the audit log', 'permission denied');
select t.refused('select * from public.rate_limits', 'anon cannot read rate limits', 'permission denied');
select t.refused('select * from public.webhook_events', 'anon cannot read webhook events', 'permission denied');
select t.refused($$insert into public.pages (slug, title) values ('hack', '{"en":"x"}')$$, 'anon cannot insert content', 'permission denied');
select t.refused($$update public.pooja_types set duration_min = 1$$, 'anon cannot update content', 'permission denied');
select t.refused($$delete from public.pooja_types$$, 'anon cannot delete content', 'permission denied');
select t.refused($$insert into public.bookings (reference, slot_id, devotee_name, phone, idempotency_key) values ('SAI-00000000', gen_random_uuid(), 'X Y', '9999999999', 'aaaaaaaaaaaaaaaaaaaa')$$, 'anon cannot create bookings directly', 'permission denied');
select t.refused($$select public.create_booking(gen_random_uuid(), 'Ab', '9876543210', null, null, 'en', 'anon-key-0000000001')$$, 'anon cannot call create_booking', 'permission denied');
select t.refused($$select public.decide_booking(gen_random_uuid(), 'confirmed')$$, 'anon cannot call decide_booking', 'permission denied');
select t.refused($$select public.lookup_booking('SAI-00000000', '9876543210')$$, 'anon cannot call lookup_booking directly', 'permission denied');
select t.refused($$select public.record_rate_limit('x', 60, 5)$$, 'anon cannot call record_rate_limit', 'permission denied');
select t.refused($$insert into storage.objects (bucket_id, name) values ('gallery', 'x.jpg')$$, 'anon cannot upload photos', 'row-level security');
reset role;

\echo '== 3. Logged-in user with NO staff profile =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a5', false);
set role authenticated;
select t.ok(t.rows('select 1 from public.pooja_types') = 1, 'plain user sees only published content');
select t.ok(t.rows('select 1 from public.bookings') = 0, 'plain user sees zero bookings');
select t.ok(t.rows('select 1 from public.contact_enquiries') = 0, 'plain user sees zero enquiries');
select t.ok(t.rows('select 1 from public.donations') = 0, 'plain user sees zero donations');
select t.ok(t.rows('select 1 from public.profiles') = 0, 'plain user sees no profiles');
select t.refused($$insert into public.pages (slug, title) values ('hack', '{"en":"x"}')$$, 'plain user cannot write content', 'row-level security');
select t.refused($$insert into public.profiles (id, full_name, role) values ('00000000-0000-0000-0000-0000000000a5', 'Me Me', 'super_admin')$$, 'plain user cannot make themselves super admin', 'row-level security');
select t.refused($$select public.decide_booking(gen_random_uuid(), 'confirmed')$$, 'plain user cannot decide bookings', 'forbidden');
select t.refused($$select public.create_booking(gen_random_uuid(), 'Ab', '9876543210', null, null, 'en', 'user-key-00000000001')$$, 'logged-in user cannot call create_booking either', 'permission denied');
reset role;

\echo '== 4. Deactivated staff member =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a6', false);
set role authenticated;
select t.refused($$insert into public.pages (slug, title) values ('hack2', '{"en":"x"}')$$, 'deactivated editor loses all write access', 'row-level security');
reset role;

\echo '== 5. Editor =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
set role authenticated;
select t.ok(t.rows('select 1 from public.pooja_types') = 2, 'editor also sees unpublished content');
insert into public.pages (slug, title, is_published) values ('editor-page', '{"en":"Hello","ta":"வணக்கம்"}', true);
select t.ok(t.rows($$select 1 from public.pages where slug = 'editor-page'$$) = 1, 'editor can create a page');
select t.ok(t.affected($$update public.pages set body = '{"en":"Body"}' where slug = 'editor-page'$$) = 1, 'editor can edit a page');
select t.ok(t.rows('select 1 from public.donations') = 0, 'editor sees zero donations');
select t.ok(t.rows('select 1 from public.bookings') = 0, 'editor sees zero bookings');
select t.ok(t.rows('select 1 from public.contact_enquiries') = 1, 'editor can read enquiries');
select t.ok(t.affected($$update public.contact_enquiries set status = 'read'$$) = 1, 'editor can mark an enquiry as read');
select t.refused($$update public.contact_enquiries set message = 'tampered'$$, 'editor cannot edit enquiry text (column grant)', 'permission denied');
select t.ok(t.affected($$update public.profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000a2'$$) = 0, 'editor cannot promote themselves to super admin');
select t.ok(t.rows('select 1 from public.profiles') = 1 and t.rows($$select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000a2'$$) = 1, 'editor sees ONLY their own profile, not other staff');
select t.refused($$insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity) select id, current_date + 30, '09:00', 1 from public.pooja_types limit 1$$, 'editor cannot manage booking slots', 'row-level security');
select t.refused($$select public.decide_booking(gen_random_uuid(), 'confirmed')$$, 'editor cannot decide bookings', 'forbidden');
select t.ok(t.affected($$insert into storage.objects (bucket_id, name) values ('gallery', 'photo.jpg')$$) = 1, 'editor can upload a photo to the gallery bucket');
select t.refused($$insert into storage.objects (bucket_id, name) values ('other', 'photo.jpg')$$, 'editor cannot write to other buckets', null);
reset role;

\echo '== 6. Finance =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a4', false);
set role authenticated;
select t.ok(t.rows('select 1 from public.donations') = 1, 'finance can read donations');
select t.ok(t.rows('select 1 from public.bookings') = 0, 'finance cannot see bookings');
select t.ok(t.rows('select 1 from public.contact_enquiries') = 0, 'finance cannot see enquiries');
select t.refused($$insert into public.pages (slug, title) values ('fin', '{"en":"x"}')$$, 'finance cannot write pages', 'row-level security');
select t.refused($$update public.donations set amount_paise = 100$$, 'finance cannot edit donations directly', 'permission denied');
select t.refused($$insert into storage.objects (bucket_id, name) values ('gallery', 'f.jpg')$$, 'finance cannot upload photos', 'row-level security');
select t.ok(t.affected($$insert into public.donation_categories (slug, name) values ('fin-cat', '{"en":"Fund"}')$$) = 1, 'finance can manage donation categories');
reset role;

\echo '== 7. Booking manager =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
set role authenticated;
select t.ok(t.affected($$update public.availability_slots set capacity = 2 where capacity = 1$$) = 1, 'booking manager can change slot capacity');
select t.refused($$update public.availability_slots set booked_count = 0$$, 'booking manager can NOT edit booked_count by hand', 'permission denied');
select t.ok(t.affected($$update public.availability_slots set capacity = 1 where capacity = 2$$) = 1, 'capacity set back to 1 for the next tests');
select t.ok(t.affected($$insert into public.pooja_types (slug, name, duration_min) values ('bm-pooja', '{"en":"BM"}', 20)$$) = 1, 'booking manager can add a pooja type');
select t.refused($$insert into public.pages (slug, title) values ('bm', '{"en":"x"}')$$, 'booking manager cannot write pages', 'row-level security');
select t.ok(t.rows('select 1 from public.donations') = 0, 'booking manager cannot see donations');
reset role;

\echo '== 8. Booking requests (server = service_role) =='
set role service_role;
select (public.create_booking(:'slot_main', '  Test Devotee ', '9876543210', null, null, 'ta', 'booking-key-000000001')).reference as ref1 \gset
select t.ok(:'ref1' ~ '^SAI-[0-9A-F]{8}$', 'booking gets a reference like SAI-1A2B3C4D');
select t.ok((select booked_count from public.availability_slots where id = :'slot_main') = 1, 'a pending request holds one place');
select t.ok((select count(*) from public.booking_status_history) = 1, 'status history recorded');
select t.ok((public.create_booking(:'slot_main', 'Test Devotee', '9876543210', null, null, 'ta', 'booking-key-000000001')).reference = :'ref1', 'same idempotency key returns the SAME booking (double-click safe)');
select t.ok((select booked_count from public.availability_slots where id = :'slot_main') = 1, 'duplicate request did not take a second place');
select t.refused(format($q$select public.create_booking(%L, 'Second Person', '9123456780', null, null, 'en', 'booking-key-000000002')$q$, :'slot_main'), 'last place cannot be double-booked', 'slot_full');
select t.refused(format($q$select public.create_booking(%L, 'Closed Slot', '9123456780', null, null, 'en', 'booking-key-000000003')$q$, :'slot_closed'), 'closed slot refuses requests', 'slot_closed');
select t.refused(format($q$select public.create_booking(%L, 'Past Slot', '9123456780', null, null, 'en', 'booking-key-000000004')$q$, :'slot_past'), 'past date refuses requests', 'slot_in_past');
select t.refused($$select public.create_booking(gen_random_uuid(), 'Ghost', '9123456780', null, null, 'en', 'booking-key-000000005')$$, 'unknown slot refused', 'slot_not_found');
select t.refused(format($q$select public.create_booking(%L, 'Bad Phone', 'abc', null, null, 'en', 'booking-key-000000006')$q$, :'slot_roomy'), 'invalid phone number rejected by the database', 'check constraint');
select t.refused(format($q$select public.create_booking(%L, 'Short Key', '9123456780', null, null, 'en', 'short')$q$, :'slot_roomy'), 'too-short idempotency key rejected', 'invalid_idempotency_key');
select t.ok(t.rows(format($q$select 1 from public.lookup_booking(%L, '9876543210')$q$, :'ref1')) = 1, 'devotee lookup works with reference + phone');
select t.ok(t.rows(format($q$select 1 from public.lookup_booking(lower(%L), '9876543210')$q$, :'ref1')) = 1, 'lookup ignores upper/lower case of the reference');
select t.ok(t.rows(format($q$select 1 from public.lookup_booking(%L, '9000000000')$q$, :'ref1')) = 0, 'lookup with the wrong phone returns nothing');
select t.ok((select devotee_name from public.bookings where reference = :'ref1') = 'Test Devotee', 'name is trimmed');
select id as booking1 from public.bookings where reference = :'ref1' \gset
select t.ok(public.record_rate_limit('ip:1.2.3.4', 60, 3) and public.record_rate_limit('ip:1.2.3.4', 60, 3) and public.record_rate_limit('ip:1.2.3.4', 60, 3), 'rate limit allows 3 hits');
select t.ok(not public.record_rate_limit('ip:1.2.3.4', 60, 3), 'rate limit blocks the 4th hit');
reset role;

\echo '== 9. Approving / rejecting (booking manager) =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
set role authenticated;
select t.ok(t.rows('select 1 from public.bookings') = 1, 'booking manager can read bookings');
select t.ok((public.decide_booking(:'booking1', 'confirmed', 'Welcome')).status = 'confirmed', 'pending -> confirmed');
select t.ok((select decided_by from public.bookings where id = :'booking1') = '00000000-0000-0000-0000-0000000000a3', 'decision records WHO decided');
select t.refused(format($q$select public.decide_booking(%L, 'pending')$q$, :'booking1'), 'confirmed -> pending is not allowed', 'invalid_transition');
select t.refused(format($q$select public.decide_booking(%L, 'rejected')$q$, :'booking1'), 'confirmed -> rejected is not allowed', 'invalid_transition');
select t.ok((public.decide_booking(:'booking1', 'cancelled', 'Devotee called')).status = 'cancelled', 'confirmed -> cancelled');
select t.ok((select booked_count from public.availability_slots where id = :'slot_main') = 0, 'cancelling gives the place back');
select t.refused(format($q$select public.decide_booking(%L, 'confirmed')$q$, :'booking1'), 'cancelled is final', 'invalid_transition');
reset role;
set role service_role;
select (public.create_booking(:'slot_main', 'Second Person', '9123456780', null, null, 'en', 'booking-key-000000010')).id as booking2 \gset
select t.ok((select booked_count from public.availability_slots where id = :'slot_main') = 1, 'freed place can be booked again');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
set role authenticated;
select t.ok((public.decide_booking(:'booking2', 'rejected', 'Date full')).status = 'rejected', 'pending -> rejected');
select t.ok((select booked_count from public.availability_slots where id = :'slot_main') = 0, 'rejecting gives the place back');
select t.ok((select count(*) from public.booking_status_history where booking_id = :'booking1') = 3, 'full history kept for booking 1 (created, confirmed, cancelled)');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a4', false);
set role authenticated;
select t.refused(format($q$select public.decide_booking(%L, 'confirmed')$q$, :'booking2'), 'finance cannot decide bookings', 'forbidden');
reset role;

\echo '== 10. Data-quality rules in the database =='
select t.refused($$insert into public.pages (slug, title) values ('bad-lang', '{"fr":"Bonjour"}')$$, 'translated text only allows ta / en / hi', 'check constraint');
select t.refused($$insert into public.pages (slug, title) values ('bad-val', '{"en":123}')$$, 'translated values must be text', 'check constraint');
select t.refused($$insert into public.gallery_assets (category, is_published) values ('temple', true)$$, 'cannot publish a photo without file + permission', 'check constraint');
select t.refused($$insert into public.songs (title, kind, languages, lyrics) values ('{"en":"S"}', 'bhajan', array['en'], '{"en":"words"}')$$, 'cannot store lyrics without confirmed rights', 'check constraint');
select t.refused($$insert into public.pooja_types (slug, name, duration_min, offering_paise) values ('zero', '{"en":"Z"}', 10, 0)$$, 'offering must be positive', 'check constraint');
select t.refused($$insert into public.opening_hours (weekday, session_no, open_time, close_time) values (1, 1, '12:00', '09:00')$$, 'closing time must be after opening time', 'check constraint');
select t.refused($$update public.availability_slots set booked_count = 99 where id = (select id from public.availability_slots limit 1)$$, 'a slot can never hold more than its capacity', 'check constraint');
select t.refused($$insert into public.donations (reference, amount_paise, idempotency_key) values ('DON-BBBBBBBB', 50, 'donation-key-0000002')$$, 'donation below ₹1 rejected', 'check constraint');
select t.refused($$insert into public.donations (reference, amount_paise, idempotency_key, status) values ('DON-CCCCCCCC', 500, 'donation-key-0000003', 'paid')$$, 'a "paid" donation must have payment id and time', 'check constraint');
select t.refused($$insert into public.webhook_events (event_id, provider, event_type, payload) values ('evt_1','razorpay','payment.captured','{}'), ('evt_1','razorpay','payment.captured','{}')$$, 'the same webhook event cannot be stored twice', 'duplicate key');

\echo '== 11. Audit trail =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
select t.ok(t.rows($$select 1 from public.admin_audit_logs where entity = 'pages' and action = 'INSERT' and actor_id = '00000000-0000-0000-0000-0000000000a2'$$) = 1, 'the editor''s page creation was logged with their id');
select t.ok(t.rows($$select 1 from public.admin_audit_logs where entity = 'bookings' and action = 'UPDATE' and details->'changed' ? 'status'$$) >= 3, 'booking status changes were logged');
select t.ok(t.rows($$select 1 from public.admin_audit_logs where details::text ~ '98765|91234|Devotee|Second Person'$$) = 0, 'audit log never stores names or phone numbers');
select t.refused($$update public.admin_audit_logs set action = 'x'$$, 'audit log cannot be edited', 'permission denied');
select t.refused($$delete from public.admin_audit_logs$$, 'audit log cannot be deleted', 'permission denied');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
set role authenticated;
select t.ok(t.rows('select 1 from public.admin_audit_logs') = 0, 'editor cannot read the audit log');
reset role;

\echo '== 12. Staff management =='
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
select t.ok(t.rows('select 1 from public.profiles') = 5, 'super admin sees all staff profiles');
select t.ok(t.affected($$update public.profiles set is_active = false where role = 'finance'$$) = 1, 'super admin can deactivate a staff member');
select t.refused($$update public.profiles set role = 'editor' where id = '00000000-0000-0000-0000-0000000000a1'$$, 'the LAST super admin cannot be demoted', 'cannot_remove_last_super_admin');
select t.refused($$delete from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'$$, 'the LAST super admin cannot be deleted', 'cannot_remove_last_super_admin');
reset role;

\echo '== 13. Storage bucket =='
select t.ok((select public and file_size_limit = 5242880 and allowed_mime_types = array['image/jpeg','image/png','image/webp'] from storage.buckets where id = 'gallery'), 'gallery bucket: public, 5 MB limit, images only');

\echo 'ALL SECURITY TESTS PASSED'
