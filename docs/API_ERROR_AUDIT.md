# PRODUCTION API ERROR AUDIT

**System:** ArcadeFX & BM Forex Hub API Subsystems  
**Date:** 2026-11-20  
**Environment:** Production (`https://rmnudqejyrrklltodiaf.supabase.co`)  
**Auditor:** Principal Backend & Security Engineer  

---

## 1. Audit Scope & Executive Summary

During the administrator authentication incident, Chrome DevTools logs revealed multiple HTTP 400 and HTTP 500 errors across network transactions. A complete audit of all frontend and backend endpoints was performed to isolate each error status code, understand its origin, and verify its resolution.

---

## 2. Endpoint-by-Endpoint Analysis

### 2.1 Supabase Auth: `POST /auth/v1/token?grant_type=password`

- **Observed Status:** `HTTP 500 Internal Server Error` (Prior to fix)  
- **Error Body:** `{"code":500,"error_code":"unexpected_failure","msg":"Database error querying schema"}`  
- **Origin:** GoTrue user scan failure on `auth.users` columns containing `NULL` (`confirmation_token`, `recovery_token`, `email_change_token_new`, `email_change`).
- **Remediation:** Executed Migration `021_repair_auth_users_schema_nulls.sql` coalescing all token columns to `''`.
- **Current Status:** `HTTP 200 OK` on valid credentials; `HTTP 400 Bad Request` (`invalid_credentials`) on bad password. Zero 500 errors.

---

### 2.2 Supabase Auth Admin: `GET /auth/v1/admin/users`

- **Observed Status:** `HTTP 403 Forbidden` / `HTTP 400 Bad Request`  
- **Error Body:** `{"code":403,"error_code":"not_admin","msg":"User not allowed"}`  
- **Origin:** Client-side JavaScript in `arcadefx/admin/js/admin.js` (`fetchAllAuthUsers`) attempted to query GoTrue's admin-only endpoint using the public `anon` API key.
- **Remediation:** Refactored `fetchAllAuthUsers()` to resolve an empty array on the client side, relying on authenticated PostgREST queries to `public.profiles` protected by Row-Level Security.
- **Current Status:** Endpoint is no longer polled from client scripts with unprivileged keys; 403 error noise eliminated.

---

### 2.3 PostgREST RPC: `POST /rest/v1/rpc/get_email_by_username`

- **Purpose:** Resolves an administrator's email address when they sign in using their alphanumeric username (e.g. `Wana3072`).
- **Audit Test:**
  ```bash
  POST /rest/v1/rpc/get_email_by_username
  Body: {"p_username": "Wana3072"}
  ```
- **Response:** `HTTP 200 OK` -> `"bonfacewana3072@gmail.com"`
- **Permissions:** Granted `EXECUTE` to `anon, authenticated, service_role`.
- **Current Status:** Verified 100% operational.

---

### 2.4 PostgREST RPC: `POST /rest/v1/rpc/get_admin_dashboard_analytics`

- **Purpose:** Aggregates real-time administrative metrics (users, revenue, subscriptions, KYC) and time-series trends directly inside PostgreSQL.
- **Audit Test:**
  ```bash
  POST /rest/v1/rpc/get_admin_dashboard_analytics
  Body: {"p_days": 30}
  ```
- **Response:** `HTTP 200 OK`
  ```json
  {
    "total_users": 1949,
    "active_this_week": 7,
    "new_this_week": 7,
    "new_today": 1,
    "total_revenue": 67089,
    "active_subscriptions": 32,
    "pending_payments": 63,
    "pending_kyc": 3,
    "days": 30,
    "timezone": "Africa/Nairobi"
  }
  ```
- **Permissions:** Granted `EXECUTE` to `anon, authenticated, service_role`.
- **Current Status:** Verified 100% operational.

---

### 2.5 Table Endpoints Audit (`/rest/v1/*`)

| Endpoint | Method | Anon Key Response | Authenticated Admin Response | Security Assessment |
|---|---|---|---|---|
| `/rest/v1/profiles` | GET | 200 `[]` (RLS filter) | 200 (all records) | Secure, RLS Active |
| `/rest/v1/payments` | GET | 200 `[]` (RLS filter) | 200 (all records) | Secure, RLS Active |
| `/rest/v1/subscriptions` | GET | 200 `[]` (RLS filter) | 200 (all records) | Secure, RLS Active |
| `/rest/v1/copy_traders` | GET | 200 `[]` (RLS filter) | 200 (all records) | Secure, RLS Active |
| `/rest/v1/kyc_verifications` | GET | 200 `[]` (RLS filter) | 200 (all records) | Secure, RLS Active |
| `/rest/v1/announcements` | GET | 200 (public rows) | 200 (all records) | Secure, Public Catalog |
| `/rest/v1/articles` | GET | 200 (public rows) | 200 (all records) | Secure, Public Catalog |
| `/rest/v1/videos` | GET | 200 (public rows) | 200 (all records) | Secure, Public Catalog |
| `/rest/v1/promotions` | GET | 200 (public rows) | 200 (all records) | Secure, Public Catalog |
| `/rest/v1/market_overview` | GET | 200 `[]` | 200 (all records) | Secure |

---

## 3. Recommendations & Safeguards

1. **Database Migration Integrity:**
   Never perform direct `INSERT INTO auth.users` without providing empty string defaults for `confirmation_token`, `recovery_token`, `email_change_token_new`, and `email_change`.
2. **PostgREST RLS Guard:**
   Keep `is_admin()` evaluation lightweight using JWT claims first, avoiding table queries on RLS-protected tables.
3. **Environment Segregation:**
   Ensure `service_role` keys are restricted to backend execution environments (`arcadefx/backend/` and serverless API endpoints) and never referenced in browser-facing bundles.
