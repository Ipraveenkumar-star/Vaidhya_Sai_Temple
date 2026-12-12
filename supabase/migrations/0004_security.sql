-- =====================================================================
-- 0004_security.sql — who may see and change what.
--
-- Supabase has TWO locks on every table:
--   1. GRANTS  = may this kind of user touch the table at all?
--   2. RLS     = which ROWS may they touch?
-- We set both on every table, starting from "nobody can do anything".
-- Roles: anon = a visitor not logged in; authenticated = a logged-in user
-- (only counts as staff if they have an active row in public.profiles);
-- service_role = our own server (secret key), which skips RLS.
-- =====================================================================

-- ---------- Lock 2: turn on RLS everywhere ----------
alter table public.profiles               enable row level security;
alter table public.admin_audit_logs       enable row level security;
alter table public.rate_limits            enable row level security;
alter table public.temple_settings        enable row level security;
alter table public.pages                  enable row level security;
alter table public.announcements          enable row level security;
alter table public.opening_hours          enable row level security;
alter table public.schedule_exceptions    enable row level security;
alter table public.daily_poojas           enable row level security;
alter table public.pooja_types            enable row level security;
alter table public.availability_slots     enable row level security;
alter table public.events                 enable row level security;
alter table public.gallery_assets         enable row level security;
alter table public.songs                  enable row level security;
alter table public.donation_categories    enable row level security;
alter table public.bookings               enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.donations              enable row level security;
alter table public.payment_attempts       enable row level security;
alter table public.webhook_events         enable row level security;
alter table public.contact_enquiries      enable row level security;

-- ---------- Lock 1: start from zero, then grant the minimum ----------
revoke all on all tables    in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
-- Future objects must not be exposed automatically either.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- Our own server (secret key) may do everything; RLS does not apply to it.
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Harmless pure helpers that constraints and policies call.
grant execute on function public.ist_today()               to anon, authenticated;
grant execute on function public.is_l10n(jsonb)            to anon, authenticated;
grant execute on function public.is_i18n_status(jsonb)     to anon, authenticated;
grant execute on function public.has_role(public.app_role[]) to authenticated;
grant execute on function public.decide_booking(uuid, public.booking_status, text) to authenticated;
-- create_booking, lookup_booking, record_rate_limit: service_role ONLY (granted above).

-- Public website content: anyone may READ (rows are narrowed by policies below).
grant select on public.temple_settings, public.pages, public.announcements, public.opening_hours,
                public.schedule_exceptions, public.daily_poojas, public.pooja_types,
                public.availability_slots, public.events, public.gallery_assets, public.songs,
                public.donation_categories
  to anon, authenticated;

-- Staff (logged in) may write content; policies below decide WHICH staff.
grant insert, update, delete on public.pages, public.announcements, public.opening_hours,
                public.schedule_exceptions, public.daily_poojas, public.pooja_types,
                public.events, public.gallery_assets, public.songs, public.donation_categories
  to authenticated;
grant insert, update on public.temple_settings to authenticated;
-- Slots: staff can never edit booked_count (only the booking functions do).
grant insert (pooja_type_id, slot_date, start_time, capacity, is_open, is_demo) on public.availability_slots to authenticated;
grant update (slot_date, start_time, capacity, is_open) on public.availability_slots to authenticated;
grant delete on public.availability_slots to authenticated;

-- Private data: staff may READ (policies decide who); nobody writes directly.
grant select on public.bookings, public.booking_status_history, public.donations,
                public.payment_attempts, public.webhook_events, public.admin_audit_logs
  to authenticated;
grant select on public.contact_enquiries to authenticated;
grant update (status) on public.contact_enquiries to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
-- rate_limits: no grant to anyone but service_role.

-- ---------- Policies: public content ----------
create policy "public reads" on public.temple_settings     for select to anon, authenticated using (true);
create policy "public reads" on public.opening_hours       for select to anon, authenticated using (true);
create policy "public reads" on public.schedule_exceptions for select to anon, authenticated using (true);
create policy "public reads open future slots" on public.availability_slots
  for select to anon, authenticated using (is_open and slot_date >= public.ist_today());
