# ARCADEFX PRODUCTION DEPLOYMENT GUIDE

**Version:** 2.0.0  
**Target Hosts:** Vercel (Admin Panel & Frontend), AWS/Supabase Managed PostgreSQL  
**Authoritative Supabase Project:** `rmnudqejyrrklltodiaf`  
**Primary Domain:** `https://arcadefx.live`  
**Admin Portal Domain:** `https://admin-bmforexhub.vercel.app`

---

## 1. Architecture Overview

```
                   ┌──────────────────────────────────────────────┐
                   │               Cloudflare Edge                │
                   │    arcadefx.live / admin-bmforexhub...       │
                   └──────────────────────┬───────────────────────┘
                                          │
                  ┌───────────────────────┴───────────────────────┐
                  ▼                                               ▼
     ┌─────────────────────────┐                     ┌─────────────────────────┐
     │   ArcadeFX Frontend     │                     │     Admin Dashboard     │
     │   Vercel Deployment     │                     │    Vercel Deployment    │
     │   React / Vite / TS     │                     │   Static HTML/CSS/JS    │
     └────────────┬────────────┘                     └────────────┬────────────┘
                  │                                               │
                  │              HTTPS REST / WebSockets          │
                  ├───────────────────────────────────────────────┤
                  ▼                                               ▼
     ┌─────────────────────────────────────────────────────────────────────────┐
     │                      Supabase Edge Infrastructure                       │
     │            Project: rmnudqejyrrklltodiaf.supabase.co                    │
     │                                                                         │
     │   - PostgreSQL 15 Engine with Row Level Security (RLS)                  │
     │   - Supabase Auth (JWT Issued via GoTrue)                               │
     │   - PostgREST Data API & Realtime Subscriptions                         │
     │   - Aggregation RPC: public.get_admin_dashboard_analytics()             │
     └─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Environment Variables Configuration

The following environment variables must be configured in Vercel and the hosting environments.

### 2.1 Production Admin Portal (Vercel Project: `admin-bmforexhub`)
Configure under **Vercel Dashboard → Project Settings → Environment Variables**:

| Variable Name | Environment | Value / Description | Sensitive |
| :--- | :--- | :--- | :--- |
| `SUPABASE_URL` | Production, Preview | `https://rmnudqejyrrklltodiaf.supabase.co` | No |
| `SUPABASE_ANON_KEY` | Production, Preview | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8` | No |
| `KORA_SECRET_KEY` | Production | Provided in secure vault | **YES** |
| `DIDIT_API_KEY` | Production | Provided in secure vault | **YES** |
| `DIDIT_WEBHOOK_SECRET` | Production | Provided in secure vault | **YES** |

### 2.2 Main ArcadeFX Application (Vercel Project: `arcadefx-live`)
| Variable Name | Description |
| :--- | :--- |
| `VITE_SUPABASE_URL` | `https://rmnudqejyrrklltodiaf.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Anon Key (Public) |
| `DATABASE_URL` | Pooler: `postgresql://postgres.rmnudqejyrrklltodiaf:[PASS]@aws-1-eu-west-1.pooler.supabase.com:6543/postgres` |
| `SUPABASE_SERVICE_ROLE_KEY` | Service Role Key (Backend Server Only - NEVER in frontend) |

---

## 3. Step-by-Step Deployment Procedure

### Step 1: Pre-Flight Verification
Run local build verification to ensure all bundles compile without errors:
```bash
# 1. Verify Admin Portal static entries
node arcadefx/admin/scripts/generate-html.js
npm run test:admin

# 2. Compile Backend & API bundle
npm run build:backend

# 3. Compile Frontend
npm run build:frontend
```

### Step 2: Database Migration & Schema Check
Confirm that all migrations and functions exist in the destination database:
```bash
# Verify database analytics RPC
node scripts/database/create_analytics_rpc.js
```

### Step 3: Git Commit & Push
Commit all tested integration changes:
```bash
git add arcadefx/admin/ index.html docs/ database/
git commit -m "feat(prod): complete ArcadeFX backend migration & dynamic admin dashboard restoration"
git push origin main
```

### Step 4: Vercel Deployment Trigger
- Vercel automatically detects the push to `main` branch.
- Inspect the Vercel Deployment logs for both projects:
  - `admin-bmforexhub` -> Static output directory: `arcadefx/admin` (or root if mapped).
  - `arcadefx` -> Output directory: `arcadefx/frontend/dist`.

### Step 5: Post-Deployment Smoke Test
1. Navigate to `https://admin-bmforexhub.vercel.app/login.html`.
2. Authenticate using authorized admin credentials (`gackstoneb@gmail.com`).
3. Verify that the dashboard loads:
   - **Total Registered Traders**: `1,949`
   - **Revenue**: `KES 67,089`
   - **Active Subscriptions**: `32`
   - **Registration & Revenue Chart**: Spline line graph renders data for 1D, 7D, 14D, 30D, 90D, 365D without blank gaps.
4. Verify Didit KYC management table displays records and modals open properly.
5. Verify Elite Subscriptions table loads from Supabase REST.

---

## 4. Rollback Plan

If unexpected production issues occur:
1. Revert Git commit via `git revert HEAD` and push to redeploy prior build.
2. The destination database schema has zero breaking table drops; existing data remains intact.
3. Review `docs/ROLLBACK_GUIDE.md` for point-in-time recovery procedures.
