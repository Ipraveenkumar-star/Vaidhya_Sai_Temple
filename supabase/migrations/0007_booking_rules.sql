-- =====================================================================
-- 0007_booking_rules.sql — Phase 5: booking safety rules
--   1. A phone number cannot hold the same slot twice, and may have at most
--      3 pending requests for future dates at one time.
--   2. Slots more than 120 days ahead cannot be requested.
--   3. A devotee can cancel their own request (reference + phone).
-- Run AFTER 0001–0006.
-- =====================================================================

-- Backstop at the table level: one live (pending/confirmed) request per phone per slot.
create unique index bookings_one_live_request_per_phone_slot
  on public.bookings (slot_id, phone) where status in ('pending', 'confirmed');

-- create_booking again, with the extra rules (same name and arguments, so existing permissions stay).
create or replace function public.create_booking(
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

    select * into v_existing from public.bookings where idempotency_key = p_idempotency_key;
    if found then return v_existing; end if;

    if not v_slot.is_open then raise exception 'slot_closed' using errcode = 'P0001'; end if;
    if v_slot.slot_date < public.ist_today() then raise exception 'slot_in_past' using errcode = 'P0001'; end if;
    if v_slot.slot_date > public.ist_today() + 120 then raise exception 'slot_too_far' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.pooja_types where id = v_slot.pooja_type_id and is_published) then
      raise exception 'pooja_unavailable' using errcode = 'P0001';
    end if;

    -- the same person asking twice for the same slot
    if exists (select 1 from public.bookings where slot_id = p_slot_id and phone = p_phone and status in ('pending', 'confirmed')) then
      raise exception 'duplicate_request' using errcode = 'P0001';
    end if;
    -- too many open requests from one phone number
    if (select count(*) from public.bookings b join public.availability_slots s on s.id = b.slot_id
         where b.phone = p_phone and b.status = 'pending' and s.slot_date >= public.ist_today()) >= 3 then
      raise exception 'too_many_pending' using errcode = 'P0001';
    end if;

    if v_slot.booked_count >= v_slot.capacity then raise exception 'slot_full' using errcode = 'P0001'; end if;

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

-- A devotee cancels their own request. Both the reference AND the phone must match.
-- Only pending or confirmed requests for today or later can be cancelled; the place is given back.
create function public.devotee_cancel_booking(p_reference text, p_phone text)
  returns public.booking_status
  language plpgsql security definer set search_path = ''
  as $$
  declare
    v_booking public.bookings;
    v_slot    public.availability_slots;
  begin
    select * into v_booking from public.bookings
     where reference = upper(btrim(p_reference)) and phone = p_phone for update;
    if not found then raise exception 'booking_not_found' using errcode = 'P0002'; end if;

    if v_booking.status = 'cancelled' then return v_booking.status; end if;     -- already done: safe to repeat
    if v_booking.status not in ('pending', 'confirmed') then raise exception 'not_cancellable' using errcode = 'P0001'; end if;

    select * into v_slot from public.availability_slots where id = v_booking.slot_id for update;
    if v_slot.slot_date < public.ist_today() then raise exception 'slot_in_past' using errcode = 'P0001'; end if;

    update public.bookings set status = 'cancelled', decided_at = now(), decision_note = 'Cancelled by the devotee'
     where id = v_booking.id;
    update public.availability_slots set booked_count = booked_count - 1 where id = v_booking.slot_id;
    insert into public.booking_status_history (booking_id, from_status, to_status, changed_by, note)
    values (v_booking.id, v_booking.status, 'cancelled', null, 'Cancelled by the devotee');
    return 'cancelled';
  end $$;

-- Only our own server may call it.
revoke all on function public.devotee_cancel_booking(text, text) from public, anon, authenticated;
grant execute on function public.devotee_cancel_booking(text, text) to service_role;
