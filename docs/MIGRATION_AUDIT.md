# BM FOREX HUB &rarr; ARCADEFX PRODUCTION ARCHITECTURE & MIGRATION AUDIT

**Migration ID:** `MIG-BMFX-ARCADEFX-20261120`  
**Author:** Principal Software Architect & Migration Specialist  
**Workspace:** `C:\Users\Gackstone_Baraka\Downloads\NEW BM FOREX HUB`  
**Date:** November 20, 2026  
**Status:** In Progress / Verified Pre-Migration  

---

## 1. Executive Summary

This document details the comprehensive system audit and technical architecture for migrating **BM Forex Hub** into **ArcadeFX** (`NEW BM FOREX HUB`), establishing ArcadeFX as the primary, authoritative production platform.

The migration transfers:
- **1,948 Authentication User Accounts** from Supabase managed `auth.users`
- **1,633 User Profiles** (`public.profiles`)
- **58 Active/Historical Subscriptions** (`public.subscriptions` and `user_subscriptions`)
- **91 Real-money Payment Transactions** (`public.payments`)
- **25 Identity Verification (KYC) Records** and audit logs
- **Content & Announcement Records** (`announcements`, `market_overview_announcements`)
- **Copy Trading, Indicator Plans, and Elite Circle records**

### Critical Migration Principle
Changing `.env` environment variables does not migrate an application. The complete database schema, records, relational constraints, Supabase Authentication records (`auth.users`), RLS policies, PostgreSQL triggers, and backend business logic are systematically extracted, transformed, restored, and verified.

---

## 2. Infrastructure & System Topography

| Dimension | Source Environment (BM Forex Hub) | Destination Environment (ArcadeFX) |
| :--- | :--- | :--- |
| **Local Directory** | `C:\xampp\htdocs\BM Forex` & `NEW BM FOREX HUB/BM Forex` | `C:\Users\Gackstone_Baraka\Downloads\NEW BM FOREX HUB/arcadefx` |
| **Production Domain** | `https://bmforexhub.exchange` | `https://arcadefx.live` |
| **Admin Panel URL** | `https://admin.bmforexhub.exchange` | `https://admin-bmforexhub.vercel.app` |
| **Supabase Project Ref** | `iwoytmcxmbhmmbrbpzvf` | `rmnudqejyrrklltodiaf` |
| **Supabase REST URL** | `https://iwoytmcxmbhmmbrbpzvf.supabase.co` | `https://rmnudqejyrrklltodiaf.supabase.co` |
| **PostgreSQL Connection** | Managed Supabase PostgREST & Auth Admin | `postgresql://postgres.rmnudqejyrrklltodiaf:***@aws-1-eu-west-1.pooler.supabase.com:6543/postgres` |
| **Primary Backend** | PHP 8.2 procedural/OOP (Apache/cURL) + Fallback SQLite | Node.js v24 / Express TypeScript + Supabase PostgREST |
| **Frontend Framework** | Blade-style PHP / Vanilla JS / Canvas 2D | React 18, Vite, TypeScript, Tailwind CSS, Canvas 2D |
| **Local Fallback DB** | `storage/database.sqlite` (487 KB) | SQLite / Postgres hybrid sync cache |
| **Payment Gateways** | KoraPay (`api.korapay.com`), Fingo M-Pesa, Kotani Pay | Stripe, M-Pesa, Paystack, KoraPay |
| **KYC Verification** | Didit Identity Verification (`verification.didit.me`) | Didit Identity Verification Engine |

---

## 3. Data Store Audit & Discovery Findings

### 3.1 Source Supabase Instance (`iwoytmcxmbhmmbrbpzvf`)
Through authenticated administrative API queries with count validation, the source Supabase project inventory was determined:
- `auth.users`: **1,948 accounts** (Page 1: 1,000 users, Page 2: 948 users).
- `public.profiles`: **1,633 records** (user metadata, contact info, timestamps).
- `public.subscriptions`: **58 records** (plans: `copytrading`, `grid_monthly`, `vip`, `grid_lifetime`).
- `public.payments`: **91 records** (statuses: `succeeded`, `pending`, `failed`, amounts in KES and USD).
- `public.announcements`: **3 records**.
- `public.market_overview_announcements`: **1 record**.

