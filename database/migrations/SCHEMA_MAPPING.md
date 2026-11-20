# BM FOREX HUB &rarr; ARCADEFX DATABASE SCHEMA & ENTITY MAPPING SPECIFICATION

**Document Version:** `2.0.0`  
**Target Environment:** PostgreSQL 15 / Supabase (`rmnudqejyrrklltodiaf`)  
**Source Environments:** Supabase (`iwoytmcxmbhmmbrbpzvf`) + SQLite (`database.sqlite`)  

---

## 1. Schema Architecture Overview

The destination database architecture reconciles the dual-model design between **BM Forex Hub** (user management, subscriptions, payments, KYC, copy trading, signals) and **ArcadeFX** (telemetry, MT5 bot trading, trading accounts, journal progression, risk limits).

```
+---------------------------------------------------------------------------------+
|                               SUPABASE AUTH (auth.users)                       |
|                                    1,948 Accounts                              |
+---------------------------------------------------------------------------------+
           |                                                      |
           v (1:1 via id)                                         v (1:1 via id)
+---------------------------------------+             +---------------------------------------+
|        public.profiles (BMFX)         |             |          public.users (AFX)           |
|  - username, phone, country_code      |             |  - subscription_tier, timezone        |
|  - first_name, last_name, email       |             |  - status, token_version, is_active   |
+---------------------------------------+             +---------------------------------------+
           |                                                      |
           +--------------------------+---------------------------+
                                      |
                     +----------------+----------------+
                     |                                 |
                     v                                 v
       +----------------------------+    +----------------------------+
       |    public.subscriptions    |    |      public.payments       |
       |  - plan_id -> plans(id)    |    |  - user_id -> users(id)    |
       |  - user_id -> users(id)    |    |  - amount, amount_kes      |
       |  - status, dates, notes    |    |  - phone, merchant_txn_id  |
       +----------------------------+    +----------------------------+
                     |                                 |
                     v                                 v
       +----------------------------+    +----------------------------+
       |  public.kyc_verifications  |    |    public.copy_traders     |
       |  - id, user_id, status     |    |  - id, trader_id, status   |
       |  - document_type, didit_id |    |  - profit_share, max_dd    |
       +----------------------------+    +----------------------------+
```

---

## 2. Entity Mapping Matrix

### 2.1 Supabase Authentication (`auth.users`)

| Source Field (`iwoytmcxmbhmmbrbpzvf`) | Destination Field (`rmnudqejyrrklltodiaf`) | Transform / Validation Rule |
| :--- | :--- | :--- |
| `id` (uuid) | `id` (uuid) | Strict preserve (Primary Key across all child tables) |
| `email` (string) | `email` (character varying) | Lowercased, trimmed, unique index checked |
| `phone` (string) | `phone` (text) | Standardized E.164 format |
| `created_at` (timestamptz) | `created_at` (timestamptz) | Exact historical creation timestamp preserved |
| `confirmed_at` / `email_confirmed_at` | `email_confirmed_at` (timestamptz) | Retain confirmation state; auto-confirm active users |
| `last_sign_in_at` (timestamptz) | `last_sign_in_at` (timestamptz) | Exact last login preserved |
| `raw_user_meta_data` (jsonb) | `raw_user_meta_data` (jsonb) | Preserved: `{first_name, last_name, username, phone, country_code}` |
| `raw_app_meta_data` (jsonb) | `raw_app_meta_data` (jsonb) | Preserved: `{provider: 'email', providers: ['email']}` |
| `role` (string) | `role` (character varying) | Default: `'authenticated'` |
| `aud` (string) | `aud` (character varying) | Default: `'authenticated'` |

---

### 2.2 Profiles (`public.profiles`)

| Source Column (`profiles`) | Destination Column (`profiles`) | Type | Mapping Logic / Default |
| :--- | :--- | :--- | :--- |
| `id` | `id` | `uuid` | Foreign key to `auth.users(id)` |
| `username` | `username` | `text` | Trimmed; fallback: `email.split('@')[0]` |
| `first_name` | `first_name` | `text` | Direct map or extracted from user_metadata |
| `last_name` | `last_name` | `text` | Direct map or extracted from user_metadata |
| `email` | `email` | `text` | Lowercased, synced with auth user email |
| `avatar_url` | `avatar_url` | `text` | Direct map or null |
| `country_code` | `country_code` | `text` | Direct map (e.g. `+254`, `KE`) |
| `phone` | `phone` | `text` | Direct map |
| `phone_number` | `phone_number` | `text` | Synced with `phone` |
| `role` | `role` | `text` | Default: `'user'` (admin users retain `'admin'`) |
| `status` | `status` | `text` | Default: `'active'`, or `'suspended'`/`'deleted'` |
| `trial_started_at` | `trial_started_at` | `timestamptz` | Preserved from source |
| `created_at` | `created_at` | `timestamptz` | Preserved from source |
| `updated_at` | `updated_at` | `timestamptz` | Preserved or CURRENT_TIMESTAMP |

---

### 2.3 ArcadeFX Users Bridge (`public.users`)

Because ArcadeFX subscriptions, payments, and KYC enforce `FOREIGN KEY (user_id) REFERENCES public.users(id)`, every user from BM Forex Hub is mirrored into `public.users`:

