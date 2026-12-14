-- =====================================================================
-- retention.sql — OPTIONAL clean-up of old personal data (devotee names and phone numbers).
-- Do NOT run this until temple management has decided how long records must be kept
-- (and, for donations, what the law requires). Nothing runs it automatically.
-- Adjust the number of months, read the "preview" counts first, then run the deletes.
-- =====================================================================

-- 1. PREVIEW (safe: only counts)
select
  (select count(*) from public.bookings where status in ('completed', 'cancelled', 'rejected') and created_at < now() - interval '24 months') as old_finished_bookings,
  (select count(*) from public.contact_enquiries where created_at < now() - interval '12 months') as old_enquiries;

-- 2. DELETE (remove the two lines "/*" and "*/" to enable; cannot be undone)
/*
delete from public.bookings          where status in ('completed', 'cancelled', 'rejected') and created_at < now() - interval '24 months';
delete from public.contact_enquiries where created_at < now() - interval '12 months';
*/
