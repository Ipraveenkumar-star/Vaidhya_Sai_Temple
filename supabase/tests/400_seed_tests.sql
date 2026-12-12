\set ON_ERROR_STOP on
\set QUIET on
do $$
declare n int; tbl text;
begin
  select count(*) into n from public.temple_settings;               if n <> 1 then raise exception 'FAIL: temple_settings rows = %', n; end if;
  select count(*) into n from public.pooja_types where is_published; if n <> 4 then raise exception 'FAIL: published poojas = %', n; end if;
  select count(*) into n from public.availability_slots;            if n < 20 then raise exception 'FAIL: too few slots = %', n; end if;
  raise notice 'PASS: % bookable demo slots created', n;
  select count(*) into n from public.opening_hours;                 if n <> 14 then raise exception 'FAIL: opening_hours = %', n; end if;
  raise notice 'PASS: seed loaded (settings, 4 poojas, 14 opening sessions, events, songs, categories)';

  -- every seeded row is marked demo
  foreach tbl in array array['temple_settings','pages','announcements','opening_hours','daily_poojas','pooja_types','availability_slots','events','songs','donation_categories'] loop
    execute format('select count(*) from public.%I where not is_demo', tbl) into n;
    if n <> 0 then raise exception 'FAIL: % has % non-demo seeded rows', tbl, n; end if;
  end loop;
  raise notice 'PASS: every seeded row is flagged is_demo = true';

  -- seeded slots only fall on Thursdays/Sundays and never in the past
  select count(*) into n from public.availability_slots where extract(dow from slot_date) not in (0,4) or slot_date < public.ist_today();
  if n <> 0 then raise exception 'FAIL: % bad slots', n; end if;
  raise notice 'PASS: seeded slots are Thursdays/Sundays, none in the past';

  -- a booking on a demo slot, so clear_demo must also remove it
  perform public.create_booking((select id from public.availability_slots limit 1), 'Demo Tester', '9876500000', null, null, 'en', 'seed-test-key-000001');
end $$;
\i clear_demo.sql
do $$
declare n int; tbl text;
begin
  foreach tbl in array array['temple_settings','pages','announcements','opening_hours','daily_poojas','pooja_types','availability_slots','events','songs','donation_categories','bookings'] loop
    execute format('select count(*) from public.%I', tbl) into n;
    if n <> 0 then raise exception 'FAIL: clear_demo left % rows in %', n, tbl; end if;
  end loop;
  raise notice 'PASS: clear_demo.sql removed all demo data, including test bookings';
end $$;
\echo 'ALL SEED TESTS PASSED'
