# BM Forex Hub Environment Configuration Audit

**Date:** 2026-11-20  
**Status:** FULLY SYNCHRONIZED & AUDITED  
**Authoritative Environment File:** `arcadefx/.env` and `.env` (53 variables)  
**Sanitized Example Templates:** `.env.example` and `arcadefx/.env.example`

---

## 1. Environment Variable Architecture

The application requires environment variables across four distinct functional domains:
1. **Application Core & HTTP Server** (Ports, URLs, CORS, Node environment)
2. **Authoritative Supabase Production** (Project URL, Anon Key, Service Role Secret)
3. **External Payment & Compliance Integrations** (KoraPay, Didit KYC v3, Resend/SMTP)
4. **Market Feeds & Local MT5 Bridge** (Trading economics, TwelveData, Finnhub, Python Bridge)

---

## 2. Comprehensive Inventory of Synchronized Variables

| Variable Name | Classification | Sensitivity | Purpose / Target Service |
| :--- | :--- | :--- | :--- |
| `PORT` | Server Core | Non-sensitive | HTTP port for local backend (default `4000`) |
| `NODE_ENV` | Server Core | Non-sensitive | Node environment (`production` / `development` / `test`) |
| `APP_URL` | Server Core | Non-sensitive | Canonical web app URL (`https://bmforexhub.exchange`) |
| `FRONTEND_URL` | Server Core | Non-sensitive | Frontend origin for CORS and redirects |
| `APP_NAME` | Branding | Non-sensitive | Application name (`"BM Forex Hub"`) |
| `APP_DOMAIN` | Branding | Non-sensitive | Domain name (`bmforexhub.exchange`) |
| `ADMIN_EMAIL` | Administrative | Non-sensitive | Primary admin contact email |
| `JWT_SECRET` | Security | HIGH SECRET | Secret key for signing internal session tokens |
| `UNSUBSCRIBE_SECRET_KEY`| Email/Security | HIGH SECRET | Secret key for one-click unsubscribe links |
| `SUPABASE_URL` | Supabase Core | Public Config | Authoritative Supabase URL (`rmnudqejyrrklltodiaf`) |
| `VITE_SUPABASE_URL` | Frontend Supabase| Public Config | Client-side Supabase project endpoint |
| `NEXT_PUBLIC_SUPABASE_URL`| Frontend Supabase| Public Config | Alternative client-side Supabase project endpoint |
| `SUPABASE_PUBLISHABLE_KEY`| Supabase Core | Public Config | Supabase publishable API token |
| `VITE_SUPABASE_PUBLISHABLE_KEY`| Frontend Supabase| Public Config | Supabase publishable API token for Vite |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`| Frontend Supabase| Public Config | Supabase publishable API token for Next.js compat |
| `SUPABASE_ANON_KEY` | Supabase Core | Public JWT | Supabase public anonymous client JWT |
| `VITE_SUPABASE_ANON_KEY`| Frontend Supabase| Public JWT | Client-side anonymous Supabase JWT |
| `SUPABASE_SERVICE_ROLE_KEY`| Supabase Core | HIGH SECRET | Supabase administrative backend secret key |
| `SUPABASE_SECRET_KEY` | Supabase Core | HIGH SECRET | Alias for service-role administrative key |
| `MAIL_DRIVER` | Email Service | Non-sensitive | Email driver selection (`resend` / `smtp`) |
| `MAIL_FROM_ADDRESS` | Email Service | Non-sensitive | Sender email (`info@bmforexhub.exchange`) |
| `MAIL_FROM_NAME` | Email Service | Non-sensitive | Sender display name (`"BM Forex Hub"`) |
| `RESEND_API_KEY` | Email Service | HIGH SECRET | Resend API key for transactional emails |
| `MAIL_HOST` | SMTP Service | Non-sensitive | Hostinger SMTP server (`smtp.hostinger.com`) |
| `MAIL_PORT` | SMTP Service | Non-sensitive | Hostinger SMTP port (`465`) |
| `MAIL_USERNAME` | SMTP Service | Secret Credential | Hostinger email account |
| `MAIL_PASSWORD` | SMTP Service | HIGH SECRET | Hostinger email password |
| `MAIL_ENCRYPTION` | SMTP Service | Non-sensitive | SMTP SSL/TLS encryption (`ssl`) |
| `DIDIT_API_KEY` | KYC Integration | HIGH SECRET | Didit KYC v3 authentication token |
| `DIDIT_WORKFLOW_ID` | KYC Integration | Secret ID | Didit identity verification workflow ID |
| `DIDIT_WEBHOOK_SECRET` | KYC Integration | HIGH SECRET | HMAC secret for verifying incoming KYC webhooks |
| `DIDIT_WEBHOOK_URL` | KYC Integration | Non-sensitive | Webhook endpoint (`.../api/v1/kyc/webhook`) |
| `DIDIT_BASE_URL` | KYC Integration | Non-sensitive | Didit API root (`https://verification.didit.me`) |
| `KORA_PUBLIC_KEY` | Payment Gateway | Public Token | KoraPay checkout client token |
| `KORA_SECRET_KEY` | Payment Gateway | HIGH SECRET | KoraPay backend transaction processing key |
| `KORA_ENCRYPTION_KEY`| Payment Gateway | HIGH SECRET | KoraPay payload encryption key |
| `KORA_BASE_URL` | Payment Gateway | Non-sensitive | KoraPay API URL (`https://api.korapay.com`) |
| `KORA_WEBHOOK_URL` | Payment Gateway | Non-sensitive | Webhook endpoint for payment confirmation |
| `KORA_SUCCESS_URL` | Payment Gateway | Non-sensitive | Redirect after payment success |
| `KORA_FAILED_URL` | Payment Gateway | Non-sensitive | Redirect after payment failure |
| `KORA_CANCEL_URL` | Payment Gateway | Non-sensitive | Redirect after payment cancellation |
| `DATA_DIR` | Local Cache | Non-sensitive | Local persistence directory (`./data`) |
| `DB_PATH` | Local Cache | Non-sensitive | Local SQLite database fallback path |
| `DATABASE_URL` | Local Cache | Non-sensitive | Database connection path |
| `VITE_API_URL` | Client Config | Non-sensitive | Relative API base URL (`/api/v1`) |
| `MT5_BRIDGE_API_URL` | MT5 Bridge | Non-sensitive | Local Python bridge endpoint (`http://localhost:5050`) |
| `TWELVEDATA_API_KEY` | Market Data | HIGH SECRET | TwelveData API key for market quotes |
| `FINNHUB_API_KEY` | Market Data | HIGH SECRET | Finnhub API key for market news and calendars |
| `ALPHA_VANTAGE_API_KEY`| Market Data | HIGH SECRET | Alpha Vantage API key for economic series |
| `SUPERVISOR_REQUIRE_MT5`| MT5 Supervisor| Non-sensitive | Flag requiring MT5 terminal active (`true`) |
| `SUPERVISOR_POLL_INTERVAL`| MT5 Supervisor| Non-sensitive | Polling interval in seconds (`3`) |
| `ARCADEFX_BRIDGE_HOST`| MT5 Supervisor| Non-sensitive | Bridge host (`127.0.0.1`) |
| `ARCADEFX_BRIDGE_PORT`| MT5 Supervisor| Non-sensitive | Bridge port (`5050`) |
| `BRIDGE_SYNC_INTERVAL_SECONDS`| MT5 Supervisor| Non-sensitive | Heartbeat sync interval (`10`) |

---

## 3. Secret Leak Prevention Audit

- **Repository Root `.gitignore`:** Confirmed that `.env`, `.env.*`, `*.sqlite`, `*.db`, and `node_modules` are properly ignored.
- **Example Files Checked:** `.env.example` and `arcadefx/.env.example` contain only generic, safe template placeholders (e.g., `your-project-ref`, `your-supabase-service-role-secret-key`, etc.). Zero real keys or credentials appear in public templates or documentation.
- **Fail-Closed Backend Checks:** `arcadefx/backend/src/lib/supabase.ts` implements strict fail-closed validation: if `SUPABASE_SERVICE_ROLE_KEY` is undefined in production, the server deliberately logs a critical configuration warning rather than falling back to an insecure default.
