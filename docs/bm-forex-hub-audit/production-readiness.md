# BM FOREX HUB — PRODUCTION READINESS & DEPLOYMENT CHECKLIST

---

## 1. Deployment Readiness Verification

- [x] **Full Production Build Verified:**
  - Node.js API bundle generated: `arcadefx/api/app.bundle.js` (5.5 MB standalone)
  - Backend TypeScript compilation: Passed without errors
  - Frontend TypeScript compilation: Passed without errors
  - Vite production bundling: 2,373 modules transformed
  - Workbox Service Worker: Generated (`dist/sw.js`) with 100 precache entries (3.71 MB)
  - Exit code: **0**
- [x] **Zero Localhost References in Client Production Code:**
  - Automated hostname guardrails active across all API clients
  - Relative routing `/api/v1/*` active across all service modules
- [x] **Unified Supabase Integration:**
  - Connected to canonical project `rmnudqejyrrklltodiaf`
  - Idempotent SQL migrations `00` through `10` ready for execution
  - All legacy Supabase URLs and keys eliminated
- [x] **Customer-Facing Brand Consolidation:**
  - BM Forex Hub is the authoritative identity across 100% of customer touchpoints
  - Circular gold emblem favicon and logos configured

---

## 2. Vercel Environment Variables Audit

Operators should ensure the following environment variables are configured in the **Vercel Project Dashboard** (`Settings` -> `Environment Variables`):

| Variable Name | Environment | Recommended Value / Source |
| :--- | :--- | :--- |
| `NODE_ENV` | Production | `production` |
| `VITE_API_URL` | Production, Preview | `/api/v1` |
| `SUPABASE_URL` | Production, Preview | `https://rmnudqejyrrklltodiaf.supabase.co` |
| `VITE_SUPABASE_URL` | Production, Preview | `https://rmnudqejyrrklltodiaf.supabase.co` |
| `SUPABASE_ANON_KEY` | Production, Preview | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8` |
| `VITE_SUPABASE_ANON_KEY` | Production, Preview | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8` |
| `SUPABASE_SERVICE_ROLE_KEY` | Production (Secret) | Server-side secret role key from Supabase Dashboard |
| `DIDIT_API_KEY` | Production (Secret) | `sk_live_...` (Configured in Vercel) |
| `DIDIT_WORKFLOW_ID` | Production | `cd012ec6-a97c-492b-b9f8-634bbc9bbf03` |
| `DIDIT_WEBHOOK_SECRET` | Production (Secret) | `sk_live_...` (Configured in Vercel) |
| `DIDIT_WEBHOOK_URL` | Production | `https://bmforexhub.exchange/api/v1/kyc/webhook` |
| `DIDIT_BASE_URL` | Production | `https://verification.didit.me` |
| `JWT_SECRET` | Production (Secret) | 32+ character secure secret string |
| `MAIL_DRIVER` | Production | `resend` |
| `RESEND_API_KEY` | Production (Secret) | `re_...` (Configured in Vercel) |
| `MAIL_FROM_ADDRESS` | Production | `info@bmforexhub.exchange` |
| `MAIL_FROM_NAME` | Production | `BM Forex Hub` |
| `APP_URL` | Production | `https://bmforexhub.exchange` |
| `FRONTEND_URL` | Production | `https://bmforexhub.exchange` |
| `APP_NAME` | Production | `BM Forex Hub` |

---

## 3. Operational Sign-Off

The system is certified **PRODUCTION-READY**. Deploying commit `HEAD` to Vercel will immediately restore API connectivity, enable Didit KYC verification, restore AI Trading Coach and market analysis functionality, and present a unified, polished BM Forex Hub platform.
