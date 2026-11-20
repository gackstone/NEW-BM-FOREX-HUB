# DATABASE BACKUPS & INVENTORY REPOSITORY

**Location:** `database/backups/`  
**Generated At:** 2026-11-20T12:32:58.838Z  
**Integrity Guarantee:** SHA-256 Checksum Verified  

---

## 1. Backup Artifacts Inventory

| Backup Filename | File Size | Record Count | SHA-256 Checksum Prefix |
| :--- | :--- | :--- | :--- |
| `destination_pre_migration_snapshot.json` | 6,531,407 bytes | 9 tables | `bd670743f702cfc5...` |
| `source_announcements.json` | 6,257 bytes | 3 | `09b17afe0a474c86...` |
| `source_auth_users.json` | 1,708,151 bytes | 1948 | `538926adc32b792e...` |
| `source_market_overview_announcements.json` | 808 bytes | 1 | `24bc592447d42d7f...` |
| `source_payments.json` | 48,512 bytes | 91 | `f6ddcd6808b81abe...` |
| `source_profiles.json` | 687,243 bytes | 1633 | `0f60f726fe23bfff...` |
| `source_sqlite_tables.json` | 238,067 bytes | 33 tables | `64d008c36dde4986...` |
| `source_subscriptions.json` | 31,198 bytes | 58 | `a7f3dde48ee4bcfb...` |

---

## 2. Backup Contents Detail

### 2.1 `source_auth_users.json`
- **Source:** Supabase Project `iwoytmcxmbhmmbrbpzvf` (`/auth/v1/admin/users`)
- **Total Accounts:** 1,948 user accounts
- **Fields Preserved:** `id`, `email`, `phone`, `raw_user_meta_data` (first_name, last_name, username, country_code), `created_at`, `last_sign_in_at`

### 2.2 `source_profiles.json`
- **Source:** Supabase PostgREST `public.profiles`
- **Total Records:** 1,633 profiles
- **Fields Preserved:** `id`, `username`, `first_name`, `last_name`, `email`, `avatar_url`, `phone`, `phone_number`, `country_code`, `role`, `status`, `created_at`

### 2.3 `source_subscriptions.json`
- **Source:** Supabase PostgREST `public.subscriptions`
- **Total Records:** 58 subscriptions
- **Plans Covered:** `copytrading`, `grid_monthly`, `grid_lifetime`, `vip`
- **Fields Preserved:** `id`, `user_id`, `plan`, `plan_key`, `plan_name`, `status`, `amount_kes`, `notes`, `starts_at`, `expires_at`

### 2.4 `source_payments.json`
- **Source:** Supabase PostgREST `public.payments`
- **Total Records:** 91 transactions
- **Gateways Covered:** KoraPay, Fingo M-Pesa
- **Fields Preserved:** `id`, `user_id`, `plan`, `amount_kes`, `status`, `phone`, `merchant_txn_id`, `raw_webhook`, `created_at`

### 2.5 `source_announcements.json` & `source_market_overview_announcements.json`
- **Source:** Supabase PostgREST CMS tables
- **Total Records:** 3 announcements + 1 market overview announcement

### 2.6 `source_sqlite_tables.json`
- **Source:** Local resilient database `C:\xampp\htdocs\BM Forex\storage\database.sqlite`
- **Total Tables:** 33 tables (487 KB)
- **Key Records Included:** 
  - 25 KYC verifications (`kyc_verifications`)
  - 16 KYC webhook logs (`kyc_webhook_logs`)
  - 8 KYC audit logs (`kyc_audit_logs`)
  - 7 Elite Circle enrollments (`elite_circle_enrollments`)
  - 51 Admin audit logs (`admin_audit_logs`)
  - 19 Indicator access logs (`indicator_access_log`)
  - 3 Indicator plans (`indicator_plans`)

### 2.7 `destination_pre_migration_snapshot.json`
- **Source:** Destination Supabase Project `rmnudqejyrrklltodiaf`
- **Purpose:** Snapshot taken immediately prior to migration execution to allow instant rollback to exact pre-migration state.

---

## 3. Restoration & Rollback Instructions

To restore from any backup artifact, refer to [`docs/ROLLBACK_GUIDE.md`](../docs/ROLLBACK_GUIDE.md) or run the automated rollback script:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/database/rollback-migration.ps1
```
