# BM FOREX HUB — ISSUES IDENTIFIED & REMEDIATION LEDGER

---

## 1. Defect & Remediation Catalog

### Issue 1: Hardcoded Localhost API Base URL
- **Severity:** Critical
- **Symptoms:** `Failed to fetch`, `ERR_CONNECTION_REFUSED` on production deployments. Network requests dispatched to `localhost:4000/api/v1/*`.
- **Root Cause:** `arcadefx/.env` had `VITE_API_URL=http://localhost:4000/api/v1`. During the build process, Vite inlined this literal string into the bundled JavaScript files.
- **Remediation:**
  1. Updated `arcadefx/.env` and `arcadefx/frontend/.env` to `VITE_API_URL=/api/v1`.
  2. Implemented `resolveApiBaseUrl()` runtime guardrail in `api.ts`, `cryptoPaymentService.ts`, and `OrderBookPage.tsx`. If the browser is accessing any non-localhost host, `localhost` and `127.0.0.1` are stripped and replaced with relative `/api/v1`.
- **Files Modified:**
  - `arcadefx/.env`
  - `arcadefx/frontend/.env`
  - `arcadefx/.env.example`
  - `arcadefx/frontend/.env.example`
  - `arcadefx/frontend/src/services/api.ts`
  - `arcadefx/frontend/src/services/cryptoPaymentService.ts`
  - `arcadefx/frontend/src/pages/OrderBookPage.tsx`

---

### Issue 2: Missing Route `/api/v1/ai/market-analysis`
- **Severity:** High
- **Symptoms:** HTTP 404 Not Found on market analysis requests.
- **Root Cause:** While `AIAnalystService.generateAnalystReport` existed in `arcadefx/backend/src/services/aiAnalyst.service.ts`, the router in `ai.routes.ts` only registered `/trader-dna` and `/chat`.
- **Remediation:** Registered `router.all('/market-analysis')` on `ai.routes.ts`. The route retrieves live OHLCV candles, computes higher and lower timeframe SMC market structures, runs CRT liquidity sweep analysis, and generates an evidence-grounded AI analyst report.
- **Files Modified:**
  - `arcadefx/backend/src/routes/ai.routes.ts`

---

### Issue 3: Duplicated API Prefix in Forex Streaming Route
- **Severity:** Medium
- **Symptoms:** Streaming SSE connection failures on live chart price strips.
- **Root Cause:** `TradingChart.tsx` constructed `streamUrl` as `${baseUrl}/api/v1/forex/stream`. When `baseUrl` was set to `/api/v1`, this produced `/api/v1/api/v1/forex/stream`.
- **Remediation:** Updated `TradingChart.tsx` to normalize `apiBase` so that it never concatenates duplicate `/api/v1` prefixes.
- **Files Modified:**
  - `arcadefx/frontend/src/components/chart/TradingChart.tsx`

---

### Issue 4: Inconsistent Customer-Facing Brand Identity
- **Severity:** High
- **Symptoms:** Confusing user experience with mixed "Arcade Fx" and "BM Forex Hub" branding on navigation, legal disclaimers, checkout modals, and browser page titles.
- **Root Cause:** Partial brand migration where core pages retained template text from the initial base application.
- **Remediation:** Audited and updated 17+ pages and components. Replaced legacy logo links with `/BM-ForexHub-Logo-Circle.png`, updated MetaHead defaults, sidebars, footers, terms, and authentication pages to **BM Forex Hub**.
- **Files Modified:**
  - `arcadefx/frontend/index.html`
  - `arcadefx/frontend/src/components/common/MetaHead.tsx`
  - `arcadefx/frontend/src/components/layout/Sidebar.tsx`
  - `arcadefx/frontend/src/components/auth/AuthLayout.tsx`
  - `arcadefx/frontend/src/components/layout/Navbar.tsx`
  - `arcadefx/frontend/src/components/chat/ChatComposer.tsx`
  - `arcadefx/frontend/src/components/layout/InstallPrompt.tsx`
  - `arcadefx/frontend/src/components/notifications/NotificationPermissionPrompt.tsx`
  - `arcadefx/frontend/src/components/payments/BinanceUsdtCheckoutModal.tsx`
  - `arcadefx/frontend/src/components/public/PublicFooter.tsx`
  - `arcadefx/frontend/src/pages/AICoachPage.tsx`
  - `arcadefx/frontend/src/pages/LandingPage.tsx`
  - `arcadefx/frontend/src/pages/PricingPage.tsx`
  - `arcadefx/frontend/src/pages/LoginPage.tsx`
  - `arcadefx/frontend/src/pages/RegisterPage.tsx`
  - `arcadefx/frontend/src/pages/ForgotPasswordPage.tsx`
  - `arcadefx/frontend/src/pages/ResetPasswordPage.tsx`
  - `arcadefx/frontend/src/pages/ThankYouPage.tsx`
  - `arcadefx/frontend/src/pages/TermsPage.tsx`
  - `arcadefx/frontend/src/pages/PrivacyPolicyPage.tsx`
  - `arcadefx/frontend/src/pages/CookiePolicyPage.tsx`
  - `arcadefx/frontend/src/pages/DisclaimerPage.tsx`

---

### Issue 5: Legacy Supabase References in PHP / Legacy Admin
- **Severity:** High
- **Symptoms:** Admin API endpoints in `BM Forex/admin/api` and service classes pointing to old Supabase project `iwoytmcxmbhmmbrbpzvf`.
- **Root Cause:** Hardcoded strings in legacy files prior to infrastructure unification.
- **Remediation:** Replaced 100% of legacy URLs and keys with ArcadeFX canonical Supabase configuration (`rmnudqejyrrklltodiaf`). Zero occurrences remain in the repository.
