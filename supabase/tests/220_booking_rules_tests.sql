\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
-- Uses staff from 200_security_tests.sql: a3 = booking manager

\echo '== 15. Booking rules (Phase 5) =='
insert into public.pooja_types (slug, name, duration_min, is_published, is_demo) values ('bk-pooja', '{"en":"Booking Test"}', 30, true, true);
insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo)
  select p.id, public.ist_today() + d, '08:00', 5, true from public.pooja_types p, unnest(array[6,7,8,9,200]) d where p.slug = 'bk-pooja';
select id as s6   from public.availability_slots where slot_date = public.ist_today() + 6   and pooja_type_id = (select id from public.pooja_types where slug = 'bk-pooja') \gset
select id as s7   from public.availability_slots where slot_date = public.ist_today() + 7   and pooja_type_id = (select id from public.pooja_types where slug = 'bk-pooja') \gset
select id as s8   from public.availability_slots where slot_date = public.ist_today() + 8   and pooja_type_id = (select id from public.pooja_types where slug = 'bk-pooja') \gset
select id as s9   from public.availability_slots where slot_date = public.ist_today() + 9   and pooja_type_id = (select id from public.pooja_types where slug = 'bk-pooja') \gset
select id as s200 from public.availability_slots where slot_date = public.ist_today() + 200 and pooja_type_id = (select id from public.pooja_types where slug = 'bk-pooja') \gset

set role service_role;
select (public.create_booking(:'s6', 'Rule Tester', '+919800000001', null, null, 'en', 'rule-key-0000000001')).reference as r1 \gset
select t.ok(:'r1' like 'SAI-%', 'first request accepted');
select t.refused(format($q$select public.create_booking(%L, 'Rule Tester', '+919800000001', null, null, 'en', 'rule-key-0000000002')$q$, :'s6'), 'same phone cannot request the same slot twice', 'duplicate_request');
select t.ok((public.create_booking(:'s7', 'Rule Tester', '+919800000001', null, null, 'en', 'rule-key-0000000003')).reference like 'SAI-%', 'same phone can request a different slot');
select t.ok((public.create_booking(:'s8', 'Rule Tester', '+919800000001', null, null, 'en', 'rule-key-0000000004')).reference like 'SAI-%', 'third open request accepted');
select t.refused(format($q$select public.create_booking(%L, 'Rule Tester', '+919800000001', null, null, 'en', 'rule-key-0000000005')$q$, :'s9'), 'a 4th open request from one phone is refused', 'too_many_pending');
select t.ok((public.create_booking(:'s9', 'Someone Else', '+919800000002', null, null, 'en', 'rule-key-0000000006')).reference like 'SAI-%', 'a different phone is not affected by that limit');
select t.refused(format($q$select public.create_booking(%L, 'Far Future', '+919800000003', null, null, 'en', 'rule-key-0000000007')$q$, :'s200'), 'slots more than 120 days ahead are refused', 'slot_too_far');
reset role;

select t.refused(format($q$insert into public.bookings (reference, slot_id, devotee_name, phone, idempotency_key) values ('SAI-ABCDEF01', %L, 'Dup Direct', '+919800000001', 'direct-dup-key-0000001')$q$, :'s6'), 'the table itself also blocks a duplicate live request', 'duplicate key');

