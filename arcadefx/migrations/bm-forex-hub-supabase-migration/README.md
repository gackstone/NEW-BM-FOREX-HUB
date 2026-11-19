# BM Forex Hub &rarr; ArcadeFX Supabase Infrastructure Transfer
## Operator Execution Manual & Runbook

**Destination Supabase Project:** ArcadeFX  
**Project ID / Reference:** `rmnudqejyrrklltodiaf`  
**Project Dashboard:** [https://supabase.com/dashboard/project/rmnudqejyrrklltodiaf](https://supabase.com/dashboard/project/rmnudqejyrrklltodiaf)  
**Supabase REST Endpoint:** `https://rmnudqejyrrklltodiaf.supabase.co`  
**Migration Directory:** `arcadefx/migrations/bm-forex-hub-supabase-migration/`  

---

### Overview & Collision Protection Guarantee

This migration transfers the complete database infrastructure of BM Forex Hub into ArcadeFX's existing Supabase project.

> [!IMPORTANT]
> **ArcadeFX Database Safety:** Under no circumstances are existing ArcadeFX tables dropped, overwritten, or reset. All SQL scripts use non-destructive, idempotent patterns (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, and `ON CONFLICT DO NOTHING / UPDATE`).

---

### Step-by-Step Execution Sequence

Open the **ArcadeFX Supabase Web Dashboard** &rarr; select **SQL Editor** from the left navigation bar &rarr; click **New Query**. Copy and execute each file in the exact sequential order below:

| Sequence | File Name | Purpose | Action Required / Expected Outcome |
|---|---|---|---|
| **Step 0** | [`00_pre_migration_checks.sql`](./00_pre_migration_checks.sql) | **Diagnostic Pre-Flight** | Verifies database connectivity, installed extensions, and displays existing ArcadeFX tables. **100% Read-Only.** |
| **Step 1** | [`01_extensions_and_types.sql`](./01_extensions_and_types.sql) | **Extensions & Domain Types** | Enables `uuid-ossp`, `pgcrypto`, and creates enums (`crypto_txn_type`, `crypto_txn_status`, `crypto_asset_kind`, `class_live_status`). |
| **Step 2** | [`02_tables_and_sequences.sql`](./02_tables_and_sequences.sql) | **Master DDL Tables** | Creates `profiles`, `payments`, `crypto_transactions`, `crypto_wallets`, `live_classes`, `indicator_plans`, `elite_circle_enrollments`, `copy_traders`, `kyc_verifications`, and CMS tables. Harmonizes `subscriptions` with additive columns. |
| **Step 3** | [`03_indexes_and_constraints.sql`](./03_indexes_and_constraints.sql) | **Performance Indexes** | Builds B-Tree & composite indexes on lookups, references, and foreign keys. |
| **Step 4** | [`04_functions_and_procedures.sql`](./04_functions_and_procedures.sql) | **Functions & Stored Logic** | Deploys `handle_new_user()` crash-proof signup hook, `is_admin_user()`, and `grant_user_subscription()` RPC. |
| **Step 5** | [`05_triggers.sql`](./05_triggers.sql) | **Database Automation** | Reconnects `on_auth_user_created` trigger to `auth.users` and establishes auto-updating timestamps. |
| **Step 6** | [`06_rls_and_policies.sql`](./06_rls_and_policies.sql) | **Row Level Security (RLS)** | Activates RLS across all 25+ tables with strict tenant isolation (`auth.uid() = user_id`) and privileged `service_role` administrative bypass. |
| **Step 7** | [`07_storage_buckets_and_policies.sql`](./07_storage_buckets_and_policies.sql) | **S3 Storage Buckets & Policies** | Creates buckets (`avatars`, `market-documents`, `kyc-documents`, `trade-screenshots`, `receipts`) and applies storage RLS policies. |
| **Step 8** | [`08_permissions_and_grants.sql`](./08_permissions_and_grants.sql) | **Role & API Privileges** | Grants schema usage, table permissions, and sequence usages to `anon`, `authenticated`, and `service_role`. |
| **Step 9** | [`09_seed_and_reference_data.sql`](./09_seed_and_reference_data.sql) | **Seed Catalogs & Reference Data** | Inserts canonical crypto assets (KES, USDT, etc.), networks, indicator plans, and market categories. |
| **Step 10** | [`10_post_migration_verification.sql`](./10_post_migration_verification.sql) | **Automated Health Check** | Runs a self-auditing test suite verifying all tables, RLS statuses, triggers, and catalog counts. Outputs a clean verification table. |

---

### Dashboard Configuration Checklist (After SQL Execution)

Once the 10 SQL files have been executed:

1. **Authentication Redirect URLs:**
   - In Supabase Dashboard &rarr; **Authentication** &rarr; **URL Configuration**:
     - Site URL: `https://arcadefx.live`
     - Additional Redirect URLs:
       - `https://arcadefx.live/**`
       - `https://arcadefx.live/auth/callback`
       - `http://localhost:5173/**`
2. **Storage Settings:**
   - Under **Storage**, confirm the 5 buckets are visible:
     - `avatars` (Public: Yes)
     - `market-documents` (Public: Yes)
     - `trade-screenshots` (Public: Yes)
     - `kyc-documents` (Public: No, Private)
     - `receipts` (Public: No, Private)
3. **Environment Secrets in Vercel / Production:**
   - Confirm `SUPABASE_SERVICE_ROLE_KEY` is set in Vercel's environment variables dashboard for `arcadefx.live`.
   - Never commit or expose `SUPABASE_SERVICE_ROLE_KEY` in frontend source code.

---

### Troubleshooting Common SQL Scenarios

- **"Type already exists":** Handled automatically by the `DO $$ BEGIN ... EXCEPTION WHEN duplicate_object ... END $$;` blocks in file 01.
- **"Policy already exists":** All policies in file 06 execute `DROP POLICY IF EXISTS "..." ON table;` before `CREATE POLICY`.
- **"Trigger already exists":** Handled via `DROP TRIGGER IF EXISTS ...`.
