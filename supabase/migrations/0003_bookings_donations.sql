-- =====================================================================
-- 0003_bookings_donations.sql — private data (devotees' details) + the
-- functions that safely create and approve booking requests.
-- =====================================================================

create table public.bookings (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique check (reference ~ '^SAI-[0-9A-F]{8}$'),
  slot_id          uuid not null references public.availability_slots (id) on delete restrict,
  devotee_name     text not null check (char_length(devotee_name) between 2 and 100),
  phone            text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  email            text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  note             text check (note is null or char_length(note) <= 500),
  language         text not null default 'en' check (language in ('ta','en','hi')),
  status           public.booking_status not null default 'pending',
  idempotency_key  text not null unique check (char_length(idempotency_key) between 16 and 100),
  decided_by       uuid references public.profiles (id) on delete set null,
  decided_at       timestamptz,
  decision_note    text check (decision_note is null or char_length(decision_note) <= 500),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  is_demo          boolean not null default false
);
create index bookings_slot_idx on public.bookings (slot_id);
create index bookings_status_idx on public.bookings (status, created_at desc);
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();

create table public.booking_status_history (
  id           bigint generated always as identity primary key,
  booking_id   uuid not null references public.bookings (id) on delete cascade,
  from_status  public.booking_status,
  to_status    public.booking_status not null,
  changed_by   uuid,
  note         text,
  created_at   timestamptz not null default now()
);
create index booking_status_history_booking_idx on public.booking_status_history (booking_id, created_at);

-- Donations (tables only in Phase 3; payment code arrives in Phase 6). Money = integer paise.
create table public.donations (
  id                  uuid primary key default gen_random_uuid(),
  reference           text not null unique check (reference ~ '^DON-[0-9A-F]{8}$'),
  category_id         uuid references public.donation_categories (id) on delete restrict,
  amount_paise        integer not null check (amount_paise >= 100),            -- at least ₹1
  currency            text not null default 'INR' check (currency = 'INR'),
  donor_name          text check (donor_name is null or char_length(donor_name) between 2 and 100),
  donor_phone         text check (donor_phone is null or donor_phone ~ '^\+?[0-9]{8,15}$'),
  donor_email         text check (donor_email is null or donor_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  is_anonymous        boolean not null default false,
  status              public.donation_status not null default 'created',
  provider            text not null default 'razorpay',
  provider_order_id   text unique,
  provider_payment_id text unique,
  idempotency_key     text not null unique check (char_length(idempotency_key) between 16 and 100),
  paid_at             timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  is_demo             boolean not null default false,
  check (status <> 'paid' or (paid_at is not null and provider_payment_id is not null))
);
create trigger donations_updated_at before update on public.donations for each row execute function public.set_updated_at();

create table public.payment_attempts (
  id                bigint generated always as identity primary key,
  donation_id       uuid not null references public.donations (id) on delete cascade,
  provider_order_id text,
  status            text not null,
  error_code        text,
  created_at        timestamptz not null default now()
);

-- Every payment-provider notification is stored once. The event id is the
-- primary key, so a repeated notification can never be processed twice.
create table public.webhook_events (
  event_id      text primary key,
  provider      text not null,
  event_type    text not null,
  payload       jsonb not null,
  received_at   timestamptz not null default now(),
  processed_at  timestamptz
);

create table public.contact_enquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 100),
  phone       text check (phone is null or phone ~ '^\+?[0-9]{8,15}$'),
  email       text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message     text not null check (char_length(message) between 5 and 2000),
  status      public.enquiry_status not null default 'new',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (phone is not null or email is not null)
);
create trigger contact_enquiries_updated_at before update on public.contact_enquiries for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- create_booking: the ONLY way a booking request is created.
-- Called by our server. It locks the slot row, so two people asking for
-- the last place at the same moment cannot both get it.
-- Pending requests hold a place; rejecting/cancelling releases it.
-- Sending the same idempotency key twice returns the same booking
-- (protects against double-clicks and retries).
-- ---------------------------------------------------------------------
create function public.create_booking(
  p_slot_id uuid, p_name text, p_phone text, p_email text, p_note text, p_language text, p_idempotency_key text
) returns public.bookings
  language plpgsql security definer set search_path = ''
  as $$
  declare
    v_slot     public.availability_slots;
    v_existing public.bookings;
    v_booking  public.bookings;
    v_ref      text;
  begin
    if p_idempotency_key is null or char_length(p_idempotency_key) < 16 then
      raise exception 'invalid_idempotency_key' using errcode = '22023';
    end if;

    select * into v_existing from public.bookings where idempotency_key = p_idempotency_key;
    if found then return v_existing; end if;

    select * into v_slot from public.availability_slots where id = p_slot_id for update;   -- the lock
    if not found then raise exception 'slot_not_found' using errcode = 'P0002'; end if;

    -- A duplicate request may have finished while we waited for the lock.
    select * into v_existing from public.bookings where idempotency_key = p_idempotency_key;
    if found then return v_existing; end if;

    if not v_slot.is_open then raise exception 'slot_closed' using errcode = 'P0001'; end if;
    if v_slot.slot_date < public.ist_today() then raise exception 'slot_in_past' using errcode = 'P0001'; end if;
    if v_slot.booked_count >= v_slot.capacity then raise exception 'slot_full' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.pooja_types where id = v_slot.pooja_type_id and is_published) then
      raise exception 'pooja_unavailable' using errcode = 'P0001';
    end if;

    loop
      v_ref := 'SAI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      exit when not exists (select 1 from public.bookings where reference = v_ref);
    end loop;

    insert into public.bookings (reference, slot_id, devotee_name, phone, email, note, language, idempotency_key)
    values (v_ref, p_slot_id, btrim(p_name), p_phone, nullif(btrim(p_email), ''), nullif(btrim(p_note), ''), coalesce(p_language, 'en'), p_idempotency_key)
    returning * into v_booking;

    update public.availability_slots set booked_count = booked_count + 1 where id = p_slot_id;
    insert into public.booking_status_history (booking_id, from_status, to_status, note)
    values (v_booking.id, null, 'pending', 'Request received');
    return v_booking;
  end $$;

