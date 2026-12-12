# supabase/ folder

| File | What it is | Where you run it |
|---|---|---|
| `migrations/0001…0005_*.sql` | Builds the database: tables, security rules, photo storage | Supabase SQL Editor, **in order** |
| `seed.sql` | DEMO placeholder data (all rows flagged `is_demo`) | SQL Editor, once, after the migrations |
| `clear_demo.sql` | Deletes all demo data before launch | SQL Editor, only when launching |
| `tests/` | Automated database tests (developer-only) | A LOCAL test PostgreSQL. **Never** run these in your real project: `000_supabase_shim.sql` creates fake roles |

Full beginner steps: `docs/SUPABASE_SETUP.md`.
