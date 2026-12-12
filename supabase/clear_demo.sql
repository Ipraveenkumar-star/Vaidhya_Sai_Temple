-- =====================================================================
-- clear_demo.sql — REMOVES ALL DEMO DATA before a real launch.
-- Deletes every row marked is_demo = true, INCLUDING test booking requests
-- made on demo slots. Real data (is_demo = false) is untouched.
-- Run once in the Supabase SQL Editor. It cannot be undone.
-- =====================================================================
begin;
delete from public.bookings            where is_demo or slot_id in (select id from public.availability_slots where is_demo);
delete from public.donations           where is_demo;
delete from public.availability_slots  where is_demo;
delete from public.events              where is_demo;
delete from public.announcements       where is_demo;
delete from public.daily_poojas        where is_demo;
delete from public.opening_hours       where is_demo;
delete from public.schedule_exceptions where is_demo;
delete from public.pages               where is_demo;
delete from public.gallery_assets      where is_demo;
delete from public.songs               where is_demo;
delete from public.donation_categories where is_demo;
delete from public.pooja_types         where is_demo;
delete from public.temple_settings     where is_demo;
commit;