create policy "public reads current announcements" on public.announcements
  for select to anon, authenticated
  using (is_published
         and (starts_on is null or starts_on <= public.ist_today())
         and (ends_on   is null or ends_on   >= public.ist_today()));

-- Tables with an is_published flag: public sees published rows only.
do $$
declare t text;
begin
  foreach t in array array['pages','daily_poojas','pooja_types','events','gallery_assets','songs','donation_categories']
  loop
    execute format('create policy "public reads published" on public.%I for select to anon, authenticated using (is_published)', t);
  end loop;
end $$;

-- ---------- Policies: which staff roles may manage what ----------
-- (a single policy "for all" = read everything + insert/update/delete)
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('temple_settings',     array['super_admin','editor']),
      ('opening_hours',       array['super_admin','editor']),
      ('schedule_exceptions', array['super_admin','editor']),
      ('pages',               array['super_admin','editor']),
      ('announcements',       array['super_admin','editor']),
      ('daily_poojas',        array['super_admin','editor']),
      ('events',              array['super_admin','editor']),
      ('gallery_assets',      array['super_admin','editor']),
      ('songs',               array['super_admin','editor']),
      ('pooja_types',         array['super_admin','editor','booking_manager']),
      ('availability_slots',  array['super_admin','booking_manager']),
      ('donation_categories', array['super_admin','finance'])
    ) as v(tbl, roles)
  loop
    execute format(
      'create policy "staff manage" on public.%I for all to authenticated using (public.has_role(%s)) with check (public.has_role(%s))',
      r.tbl,
      (select string_agg(quote_literal(x), ',') from unnest(r.roles) x),
      (select string_agg(quote_literal(x), ',') from unnest(r.roles) x));
  end loop;
end $$;

-- Private data: read-only for the right staff.
create policy "staff read" on public.bookings               for select to authenticated using (public.has_role('super_admin', 'booking_manager'));
create policy "staff read" on public.booking_status_history for select to authenticated using (public.has_role('super_admin', 'booking_manager'));
create policy "staff read" on public.donations              for select to authenticated using (public.has_role('super_admin', 'finance'));
create policy "staff read" on public.payment_attempts       for select to authenticated using (public.has_role('super_admin', 'finance'));
create policy "staff read" on public.webhook_events         for select to authenticated using (public.has_role('super_admin', 'finance'));
create policy "staff read" on public.admin_audit_logs       for select to authenticated using (public.has_role('super_admin'));
create policy "staff read"   on public.contact_enquiries for select to authenticated using (public.has_role('super_admin', 'editor', 'booking_manager'));
create policy "staff update" on public.contact_enquiries for update to authenticated
  using (public.has_role('super_admin', 'editor', 'booking_manager')) with check (public.has_role('super_admin', 'editor', 'booking_manager'));

-- Profiles: you may see your own; only super admins manage everyone.
create policy "see own profile"    on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "super admin manage" on public.profiles for all to authenticated
  using (public.has_role('super_admin')) with check (public.has_role('super_admin'));
-- rate_limits: RLS on and NO policy = closed to everyone except the server.

-- ---------- Safety net: never lose the last super admin ----------
create function public.protect_last_super_admin() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
  begin
    if old.role = 'super_admin' and old.is_active
       and (tg_op = 'DELETE' or new.role <> 'super_admin' or not new.is_active)
       and not exists (select 1 from public.profiles p where p.role = 'super_admin' and p.is_active and p.id <> old.id) then
      raise exception 'cannot_remove_last_super_admin' using errcode = 'P0001';
    end if;
    return case when tg_op = 'DELETE' then old else new end;
  end $$;
create trigger profiles_protect_last_super_admin before update or delete on public.profiles
  for each row execute function public.protect_last_super_admin();

-- ---------- Audit trail on every table staff can change ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','temple_settings','pages','announcements','opening_hours','schedule_exceptions',
                           'daily_poojas','pooja_types','availability_slots','events','gallery_assets','songs',
                           'donation_categories','bookings','donations','contact_enquiries']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.log_audit()', t || '_audit', t);
  end loop;
end $$;

-- Final re-grant for functions created above (the revoke earlier ran before them).
grant execute on all functions in schema public to service_role;