-- ---------------------------------------------------------------------
-- decide_booking: staff approve / reject / cancel / complete a request.
-- Only allowed status changes go through; places are released correctly.
-- ---------------------------------------------------------------------
create function public.decide_booking(p_booking_id uuid, p_new_status public.booking_status, p_note text default null)
  returns public.bookings
  language plpgsql security definer set search_path = ''
  as $$
  declare
    v_old     public.bookings;
    v_new     public.bookings;
    v_allowed boolean;
  begin
    if not public.has_role('super_admin', 'booking_manager') then
      raise exception 'forbidden' using errcode = '42501';
    end if;

    select * into v_old from public.bookings where id = p_booking_id for update;
    if not found then raise exception 'booking_not_found' using errcode = 'P0002'; end if;

    v_allowed := case v_old.status
      when 'pending'   then p_new_status in ('confirmed', 'rejected', 'cancelled')
      when 'confirmed' then p_new_status in ('cancelled', 'completed')
      else false
    end;
    if not v_allowed then raise exception 'invalid_transition' using errcode = 'P0001'; end if;

    update public.bookings
       set status = p_new_status, decided_by = (select auth.uid()), decided_at = now(), decision_note = nullif(btrim(p_note), '')
     where id = p_booking_id
    returning * into v_new;

    if p_new_status in ('rejected', 'cancelled') then          -- give the place back
      update public.availability_slots set booked_count = booked_count - 1 where id = v_old.slot_id;
    end if;

    insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, note)
    values (p_booking_id, v_old.status, p_new_status, (select auth.uid()), nullif(btrim(p_note), ''));
    return v_new;
  end $$;

-- Devotee status check: reference + phone must BOTH match. Returns only
-- what the devotee needs to see. Called by our server (rate-limited).
create function public.lookup_booking(p_reference text, p_phone text)
  returns table (reference text, status public.booking_status, pooja_name jsonb, slot_date date, start_time time, decision_note text)
  language sql stable security definer set search_path = ''
  as $$
    select b.reference, b.status, p.name, s.slot_date, s.start_time, b.decision_note
    from public.bookings b
    join public.availability_slots s on s.id = b.slot_id
    join public.pooja_types p on p.id = s.pooja_type_id
    where b.reference = upper(btrim(p_reference)) and b.phone = p_phone
  $$;
