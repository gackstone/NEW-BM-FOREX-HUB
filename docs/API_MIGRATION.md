# BM FOREX HUB &rarr; ARCADEFX API MIGRATION & ROUTE MAPPING

**Target Backend:** Node.js Express TypeScript API (`arcadefx/backend/src`) & Supabase REST API  
**Source Backend:** PHP 8.2 Endpoints (`BM Forex/admin/api/*.php`, `BM Forex/api/*.php`)  
**Status:** Unified & Backward-Compatible  

---

## 1. Architectural Transition

The legacy BM Forex Hub application relied on procedural and lightweight class-based PHP scripts handling cURL requests to Supabase and fallback SQLite queries. 

In ArcadeFX, API routing is organized into:
1. **Direct PostgREST API** (`https://rmnudqejyrrklltodiaf.supabase.co/rest/v1/...`) accessed via `@supabase/supabase-js` or HTTP client with JWT/Anon/Service Role keys.
2. **Supabase Auth Admin API** (`https://rmnudqejyrrklltodiaf.supabase.co/auth/v1/...`) for user lifecycle management.
3. **ArcadeFX Express Server** (`arcadefx/backend/src/routes/...`) running on port 4000 (proxied via `/api/v1` in production/Vercel) for MT5 bridge communication, payment webhooks, telemetry ingestion, and trading journal sync.
4. **Vercel Serverless Functions** (`api/index.js`, `arcadefx/api/index.ts`) routing `/api/v1/*` requests directly to Express handlers.

---

## 2. API Endpoint Mapping Catalog

### 2.1 User Authentication & Management

| Legacy PHP Endpoint | Modern ArcadeFX / Supabase Endpoint | Method | Handling Mechanism |
| :--- | :--- | :--- | :--- |
| `admin/api/register-user.php` | `/auth/v1/admin/users` + `/rest/v1/profiles` | `POST` | Supabase Admin API creates auth user with metadata, trigger creates profile |
| `admin/api/password-reset.php` | `/auth/v1/recover` or `/api/v1/auth/password-reset` | `POST` | Supabase GoTrue Auth recovery link or Resend SMTP transactional email |
| `api/register-user.php` | `/auth/v1/signup` | `POST` | Client-side Supabase Auth signup |
| `login.php` / `logout.php` | `supabase.auth.signInWithPassword()` / `signOut()` | `POST` | Client-side session management with JWT storage |
| User Suspension / Reinstatement | `PATCH /rest/v1/profiles?id=eq.{id}` | `PATCH` | Updates `profiles.status` and `users.is_active` |
| User Soft Delete | `PATCH /rest/v1/profiles?id=eq.{id}` | `PATCH` | Updates `profiles.status = 'deleted'`, records compliance audit |

---

### 2.2 Subscriptions & Plans

| Legacy PHP Endpoint | Modern ArcadeFX / Supabase Endpoint | Method | Handling Mechanism |
| :--- | :--- | :--- | :--- |
| `admin/api/grant-subscription.php` | `POST /rest/v1/subscriptions` | `POST` | Direct Supabase PostgREST insert with service key |
| `api/elite-enrollment.php` | `POST /rest/v1/elite_circle_enrollments` | `POST` | Creates enrollment record and initializes billing |
| `subscribe.php` (checkout init) | `POST /api/v1/billing/checkout` | `POST` | Generates KoraPay / M-Pesa / Stripe payment redirect |
| `admin/api/indicator-management.php` | `GET/POST /rest/v1/indicator_subscriptions` | `ANY` | Manages TradingView username sync and license entitlements |

---

### 2.3 Payment Gateways & Webhooks

| Legacy PHP Endpoint | Modern ArcadeFX Route | Method | Payload / Verification |
| :--- | :--- | :--- | :--- |
| `api/kora-webhook.php` | `/api/v1/webhooks/kora` | `POST` | HMAC signature check via `KORA_ENCRYPTION_KEY`, updates `payments` & `subscriptions` |
| `api/fingo-webhook.php` | `/api/v1/webhooks/fingo` | `POST` | M-Pesa IPN validation, updates `payments` & `subscriptions` |
| `api/crypto-webhook.php` | `/api/v1/webhooks/crypto` | `POST` | Blockchain confirmations listener, updates `crypto_payment_invoices` |
| `api/webhooks/didit.php` | `/api/v1/webhooks/didit` | `POST` | Didit signature verification, updates `kyc_verifications` |

---

### 2.4 Content Management & Signals

| Legacy PHP / JS Route | Modern ArcadeFX Route | Method | Data Store |
| :--- | :--- | :--- | :--- |
| `api/featured-signal.php` | `GET /rest/v1/featured_signals?active=eq.true` | `GET` | Supabase `featured_signals` table |
| `overview.php` (market overview) | `GET /rest/v1/market_overview_announcements` | `GET` | Supabase `market_overview_announcements` |
| `classes.php` (live classes) | `GET /rest/v1/live_classes?status=eq.active` | `GET` | Supabase `live_classes` table |
| `copy_trading.php` | `GET /rest/v1/copy_traders` | `GET` | Supabase `copy_traders` table |

---

## 3. Environment Variable Mapping

| BM Forex Hub Variable | ArcadeFX Unified Variable | Target Service |
| :--- | :--- | :--- |
| `SUPABASE_URL` | `SUPABASE_URL` / `VITE_SUPABASE_URL` | Supabase API (`rmnudqejyrrklltodiaf`) |
| `SUPABASE_SERVICE` / `SERVICE_KEY` | `SUPABASE_SERVICE_ROLE_KEY` | Supabase PostgREST & Auth Admin |
| `SUPABASE_ANON_KEY` | `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` | Frontend Client SDK |
| `KORA_PUBLIC_KEY` | `KORA_PUBLIC_KEY` | KoraPay checkout modal |
| `KORA_SECRET_KEY` | `KORA_SECRET_KEY` | KoraPay backend verification |
| `KORA_ENCRYPTION_KEY` | `KORA_ENCRYPTION_KEY` | Webhook AES signature verification |
| `RESEND_API_KEY` | `RESEND_API_KEY` | Transactional email delivery |
| `DIDIT_API_KEY` | `DIDIT_API_KEY` | KYC identity verification API |
| `DIDIT_WORKFLOW_ID` | `DIDIT_WORKFLOW_ID` | KYC compliance workflow engine |
| `DATABASE_URL` | `DATABASE_URL` | Direct PostgreSQL Pooler Connection |
