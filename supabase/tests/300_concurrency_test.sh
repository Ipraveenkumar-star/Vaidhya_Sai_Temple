#!/usr/bin/env bash
# Race test: many devotees ask for the last places at the SAME moment.
set -uo pipefail
DB="${1:?database name}"
P="psql -X -q -t -A -d $DB"
$P -c "insert into public.pooja_types (slug, name, duration_min, is_published, is_demo) values ('race-pooja','{\"en\":\"Race\"}',30,true,true) on conflict do nothing" >/dev/null
SLOT=$($P -c "insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo) select id, public.ist_today()+10, '08:00', 3, true from public.pooja_types where slug='race-pooja' returning id")
SLOT=$(echo "$SLOT" | head -1)

ok=0; fail=0; pids=()
tmp=$(mktemp -d)
for i in $(seq 1 12); do
  ( $P -c "set role service_role" -c "select public.create_booking('$SLOT','Racer $i','90000000$(printf %02d $i)',null,null,'en','race-key-0000000$(printf %02d $i)')" >/dev/null 2>"$tmp/$i.err" && echo ok > "$tmp/$i.res" || echo fail > "$tmp/$i.res" ) &
  pids+=($!)
done
wait "${pids[@]}"
ok=$(cat "$tmp"/*.res | grep -c ok); fail=$(cat "$tmp"/*.res | grep -c fail)
booked=$($P -c "select booked_count from public.availability_slots where id='$SLOT'")
rows=$($P -c "select count(*) from public.bookings where slot_id='$SLOT'")
full_errs=$(cat "$tmp"/*.err | grep -c slot_full)

check() { if [ "$2" = "$3" ]; then echo "PASS: $1"; else echo "FAIL: $1 (expected $3, got $2)"; exit 1; fi; }
check "12 simultaneous requests for 3 places: exactly 3 succeed" "$ok" 3
check "the other 9 are refused with slot_full" "$full_errs" 9
check "slot counter equals 3" "$booked" 3
check "exactly 3 booking rows exist (nothing oversold)" "$rows" 3

# Same idempotency key sent 8 times at once -> one booking only
SLOT2=$($P -c "insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo) select id, public.ist_today()+11, '08:00', 5, true from public.pooja_types where slug='race-pooja' returning id" | head -1)
pids=()
for i in $(seq 1 8); do
  ( $P -c "set role service_role" -c "select public.create_booking('$SLOT2','Double Clicker','9111111111',null,null,'en','same-key-000000000001')" >/dev/null 2>&1 ) &
  pids+=($!)
done
wait "${pids[@]}"
check "8 identical double-click requests create exactly 1 booking" "$($P -c "select count(*) from public.bookings where slot_id='$SLOT2'")" 1
check "and take exactly 1 place" "$($P -c "select booked_count from public.availability_slots where id='$SLOT2'")" 1
rm -rf "$tmp"
