-- =====================================================================
-- 0002_content.sql — public website content (editable by staff)
-- Every table has: is_demo (so demo rows can be wiped before launch),
-- translated text as jsonb {ta,en,hi}, and an i18n_status review flag.
-- =====================================================================

-- One-row table with the temple's own details.
create table public.temple_settings (
  id                    smallint primary key default 1 check (id = 1),
  name                  jsonb not null check (public.is_l10n(name)),
  tagline               jsonb not null default '{}'::jsonb check (public.is_l10n(tagline)),
  address_line          jsonb not null default '{}'::jsonb check (public.is_l10n(address_line)),
  city                  text not null default '',
  state                 text not null default '',
  postcode              text not null default '' check (postcode = '' or postcode ~ '^[0-9]{6}$'),
  country               text not null default 'India',
  phone                 text not null default '' check (phone = '' or phone ~ '^\+?[0-9 ()-]{8,20}$'),
  email                 text not null default '' check (email = '' or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp              text not null default '' check (whatsapp = '' or whatsapp ~ '^\+?[0-9 ()-]{8,20}$'),
  map_query             text not null default '',
  coordinates_verified  boolean not null default false,
  verified_timings      boolean not null default false,
  verified_address      boolean not null default false,
  verified_contact      boolean not null default false,
  verified_history      boolean not null default false,
  i18n_status           jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_demo               boolean not null default false,
  updated_at            timestamptz not null default now()
);

-- Free-text pages (e.g. the temple's history for the About page).
create table public.pages (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title        jsonb not null check (public.is_l10n(title)),
  body         jsonb not null default '{}'::jsonb check (public.is_l10n(body)),
  i18n_status  jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_published boolean not null default false,
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.announcements (
  id           uuid primary key default gen_random_uuid(),
  title        jsonb not null check (public.is_l10n(title)),
  body         jsonb not null default '{}'::jsonb check (public.is_l10n(body)),
  starts_on    date,
  ends_on      date,
  i18n_status  jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_published boolean not null default false,
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

-- Weekly opening sessions. Times are India time.
create table public.opening_hours (
  id          uuid primary key default gen_random_uuid(),
  weekday     smallint not null check (weekday between 0 and 6),   -- 0 = Sunday
  session_no  smallint not null check (session_no between 1 and 3),
  open_time   time not null,
  close_time  time not null,
  is_demo     boolean not null default false,
  updated_at  timestamptz not null default now(),
  unique (weekday, session_no),
  check (open_time < close_time)
);

-- Special days: closed, or different hours (festivals, holidays).
create table public.schedule_exceptions (
  id          uuid primary key default gen_random_uuid(),
  on_date     date not null unique,
  is_closed   boolean not null default false,
  open_time   time,
  close_time  time,
  note        jsonb not null default '{}'::jsonb check (public.is_l10n(note)),
  is_demo     boolean not null default false,
  updated_at  timestamptz not null default now(),
  check (is_closed or (open_time is not null and close_time is not null and open_time < close_time))
);

-- Daily aarti / pooja timetable. weekdays NULL = every day.
create table public.daily_poojas (
  id           uuid primary key default gen_random_uuid(),
  at_time      time not null,
  title        jsonb not null check (public.is_l10n(title)),
  weekdays     smallint[] check (weekdays is null or (weekdays <@ array[0,1,2,3,4,5,6]::smallint[] and cardinality(weekdays) > 0)),
  i18n_status  jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_published boolean not null default false,
  is_demo      boolean not null default false,
  updated_at   timestamptz not null default now()
);

-- Poojas / sevas devotees can request.
create table public.pooja_types (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name            jsonb not null check (public.is_l10n(name)),
  description     jsonb not null default '{}'::jsonb check (public.is_l10n(description)),
  duration_min    integer not null check (duration_min between 1 and 600),
  offering_paise  integer check (offering_paise is null or offering_paise > 0),  -- ₹1 = 100 paise
  requires_booking boolean not null default true,
  i18n_status     jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_published    boolean not null default false,
  is_demo         boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Dates/times when a pooja can be booked, and how many requests fit.
create table public.availability_slots (
  id             uuid primary key default gen_random_uuid(),
  pooja_type_id  uuid not null references public.pooja_types (id) on delete restrict,
  slot_date      date not null,
  start_time     time not null,
  capacity       integer not null check (capacity >= 0),
  booked_count   integer not null default 0 check (booked_count >= 0),
  is_open        boolean not null default true,
  is_demo        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (pooja_type_id, slot_date, start_time),
  check (booked_count <= capacity)          -- can NEVER be oversold
);
create index availability_slots_date_idx on public.availability_slots (slot_date);

create table public.events (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  event_date   date not null,
  start_time   time,
  title        jsonb not null check (public.is_l10n(title)),
  summary      jsonb not null default '{}'::jsonb check (public.is_l10n(summary)),
  body         jsonb not null default '{}'::jsonb check (public.is_l10n(body)),
  i18n_status  jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_published boolean not null default false,
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index events_date_idx on public.events (event_date);

-- Photos. A published photo MUST have a stored file and recorded permission.
create table public.gallery_assets (
  id                 uuid primary key default gen_random_uuid(),
  storage_path       text,                        -- path inside the "gallery" storage bucket
  category           public.gallery_category not null,
  caption            jsonb not null default '{}'::jsonb check (public.is_l10n(caption)),
  alt_text           jsonb not null default '{}'::jsonb check (public.is_l10n(alt_text)),
  permission_confirmed boolean not null default false,   -- temple has the right to show it; devotees consented
  sort_order         integer not null default 0,
  is_published       boolean not null default false,
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (not is_published or (storage_path is not null and permission_confirmed))
);

-- Bhajans / aarti. Lyrics and audio only when the temple has the rights.
create table public.songs (
  id               uuid primary key default gen_random_uuid(),
  title            jsonb not null check (public.is_l10n(title)),
  kind             public.song_kind not null,
  languages        text[] not null check (cardinality(languages) > 0 and languages <@ array['ta','en','hi']),
  lyrics           jsonb check (lyrics is null or public.is_l10n(lyrics)),
  audio_path       text,
  rights_confirmed boolean not null default false,
  is_published     boolean not null default false,
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (rights_confirmed or (lyrics is null and audio_path is null))
);

create table public.donation_categories (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name         jsonb not null check (public.is_l10n(name)),
  description  jsonb not null default '{}'::jsonb check (public.is_l10n(description)),
  i18n_status  jsonb not null default '{"ta":"draft","en":"draft","hi":"draft"}' check (public.is_i18n_status(i18n_status)),
  is_published boolean not null default false,
  is_demo      boolean not null default false,
  sort_order   integer not null default 0,
  updated_at   timestamptz not null default now()
);

-- Keep updated_at honest on every content table.
do $$
declare t text;
begin
  foreach t in array array['temple_settings','pages','announcements','opening_hours','schedule_exceptions',
                           'daily_poojas','pooja_types','availability_slots','events','gallery_assets','songs','donation_categories']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
  end loop;
end $$;
