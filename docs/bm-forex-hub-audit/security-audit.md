# BM FOREX HUB — SECURITY AUDIT & REMEDIATION REPORT

---

## 1. Security Baseline & Threat Modeling

BM Forex Hub manages financial data, payment workflows, and automated MT5 bot operations. The following security controls are active:

### A. Zero-Password MT5 Architecture
- **Threat:** Exposure of user MT5 broker credentials or master passwords.
- **Control:** The web application and backend **never request, transmit, or store MT5 broker passwords**. The desktop Companion App connects locally to the installed MetaTrader 5 terminal using official MetaQuotes IPC (`mt5.initialize()`). Only historical deals, telemetry metrics, and read-only order tickets are dispatched over outbound TLS to the server.

### B. Row Level Security (RLS) & Multi-Tenant Isolation
- **Threat:** Horizontal privilege escalation (User A accessing User B's trade journals or identity documents).
- **Control:** Every table containing user records (`profiles`, `trading_accounts`, `reconstructed_positions`, `trade_journals`, `kyc_verifications`, `crypto_invoices`, `subscriptions`) enforces PostgreSQL Row-Level Security:
  ```sql
  CREATE POLICY "Users can only access own records" ON public.trade_journals
    FOR ALL USING (auth.uid() = user_id);
  ```
- **Service Role Bypass:** Administrative operations execute via `service_role` credentials exclusively on the serverless backend, bypassing RLS while preventing public key misuse.

### C. Webhook Signature Verification
- **Didit KYC Webhooks:**
  - Validates `x-didit-signature` using HMAC-SHA256 with timing-safe comparison (`crypto.timingSafeEqual`) to prevent timing attacks.
- **KoraPay Payment Webhooks:**
  - Validates `x-korapay-signature` using HMAC-SHA512 against the server-side encryption key.

### D. CORS and Transport Security
- **Strict HTTPS:** `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` enforced via `vercel.json` and Express Helmet.
- **CORS Allowlist:** Restricted to authorized production domains (`bmforexhub.exchange`, `arcadefx.live`) and local developer loopback. Unrecognized remote origins are blocked with HTTP 403.

### E. Rate Limiting & Abuse Prevention
- **Express Rate Limiting:** All `/api/*` endpoints are protected by `express-rate-limit` capped at 2,000 requests per 15-minute window per IP, mitigating brute-force and DoS risks.
- **Session-Invalid State Machine:** Client-side single-flight token refresh preventing 401 retry storms and 429 rate limit cascades.
