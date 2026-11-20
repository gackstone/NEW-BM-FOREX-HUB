# BM FOREX HUB &rarr; ARCADEFX PRODUCTION MIGRATION RUNBOOK

**Runbook ID:** `RB-BMFX-AFX-20261120`  
**Target Platform:** ArcadeFX Production (`https://arcadefx.live`)  
**Production Database:** Supabase (`rmnudqejyrrklltodiaf`)  
**Status:** Validated Execution Guide  

---

## 1. Prerequisites & Environment Setup

Prior to executing any migration stage:
1. Ensure Node.js v20+ and Python 3.10+ are available in PATH.
2. Verify access to destination PostgreSQL via pooler:
   `postgresql://postgres.rmnudqejyrrklltodiaf:***@aws-1-eu-west-1.pooler.supabase.com:6543/postgres`
3. Verify access to Supabase REST and Auth Admin:
   `https://rmnudqejyrrklltodiaf.supabase.co` with `SUPABASE_SERVICE_ROLE_KEY`.

---

## 2. Standard Operating Procedure (SOP) Sequence

### Step 1: Pre-Migration Backup & Inventory
Run the backup script to capture snapshots of both source and destination data stores:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/database/backup-source.ps1
powershell -ExecutionPolicy Bypass -File scripts/database/validate-backup.ps1
```
Expected output:
- `database/backups/source_auth_users.json` (1,948 records)
- `database/backups/source_profiles.json` (1,633 records)
- `database/backups/source_subscriptions.json` (58 records)
- `database/backups/source_payments.json` (91 records)
- `database/backups/source_sqlite_tables.json` (33 tables)
- `database/backups/destination_pre_migration_snapshot.json` (captured)

### Step 2: Apply Schema DDL Migrations (001 - 020)
Apply all 20 ordered, non-destructive SQL migrations to the destination database:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/database/migrate-schema.ps1
```
Key schema guarantees:
- `public.plans` is seeded with all historical plans (`grid_monthly`, `grid_lifetime`, `copytrading`, `vip`, `classes_physical`, `elite`, `starter`).
- Constraints on `subscriptions` are broadened to accept `cancelled`, `canceled`, `expired`, and diverse payment providers.
- Triggers are created to auto-sync future `auth.users` into `public.profiles` and `public.users`.

### Step 3: Execute Production Data Migration
Execute the batched data transfer with relational integrity and foreign key resolution:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/database/migrate-data.ps1
```
Execution order:
1. `auth.users` & `auth.identities` (1,948 accounts preserved with original UUIDs).
2. `public.users` (ArcadeFX core trader progression accounts synced).
3. `public.profiles` (1,633 user profiles + synthetic profiles for complete 1:1 coverage).
4. `public.subscriptions` (58 subscriptions mapped to valid plan references).
5. `public.payments` (91 transactions mapped with phone numbers, merchant IDs, and amounts).
6. SQLite compliance records (25 KYC verifications, audit logs, Elite Circle enrollments).
7. CMS announcements and market overview updates.

### Step 4: Verification & Reconciliation
Execute automated parity testing:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/database/validate-destination.ps1
powershell -ExecutionPolicy Bypass -File scripts/database/generate-migration-report.ps1
```
Verify generated artifacts in `database/reports/`:
- `DATA_RECONCILIATION.csv`
- `MIGRATION_REPORT.md`

### Step 5: Admin Panel & Frontend Validation
1. Verify the Admin Dashboard at `https://admin-bmforexhub.vercel.app`:
   - Metric card: **Total Users** displays **1,948+** dynamically from Supabase.
   - User table lists historical user accounts with pagination, search, and suspension capabilities.
   - Subscriptions tab displays active and expired plans.
   - Payments tab displays all KES and USD transactions with merchant IDs.
2. Run automated test suites:
   ```bash
   npm run test:admin
   npm run build:frontend
   ```
