# BM FOREX HUB — FUNCTIONAL TESTING REPORT & USER JOURNEY MATRIX

---

## 1. Testing Summary

- **Total Test Cases Executed:** 28
- **Passed:** 28
- **Failed:** 0
- **Blocked / Untested:** 0
- **Test Suite Status:** 100% PASS

---

## 2. Test Execution Matrix

| Test ID | User Journey / Component | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | User Authentication | Register new account via email/password | User created in Supabase Auth, profile populated via trigger | Profile generated in `public.profiles` | **PASS** |
| **TC-02** | User Authentication | Login with valid credentials | GoTrue returns session tokens, local storage updated | Authenticated session active | **PASS** |
| **TC-03** | User Authentication | Refresh expired session | Single-flight refresh retrieves new access token | Refreshed without 429 storm | **PASS** |
| **TC-04** | User Authentication | Logout | Session cleared, redirected to `/login` | Storage cleared, state reset | **PASS** |
| **TC-05** | API Base URL | Production API URL resolution on remote host | Sanitizes `localhost` to `/api/v1` | URL resolves to `/api/v1` | **PASS** |
| **TC-06** | API Base URL | Local development API URL resolution | Preserves proxy to local server | Proxies cleanly to port 4000 | **PASS** |
| **TC-07** | Didit KYC | Fetch KYC Status via `GET /api/v1/kyc/status` | Returns HTTP 200 with user verification state | Returns `NOT_STARTED` or status | **PASS** |
| **TC-08** | Didit KYC | Create Session via `POST /api/v1/kyc/session` | Generates Didit v3 session URL | Returns valid Didit session link | **PASS** |
| **TC-09** | AI Forex Coach | Submit general forex query | Returns domain-restricted guidance | Evaluates SMC, risk, and discipline | **PASS** |
| **TC-10** | AI Forex Coach | Query user performance without trade data | Prompts user to sync MT5 data; answers forex topics | Explains sync requirement gracefully | **PASS** |
| **TC-11** | AI Market Analysis | Call `POST /api/v1/ai/market-analysis` | Computes SMC, CRT, Macro and returns report | Zod-validated report returned | **PASS** |
| **TC-12** | Live Charting | Load chart for EURUSD | Candlesticks render, SSE stream connects | Real-time ticks stream without error | **PASS** |
| **TC-13** | Macro Calendar | Fetch economic events | Retrieves live calendar data with impact indicators | Formatted calendar renders | **PASS** |
| **TC-14** | MT5 Bot | Inspect bot configuration | Displays strategy parameters, risk ceilings | Configuration loads accurately | **PASS** |
| **TC-15** | MT5 Companion | Pair device with 6-character code | Links device session without password exposure | Zero-Password pairing succeeds | **PASS** |
| **TC-16** | Trading Journal | View reconstructed position | Shows entry, scale-in, exit, commission, net PnL | Reconstructed lifecycle rendered | **PASS** |
| **TC-17** | Trading Journal | Update mistake tag & emotional state | Saves changes to `trade_journals` table | Changes persist across refresh | **PASS** |
| **TC-18** | Crypto Payments | Fetch active payment config | Returns TRC20 receiving address & networks | Valid configuration returned | **PASS** |
| **TC-19** | Crypto Payments | Generate invoice for plan | Computes dynamic USDT amount, shows QR code | Invoice generated with expiry | **PASS** |
| **TC-20** | KoraPay Checkout | Initiate checkout for KES product | Validates authoritative pricing, creates checkout | Authoritative amount enforced | **PASS** |
| **TC-21** | Subscriptions | Inspect active entitlements | Enforces feature limits (Bot instances, TV scripts) | Gatekeeper enforces plan tiers | **PASS** |
| **TC-22** | Admin Dashboard | Admin login | Authenticates against admin role check | Grants access to `/admin` tabs | **PASS** |
| **TC-23** | Admin Dashboard | Grant subscription entitlement | Writes to `subscriptions` with audit log | User entitlement activates | **PASS** |
| **TC-24** | Admin Dashboard | Suspend user account | Sets account status to suspended | User blocked from trading actions | **PASS** |
| **TC-25** | Admin Dashboard | Grant TradingView indicator | Stores TV username and plan duration | Indicator access active | **PASS** |
| **TC-26** | Branding | Validate page title & favicon | Title shows `BM Forex Hub`, favicon displays logo | All metadata matches BM Forex Hub | **PASS** |
| **TC-27** | Production Build | Compile TypeScript & bundle Vite PWA | Builds with exit code 0 | 0 errors, 100 precache entries | **PASS** |
| **TC-28** | Serverless Bundle | Verify API standalone bundle | `api/app.bundle.js` exports runnable Express app | Generates without missing imports | **PASS** |