\echo '-- devotee cancellation'
set role service_role;
select t.refused(format($q$select public.devotee_cancel_booking(%L, '+919811111111')$q$, :'r1'), 'cancel with the wrong phone is refused', 'booking_not_found');
select t.refused($$select public.devotee_cancel_booking('SAI-00000000', '+919800000001')$$, 'cancel with an unknown reference is refused', 'booking_not_found');
select t.ok((select booked_count from public.availability_slots where id = :'s6') = 1, 'slot holds 1 place before cancelling');
select t.ok(public.devotee_cancel_booking(lower(:'r1'), '+919800000001') = 'cancelled', 'devotee can cancel with reference + phone (case-insensitive)');
select t.ok((select booked_count from public.availability_slots where id = :'s6') = 0, 'the place is given back');
select t.ok(public.devotee_cancel_booking(:'r1', '+919800000001') = 'cancelled', 'cancelling twice is harmless');
select t.ok((select booked_count from public.availability_slots where id = :'s6') = 0, 'and does not give the place back twice');
select t.ok((public.create_booking(:'s6', 'Rule Tester', '+919800000001', null, null, 'en', 'rule-key-0000000008')).reference like 'SAI-%', 'after cancelling, the same phone can request that slot again');
reset role;
select t.ok((select count(*) from public.booking_status_history h join public.bookings b on b.id = h.booking_id where b.reference = :'r1' and h.note = 'Cancelled by the devotee' and h.changed_by is null) = 1, 'history records the devotee cancellation once');

-- not cancellable once rejected; not cancellable after the date
set role service_role;
select (public.create_booking(:'s9', 'Reject Me', '+919800000004', null, null, 'en', 'rule-key-0000000009')).id as rej \gset
select (select reference from public.bookings where id = :'rej') as rejref \gset
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
set role authenticated;
select t.ok((public.decide_booking(:'rej', 'rejected', 'Full')).status = 'rejected', 'staff reject a request');
reset role;
set role service_role;
select t.refused(format($q$select public.devotee_cancel_booking(%L, '+919800000004')$q$, :'rejref'), 'a rejected request cannot be cancelled by the devotee', 'not_cancellable');
select (public.create_booking(:'s8', 'Past Soon', '+919800000005', null, null, 'en', 'rule-key-0000000010')).reference as pastref \gset
reset role;
update public.availability_slots set slot_date = public.ist_today() - 1 where id = :'s8';
set role service_role;
select t.refused(format($q$select public.devotee_cancel_booking(%L, '+919800000005')$q$, :'pastref'), 'a request for a past date cannot be cancelled', 'slot_in_past');
reset role;
set role anon;
select t.refused($$select public.devotee_cancel_booking('SAI-00000000', '+919800000001')$$, 'visitors cannot call the cancel function directly', 'permission denied');
reset role;
\echo 'ALL BOOKING RULE TESTS PASSED'

\echo '-- slot management as staff (the exact operations the admin screen performs)'
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
set role authenticated;
select t.ok(t.affected(format($q$insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_open) select id, public.ist_today() + 30, '09:00', 4, true from public.pooja_types where slug = 'bk-pooja' on conflict (pooja_type_id, slot_date, start_time) do nothing$q$)) = 1, 'booking manager can create a slot');
select t.ok(t.affected(format($q$insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_open) select id, public.ist_today() + 30, '09:00', 99, true from public.pooja_types where slug = 'bk-pooja' on conflict (pooja_type_id, slot_date, start_time) do nothing$q$)) = 0, 'creating the same slot again is skipped, not changed');
select t.ok((select capacity from public.availability_slots where slot_date = public.ist_today() + 30) = 4, 'the existing slot kept its capacity');
select t.refused(format($q$update public.availability_slots set capacity = 0 where id = %L$q$, :'s9'), 'capacity cannot go below the places already held', 'check constraint');
select t.refused(format($q$delete from public.availability_slots where id = %L$q$, :'s9'), 'a slot with booking requests cannot be deleted', 'foreign key');
select t.ok(t.affected(format($q$delete from public.availability_slots where slot_date = public.ist_today() + 30$q$)) = 1, 'an empty slot can be deleted');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
set role authenticated;
select t.refused(format($q$insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity) select id, public.ist_today() + 31, '09:00', 4 from public.pooja_types where slug = 'bk-pooja' on conflict do nothing$q$), 'an editor cannot create slots', 'row-level security');
reset role;
\echo 'ALL SLOT MANAGEMENT TESTS PASSED'
