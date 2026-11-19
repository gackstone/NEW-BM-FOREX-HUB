# BM FOREX HUB — ARCHITECTURE AUDIT & INFRASTRUCTURE TOPOLOGY

---

## 1. Architectural Topology Overview

The consolidated application operates on a modern, decoupled cloud architecture designed for low-latency financial performance, continuous reliability, and strict compliance security.

```
                      +---------------------------------------+
                      |         BM FOREX HUB CLIENT           |
                      |   React 18 + Vite + PWA + Workbox     |
                      |    (https://bmforexhub.exchange)      |
                      +-------------------+-------------------+
                                          |
                        +-----------------+-----------------+
                        |                                   |
              [Browser HTTPS API]                 [Direct Supabase Auth]
                        |                                   |
                        v                                   v
          +---------------------------+       +---------------------------+
          |      VERCEL ROUTING       |       |   ARCADEFX SUPABASE CLOUD |
          |  /api/(.*) -> api/index.js|       |   (rmnudqejyrrklltodiaf)  |
          +-------------+-------------+       |   - GoTrue Auth (JWT)     |
                        |                     |   - Postgres DB (RLS)     |
                        v                     |   - S3 Storage Buckets    |
          +---------------------------+       +---------------------------+
          |    EXPRESS API SERVER     |                     ^
          | (api/app.bundle.js Node18)|                     |
          | - Auth & Admin Middleware |                     |
          | - Didit KYC Integration   |                     |
          | - AI Forex Coach Engine   |---------------------+
          | - AI Market Analysis      |   (Service Role / Pooler)
          | - Crypto Payments Vault   |
          | - MT5 Telemetry Bridge    |
          +-------------+-------------+
                        |
       +----------------+----------------+
       |                                 |
       v                                 v
+--------------+                 +---------------+
|  DIDIT KYC   |                 | EXTERNAL DATA |
|  v3 WORKFLOW |                 | - TwelveData  |
+--------------+                 | - Finnhub     |
                                 | - Resend Mail |
                                 +---------------+
```

---

## 2. Component Inventory

### A. Frontend Application (`arcadefx/frontend`)
- **Framework:** React 18.3.1 with TypeScript 5.8
- **Build Tool:** Vite 6.4.6 with Rollup code-splitting & manual chunks
- **State Management:** React Context (`AuthContext`, `AccountContext`, `ChatContext`, `NotificationContext`)
- **PWA & Offline:** `vite-plugin-pwa` with Workbox precaching (max cache limit: 4 MiB)
- **Styling:** Tailwind CSS with custom financial UI tokens and CSS variables
- **Charting:** Lightweight Charts (`lightweight-charts`) & Recharts (`recharts`)

### B. Backend API Server (`arcadefx/backend` & `api/`)
- **Framework:** Express 4.21.2
- **Compilation:** Bundled into single-file runtime bundle `api/app.bundle.js` via `esbuild` for Vercel Serverless Functions
- **Vercel Serverless Entrypoint:** [`api/index.js`](file:///c:/Users/Gackstone_Baraka/Downloads/NEW%20BM%20FOREX%20HUB/api/index.js)
- **Mount Points:** Dual-mounted at `/api/v1/*`, `/v1/*`, and `/api/*` for 100% path compatibility
- **Database Engine:** Dual-mode database layer supporting Supabase PostgreSQL (`pg`) with SQLite fallback for offline developer instances

### C. Supabase Infrastructure (`rmnudqejyrrklltodiaf`)
- **Authentication:** GoTrue Auth using RS256 JWT tokens
- **Data Isolation:** Row-Level Security (RLS) enabled on all 25+ application tables
- **Multi-Tenant Coexistence:** 
  - ArcadeFX utilizes `public.users`
  - BM Forex Hub utilizes `public.profiles` (`id REFERENCES auth.users(id) ON DELETE CASCADE`)
  - Shared `public.subscriptions` harmonized with non-destructive `ADD COLUMN IF NOT EXISTS`

### D. MT5 Bot & Telemetry Architecture
- **Desktop Companion App:** Windows desktop application communicating locally with MetaTrader 5 via `mt5.initialize()`
- **IPC Protocol:** Local TCP loopback without transmitting or storing broker master passwords (Zero-Password Architecture)
- **Cloud Bridge:** Secure outbound HTTPS synchronization pushing closed deal tickets to `/api/v1/mt5/sync`

---

## 3. Deployment & Routing Contracts

### Vercel Route Rewrites (`vercel.json`)
```json
"rewrites": [
  { "source": "/health", "destination": "/api" },
  { "source": "/api/(.*)", "destination": "/api" },
  { "source": "/((?!api|health|assets|...).*)", "destination": "/index.html" }
]
```

### Dynamic Production URL Resolution Contract
To prevent local development configuration leaks into production, `api.ts`, `cryptoPaymentService.ts`, and `OrderBookPage.tsx` enforce the following runtime resolution rule:

$$\text{API\_BASE\_URL} = \begin{cases} \text{/api/v1} & \text{if } \text{hostname} \notin \{\text{localhost}, \text{127.0.0.1}\} \land \text{envUrl contains localhost} \\ \text{envUrl} & \text{otherwise} \end{cases}$$
