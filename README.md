# BM Forex Hub

**Professional Forex Intelligence, Algorithmic Indicators & MT5 Bot Management OS**

BM Forex Hub is an institutional-grade platform uniting algorithmic indicators, real-time economic calendars, automated trade journaling, MetaTrader 5 (MT5) cloud-to-local bot management, and high-performance financial analytics.

---

## 🏛️ System Architecture

```
                  ┌──────────────────────────────────────────────────┐
                  │                 Users & Traders                  │
                  └─────────┬──────────────────────────────┬─────────┘
                            │                              │
                            ▼                              ▼
                 Main Client Web & PWA            Admin Dashboard PWA
               (bmforexhub.exchange)          (admin.bmforexhub.exchange)
                            │                              │
                            └──────────────┬───────────────┘
                                           │
                                           ▼
                              Vercel Serverless / API
                                 (/api/app.bundle.js)
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    ▼                      ▼                      ▼
           Supabase PostgreSQL        Market Feeds         External Gateways
        (rmnudqejyrrklltodiaf)      (Forex Factory,       (KoraPay, Didit KYC,
                                    TwelveData, Finnhub)     Resend / SMTP)
```

### Key Pillars:
1. **Zero-Password Security Model:** The platform never asks for, transmits, or stores MT5 or broker credentials. Bot execution occurs locally beside the user's MT5 terminal.
2. **Local Hard Risk Ceilings:** Cloud controls are limited to safe commands (`start`, `stop`, `pause`, `close_all`, `kill_switch`). Risk ceilings set locally can never be overridden by cloud commands.
3. **Multi-Asset Payment Processing:** Dual payment rail supporting fiat checkouts via KoraPay and non-custodial crypto payments.
4. **Institutional Economic Intelligence:** Up-to-the-minute Forex Factory calendar feeds synchronized with Gold (XAUUSD) sensitivity and multi-timezone support (`Africa/Nairobi` UTC+3).

---

## 📁 Repository Organization

- **`arcadefx/frontend/`**: React 18 + Vite Progressive Web App client interface.
- **`arcadefx/admin/`**: Standalone Administrative PWA dashboard (`admin.bmforexhub.exchange`).
- **`arcadefx/backend/`**: Express API server with 32 consolidated route controllers.
- **`arcadefx/bridge/`**: Python bridge service connecting local MetaTrader 5 instances.
- **`arcadefx/agent/`**: Windows background agent service for local bot telemetry.
- **`arcadefx/scripts/`**: Autonomous MT5 supervisor (`supervisor.py`) and Windows auto-start scripts.
- **`scripts/`**: Repository health checks, Supabase verification scripts, and backup manifests.
- **`docs/`**: Comprehensive project consolidation reports, connection health audits, and migration runbooks.
- **`BM Forex/`**: Legacy reference codebase (preserved read-only for historical auditing).

---

## 🚀 Quick Start & Development

### 1. Prerequisites
- **Node.js:** v20.18.0 or later (Node 24 recommended)
- **Python:** 3.10+ (for MT5 bridge and supervisor)
- **MetaTrader 5:** Windows 64-bit terminal

### 2. Environment Setup
Copy the sanitized environment template to create your local `.env`:
```bash
cp .env.example .env
```
Ensure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` point to your Supabase instance.

### 3. Build & Test Commands

```bash
# Run full automated test suite (17 suites, 195 tests)
npm test

# Verify Admin PWA dashboard assets (50/50 critical checks)
node arcadefx/admin/build.js --test

# Build backend API production bundle
npm run build:backend

# Build frontend client distribution
npm run build:frontend
```

---

## 🛡️ Supabase Production Database

- **Authoritative Reference:** `rmnudqejyrrklltodiaf`
- **Endpoint:** `https://rmnudqejyrrklltodiaf.supabase.co`
- **Data Retention:**
  - 1,957 User Profiles (`profiles`)
  - 58 Active Subscriptions (`subscriptions`)
  - 93 Payment Records (`payments`)
  - 28 KYC Verifications (`kyc_verifications`)
  - 8 Storage Buckets (`storage.buckets`)

To verify live Supabase database health:
```bash
node scripts/supabase_connection_health_check.js
```

---

## 🚢 Production Deployment

The project is configured for seamless deployment to Vercel:
- **Build Output Directory:** `arcadefx/frontend/dist`
- **API Entrypoint:** `arcadefx/api/index.js`
- **Pre-deployment Verification:**
  ```bash
  npm test && npm run build:backend && npm run build:frontend
  ```
