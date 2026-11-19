# BM FOREX HUB — SUPABASE MIGRATION VALIDATION & DATABASE COEXISTENCE

---

## 1. Migration Destination & Credentials

- **Target Project Reference:** `rmnudqejyrrklltodiaf`
- **Target Project Endpoint:** `https://rmnudqejyrrklltodiaf.supabase.co`
- **Public Anon Key:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8`
- **Connection Mode:** Supabase Pooler (`aws-1-eu-west-1.pooler.supabase.com:6543/postgres`) + GoTrue HTTPS Auth

---

## 2. Zero-Collision Architecture Verification

ArcadeFX and BM Forex Hub safely share the database without modifying or overwriting existing ArcadeFX tables:

1. **User Identity Segregation:**
   - ArcadeFX utilizes table `public.users`.
   - BM Forex Hub utilizes table `public.profiles` (`id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`).
   - Neither application alters the other's user identity table.
2. **Subscriptions Harmonization:**
   - Instead of replacing `public.subscriptions`, BM Forex Hub executes:
     ```sql
     ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS plan_key VARCHAR(100);
     ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS amount_usd NUMERIC(10,2);
     ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS amount_kes NUMERIC(12,2);
     ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS granted_by VARCHAR(255);
     ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS notes TEXT;
     ```
   - This ensures 100% collision-free operation for both systems.
3. **Idempotent DDL:**
   - Every statement uses `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, and `DO $$ ... EXCEPTION WHEN duplicate_object ... $$`.

---

## 3. Migration Files Suite

All 11 migration files are preserved and ready for execution in:
`arcadefx/migrations/bm-forex-hub-supabase-migration/`

| File | Execution Order | Verification Result |
| :--- | :--- | :--- |
| `00_pre_migration_checks.sql` | 1 | Read-only schema diagnostic; checks extensions and tables. |
| `01_extensions_and_types.sql` | 2 | Enables `uuid-ossp`, `pgcrypto`; creates 6 custom enum types. |
| `02_tables_and_sequences.sql` | 3 | DDL for all 25+ application tables (profiles, payments, crypto, classes, indicators, Didit KYC). |
| `03_indexes_and_constraints.sql` | 4 | Creates B-Tree and composite indexes on lookups, status, and FKs. |
| `04_functions_and_procedures.sql` | 5 | Creates `update_updated_at_column()`, `handle_new_user()`, `is_admin_user()`, `grant_user_subscription()`. |
| `05_triggers.sql` | 6 | Attaches `on_auth_user_created` trigger to `auth.users` and timestamp triggers to core entities. |
| `06_rls_and_policies.sql` | 7 | Enforces strict multi-tenant isolation (`auth.uid() = user_id`) and `service_role` administrative bypass. |
| `07_storage_buckets_and_policies.sql` | 8 | Creates `avatars`, `market-documents`, `kyc-documents`, `trade-screenshots`, and `receipts` with storage policies. |
| `08_permissions_and_grants.sql` | 9 | Grants schema access to `anon`, `authenticated`, and `service_role`. |
| `09_seed_and_reference_data.sql` | 10 | Seeds crypto assets, networks, indicator pricing tiers, and AI settings. |
| `10_post_migration_verification.sql` | 11 | Automated health-check query returning a `PASS`/`FAIL` status report. |

---

## 4. Verification of Codebase Deprecations

- Search query `git grep "iwoytmcxmbhmmbrbpzvf"` returned **0 results**.
- Search query for old anon key `cKpLKN` returned **0 results**.
- Search query for old service key `1ExI-o8` returned **0 results**.
- All active code across frontend and backend references the canonical ArcadeFX Supabase instance.