### 3.2 Source Local SQLite (`storage/database.sqlite`)
The source codebase implemented an offline/resilience SQLite fallback populated whenever network latency or Supabase PostgREST cURL calls timed out. Inspection of `database.sqlite` (487,424 bytes) revealed:
- `kyc_verifications`: **25 records**
- `kyc_webhook_logs`: **16 records**
- `kyc_audit_logs`: **8 records**
- `elite_circle_enrollments`: **7 records**
- `indicator_access_log`: **19 records**
- `indicator_admin_log`: **5 records**
- `indicator_plans`: **3 records**
- `admin_audit_logs`: **51 records**
- `copy_trader_audit_logs`: **2 records**
- `featured_signals`: **1 record**
- `market_posts`, `market_alerts`, `trading_alerts`, `market_videos`: **1 record each**
- `subscriptions`: **102 records**
- `user_subscriptions`: **40 records**
- `payments`: **59 records**
- `profiles`: **79 records**

### 3.3 Destination Supabase Instance (`rmnudqejyrrklltodiaf`)
Inspection via direct PostgreSQL connection pooler (`aws-1-eu-west-1.pooler.supabase.com:6543`) revealed:
- `auth.users`: **125 accounts** (Destination-only / test accounts).
- `public.users`: **155 records** (ArcadeFX trader progression accounts).
- `public.user_profiles`: **169 records**.
- `public.profiles`: **1 record** (Admin profile).
- `public.subscriptions`: **0 records** (Empty).
- `public.payments`: **1 record** (Test payment).
- `public.plans`: **0 records** (Empty - blocks subscription FK unless populated).
- `public.kyc_verifications`: **3 records**.
- `public.notifications`: **753 records**.
- `public.position_executions`: **1,554 records** (ArcadeFX telemetry).
- `public.raw_deals`: **1,569 records**.
- `public.raw_orders`: **1,526 records**.
- `public.reconstructed_positions`: **812 records**.

---

## 4. Why the ArcadeFX Dashboard Showed Dashes/Zeros

Prior to this migration:
1. The ArcadeFX admin panel (`arcadefx/admin/js/admin.js`) was configured to query `https://rmnudqejyrrklltodiaf.supabase.co`.
2. Destination `public.profiles` contained only 1 row, and destination `auth.users` contained only 125 rows.
3. The historical 1,948 user accounts and 1,633 profiles from `iwoytmcxmbhmmbrbpzvf` existed solely in the legacy source database.
4. The destination `subscriptions` and `payments` tables were completely unpopulated.
5. Foreign key constraints in destination (`subscriptions.plan_id -> plans(id)` and `subscriptions.user_id -> users(id)`) strictly prevented direct insertion without prior population of `plans` and synchronization of `users`.

---

## 5. Migration Strategy & Collision Protection

1. **Non-Destructive Guarantee**:
   - Zero `DROP TABLE` or `DELETE` statements executed on source databases.
   - ArcadeFX's existing trading accounts (54), raw deals (1,569), and position executions (1,554) in destination are protected and preserved.
2. **Unified User Accounts**:
   - Source `auth.users` (1,948) migrated to destination `auth.users` via Supabase Admin API and direct PostgreSQL upsert, maintaining exact UUIDs.
   - Corresponding records populated in `public.users` and `public.profiles` to ensure full relational integrity across both ArcadeFX and BM Forex Hub subsystems.
3. **Plan Reference Resolution**:
   - `public.plans` seeded with all BM Forex Hub plans (`grid_monthly`, `grid_lifetime`, `copytrading`, `vip`, `classes_physical`) prior to inserting subscriptions.
4. **Subscription & Payment Normalization**:
   - Subscriptions mapped with status normalization (`cancelled` -> `canceled`, `expired` supported).
   - Payments mapped with phone numbers, merchant transaction IDs, and currency amounts.
5. **KYC & Offline Data Merger**:
   - 25 KYC verifications and logs from SQLite consolidated into destination Supabase.
6. **Live Dynamic Metrics**:
   - Admin dashboard queries destination Supabase and dynamically calculates metrics (Total Users: 1,948+, active subscriptions, payment volume).

---

## 6. Risk Assessment & Mitigations

| Risk | Impact | Probability | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **UUID collisions in auth.users** | High | Low | Upsert on `id` with email deduplication; log skipped existing users. |
| **Foreign key constraint failure on subscriptions** | High | High | Seed `public.plans` first and ensure all user IDs exist in `public.users`. |
| **Check constraint failure on billing_provider or status** | High | Medium | Broaden check constraints in migration SQL (`005_subscriptions.sql`) to accept `'kora'`, `'fingo'`, `'expired'`, etc. |
| **Password hash incompatibility** | Medium | Low | Supabase bcrypt hashes preserved; magic links and password reset available via Resend. |
| **API breaking changes** | High | Low | Backward-compatible PHP and Node proxy endpoints maintain identical JSON contracts. |
