-- =====================================================================
-- 0001_foundation.sql
-- Shirdi Chenguttai Vaidhiya Saaye Temple — Phase 3, step 1 of 5
-- Types, helper functions, staff profiles, audit log, rate limits.
-- Run the 5 migration files IN ORDER (0001 → 0005) in the Supabase SQL Editor.
-- =====================================================================

-- ---------- Enumerations (fixed lists of allowed values) ----------
create type public.app_role as enum ('super_admin', 'editor', 'booking_manager', 'finance');
create type public.booking_status as enum ('pending', 'confirmed', 'rejected', 'cancelled', 'completed');
create type public.donation_status as enum ('created', 'pending', 'paid', 'failed', 'refunded');
create type public.gallery_category as enum ('temple', 'pooja', 'events', 'festivals');
create type public.song_kind as enum ('aarti', 'bhajan');
create type public.enquiry_status as enum ('new', 'read', 'replied', 'spam');

-- ---------- Small helper functions ----------

-- Today's date in India (the temple's timezone), whatever the server clock says.
create function public.ist_today() returns date
  language sql stable
  as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- Translated text is stored as {"ta": "...", "en": "...", "hi": "..."}.
-- This checks the shape: an object whose keys are only ta/en/hi and whose values are text.
create function public.is_l10n(v jsonb) returns boolean
  language sql immutable
  as $$
    select jsonb_typeof(v) = 'object'
       and not exists (
         select 1 from jsonb_each(v) e
         where e.key not in ('ta', 'en', 'hi') or jsonb_typeof(e.value) <> 'string'
       )
  $$;

-- Review state of each language: draft -> reviewed -> temple_approved.
create function public.is_i18n_status(v jsonb) returns boolean
  language sql immutable
  as $$
    select jsonb_typeof(v) = 'object'
       and not exists (
         select 1 from jsonb_each(v) e
         where e.key not in ('ta', 'en', 'hi')
            or jsonb_typeof(e.value) <> 'string'
            or (e.value #>> '{}') not in ('draft', 'reviewed', 'temple_approved')
       )
  $$;

-- Keeps the "updated_at" column honest.
create function public.set_updated_at() returns trigger
  language plpgsql
  as $$
  begin
    new.updated_at := now();
    return new;
  end $$;

-- ---------- Staff profiles ----------
-- A person can log in to the admin area only if they have an ACTIVE row here.
-- Nobody gets a row automatically: the first super admin is added by hand
-- (see docs/SUPABASE_SETUP.md), later ones by a super admin.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 2 and 100),
  role        public.app_role not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- "Is the person making this request an active staff member with one of these roles?"
-- SECURITY DEFINER lets it read profiles even though visitors cannot.
create function public.has_role(variadic allowed public.app_role[]) returns boolean
  language sql stable security definer set search_path = ''
  as $$
    select exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_active and p.role = any (allowed)
    )
  $$;

-- ---------- Audit log (who changed what, when). Append-only. ----------
create table public.admin_audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,                 -- null = a server process, not a person
  action      text not null,        -- INSERT / UPDATE / DELETE / custom
  entity      text not null,        -- table name
  entity_id   text,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_entity_idx on public.admin_audit_logs (entity, entity_id);

-- Trigger function: records WHICH columns changed, never the values
-- (values could contain phone numbers or names).
create function public.log_audit() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
  declare
    v_row     jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
    v_changed jsonb := '[]'::jsonb;
  begin
    if tg_op = 'UPDATE' then
      select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb) into v_changed
      from jsonb_each(to_jsonb(new)) n
      where to_jsonb(old) -> n.key is distinct from n.value and n.key <> 'updated_at';
    end if;
    insert into public.admin_audit_logs (actor_id, action, entity, entity_id, details)
    values ((select auth.uid()), tg_op, tg_table_name, v_row ->> 'id',
            case when tg_op = 'UPDATE' then jsonb_build_object('changed', v_changed) else '{}'::jsonb end);
    return null;
  end $$;

-- ---------- Rate limiting (stops form spam) ----------
create table public.rate_limits (
  key           text not null,
  window_start  timestamptz not null,
  hits          integer not null default 0,
  primary key (key, window_start)
);

-- Counts one hit and answers "is this visitor still within the limit?".
-- Called only by our server (never directly by the browser).
create function public.record_rate_limit(p_key text, p_window_seconds integer, p_max integer)
  returns boolean
  language plpgsql security definer set search_path = ''
  as $$
  declare
    v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
    v_hits   integer;
  begin
    if p_window_seconds < 1 or p_max < 1 then
      raise exception 'invalid rate limit settings' using errcode = '22023';
    end if;
    insert into public.rate_limits as r (key, window_start, hits)
    values (p_key, v_window, 1)
    on conflict (key, window_start) do update set hits = r.hits + 1
    returning r.hits into v_hits;
    delete from public.rate_limits where window_start < now() - interval '2 days';
    return v_hits <= p_max;
  end $$;
