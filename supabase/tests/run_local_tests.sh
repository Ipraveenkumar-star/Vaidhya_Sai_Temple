#!/usr/bin/env bash
# Optional developer check: runs the database migrations + security tests on a LOCAL PostgreSQL.
# Needs PostgreSQL 15+ and a superuser connection (env PGHOST/PGUSER/PGPASSWORD as usual).
# NEVER point this at your real Supabase database: the shim file creates fake roles/schemas.
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-sai_test}"
PSQL="psql -X -q -v ON_ERROR_STOP=1"
dropdb --if-exists "$DB" && createdb "$DB"
run() { $PSQL -d "$DB" -f "$1"; }

run tests/000_supabase_shim.sql
for f in migrations/000*.sql; do run "$f"; done
run tests/100_test_helpers.sql
echo "--- security tests"
$PSQL -d "$DB" -f tests/200_security_tests.sql 2>&1 | grep -E "PASS|FAIL|ERROR|==|ALL" | sed 's/^psql:[^ ]* //' 
echo "--- translation workflow tests"
$PSQL -d "$DB" -f tests/210_workflow_tests.sql 2>&1 | grep -E "PASS|FAIL|ERROR|==|ALL" | sed 's/^psql:[^ ]* //'
echo "--- booking rule tests"
$PSQL -d "$DB" -f tests/220_booking_rules_tests.sql 2>&1 | grep -E "PASS|FAIL|ERROR|==|ALL" | sed 's/^psql:[^ ]* //'
echo "--- concurrency test"
bash tests/300_concurrency_test.sh "$DB"

# Seed + clear_demo on a fresh copy
dropdb --if-exists "${DB}_seed" && createdb "${DB}_seed"
run_s() { $PSQL -d "${DB}_seed" -f "$1"; }
run_s tests/000_supabase_shim.sql; for f in migrations/000*.sql; do run_s "$f"; done
run_s seed.sql
echo "--- seed + clear_demo"
$PSQL -d "${DB}_seed" -f tests/400_seed_tests.sql 2>&1 | grep -E "PASS|FAIL|ERROR|ALL" | sed 's/^psql:[^ ]* //'