| Source Data Source | Destination Column (`public.users`) | Value / Default Rule |
| :--- | :--- | :--- |
| `auth.users.id` | `id` | `id::text` (exact match) |
| `auth.users.email` | `email` | `email` |
| Hash / Fallback | `password_hash` | Synced or `'$2a$12$SUPABASE_AUTH_DELEGATED'` |
| `profiles.first_name` | `first_name` | `COALESCE(first_name, 'Trader')` |
| `profiles.last_name` | `last_name` | `COALESCE(last_name, 'Alpha')` |
| `profiles.role` | `role` | `CASE WHEN role='admin' THEN 'admin' ELSE 'trader' END` |
| System | `timezone` | `'UTC'` |
| System | `currency` | `'USD'` |
| Plan lookup | `subscription_tier` | `'PRO'` / `'ELITE'` / `'STARTER'` |
| `profiles.status` | `is_active` | `CASE WHEN status='suspended' THEN 0 ELSE 1 END` |
| `profiles.status` | `status` | `'ACTIVE'` / `'SUSPENDED'` |
| `profiles.created_at` | `created_at` | Preserved |

---

### 2.4 Subscriptions & Plans (`public.plans` & `public.subscriptions`)

#### Plans Reference (`public.plans`) Seed Mapping:
1. `copytrading` &rarr; Code: `copytrading`, Name: `Copy Trading Pro`, Monthly: $50.00 (5000 cents)
2. `grid_monthly` &rarr; Code: `grid_monthly`, Name: `Grid Bot Monthly`, Monthly: $35.00 (3500 cents)
3. `grid_lifetime` &rarr; Code: `grid_lifetime`, Name: `Grid Bot Lifetime`, Annual: $299.00 (29900 cents)
4. `vip` &rarr; Code: `vip`, Name: `VIP Signals & Community`, Monthly: $45.00 (4500 cents)
5. `classes_physical` &rarr; Code: `classes_physical`, Name: `Masterclass In-Person`, Annual: $500.00 (50000 cents)
6. `elite` &rarr; Code: `elite`, Name: `ArcadeFX Elite Club`, Monthly: $100.00 (10000 cents)

#### Subscriptions Table Mapping:
| Source Column (`subscriptions`) | Destination Column (`subscriptions`) | Transform / Validation |
| :--- | :--- | :--- |
| `id` | `id` | Preserved UUID string |
| `user_id` | `user_id` | Foreign key to `users(id)` |
| `plan` / `plan_key` | `plan_id` | Foreign key to `plans(id)` (defaults to `grid_monthly` if unrecognized) |
| `plan_key` | `plan_key` | Preserved |
| `plan_name` | `plan_name` | Preserved |
| `status` | `status` | Normalized: `'cancelled'` &rarr; `'canceled'`, `'active'` &rarr; `'active'`, `'expired'` allowed |
| Gateway | `billing_provider` | `'manual'`, `'kora'`, `'mpesa'`, `'stripe'` |
| `starts_at` / `created_at` | `current_period_start` | Preserved timestamp |
| `expires_at` | `current_period_end` | Preserved timestamp |
| `amount_kes` | `amount_kes` | Real number |
| `payment_id` | `payment_id` | Linked payment reference |
| `granted_by` | `granted_by` | Admin grantor email/id |
| `notes` | `notes` | Preserved |
| `username` | `username` | Preserved |

---

### 2.5 Payments & Transactions (`public.payments`)

| Source Column (`payments`) | Destination Column (`payments`) | Transform / Validation |
| :--- | :--- | :--- |
| `id` | `id` | Preserved UUID string |
| `user_id` | `user_id` | Foreign key to `users(id)` |
| `merchant_txn_id` | `merchant_txn_id` | Merchant transaction ID |
| `plan` | `plan` | Plan identifier |
| `amount_kes` / `amount_cents` | `amount` | Float: `COALESCE(amount_kes, amount_cents/100, 0)` |
| `amount_kes` | `amount_kes` | Real number |
| System | `currency` | `'KES'` or `'USD'` |
| `status` | `status` | `'succeeded'`, `'pending'`, `'failed'` |
| `phone` | `phone` & `customer_phone` | Preserved phone number |
| `fingo_txn_id` | `fingo_txn_id` | Fingo/M-Pesa reference |
| `processor_ref` | `processor_ref` | Payment processor transaction ID |
| `failure_reason` | `failure_reason` | Reason string if failed |
| `raw_webhook` | `raw_webhook` | Complete JSON payload preserved for audit |
| `created_at` | `created_at` | Preserved timestamp |
| `updated_at` | `updated_at` | Preserved timestamp |

---

### 2.6 KYC Verifications (`public.kyc_verifications`)

| Source SQLite (`kyc_verifications`) | Destination Supabase (`kyc_verifications`) | Transform |
| :--- | :--- | :--- |
| `id` | `id` | Preserved UUID |
| `user_id` | `user_id` | Foreign key to `users(id)` |
| `session_id` | `session_id` | Didit session token |
| `status` | `status` | `'Approved'`, `'Declined'`, `'Pending'`, `'In Review'` |
| `verification_type` | `verification_type` | `'Identity + Liveness'` |
| `document_type` | `document_type` | `'National ID'`, `'Passport'`, `'Driving License'` |
| `document_country` | `document_country` | Country code |
| `full_name` | `full_name` | Verified full legal name |
| `decision` | `decision` | Complete decision payload |
| `created_at` / `updated_at` | `created_at` / `updated_at` | Preserved timestamps |

---

### 2.7 CMS & Announcements (`public.announcements`)

| Source Column (`announcements`) | Destination Column (`announcements`) | Transform |
| :--- | :--- | :--- |
| `id` | `id` | Preserved UUID |
| `title` | `title` | Preserved text |
| `message` | `message` | Preserved text / markdown |
| `active` | `active` | Boolean |
| `created_at` | `created_at` | Preserved timestamp |
