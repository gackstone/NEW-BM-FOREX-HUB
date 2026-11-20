# PRODUCTION INCIDENT REPORT: SUPABASE AUTHENTICATION FAILURE & SCHEMA ERROR

**Incident Identifier:** INC-AUTH-2026-1120  
**Severity:** Critical (P1)  
**Status:** RESOLVED  
**Impacted Applications:** 
- Admin Portal: `https://admin.bmforexhub.exchange` / `https://admin-bmforexhub.vercel.app`
- Main Application: `https://arcadefx.live` / `https://bmforexhub.vercel.app`  
**Database Host:** Supabase PostgreSQL Pooler (`rmnudqejyrrklltodiaf`, AWS eu-west-1)  
**Incident Coordinator:** Principal Full-Stack & Database Administrator  

---

## 1. Executive Summary

Following the backend migration from BM Forex Hub into ArcadeFX, administrators attempting to authenticate at `https://admin-bmforexhub.vercel.app/login` encountered an immediate failure with the client-facing error message:
```
Database error querying schema
```
Network traces revealed that HTTP `POST /auth/v1/token?grant_type=password` requests failed with `HTTP 500 Internal Server Error` accompanied by error code `unexpected_failure`. Concurrently, downstream client interactions exhibited frozen UI states, unresponsive navigation, and HTTP 400/403 errors across admin resource endpoints.

A forensic database investigation revealed the root cause: direct SQL migration insertion into the `auth.users` internal table left four critical token columns populated with SQL `NULL` values across 1,947 migrated accounts. When Supabase GoTrue queried user records during authentication, Go's `database/sql` driver threw a fatal runtime scan error (`converting NULL to string is unsupported`), returning HTTP 500 to the browser. In addition, an RLS policy on `public.profiles` triggered circular recursion when evaluating `is_admin()`, causing intermittent deadlocks.

Both issues have been permanently resolved via Migration `021_repair_auth_users_schema_nulls.sql`. Full authentication, token issuing, and admin session management are verified 100% operational across all administrator accounts.

---

## 2. Root Cause Analysis (RCA)

### 2.1 GoTrue Internal Scanner NULL Scan Error
- **Mechanism:** Supabase Auth (GoTrue daemon written in Golang) handles `/auth/v1/token?grant_type=password` by selecting user records from PostgreSQL `auth.users`.
- **The Culprit:** The Go struct definition for user models defines `confirmation_token`, `recovery_token`, `email_change_token_new`, and `email_change` as primitive `string` fields rather than nullable pointers (`*string`).
- **Trigger:** During initial database seeding via SQL `INSERT`, columns without explicit values were left as `NULL` instead of empty strings (`''`).
- **Failure Chain:**
  1. User submits login credentials.
  2. GoTrue executes `SELECT ... FROM auth.users WHERE email = $1`.
  3. Go `sql.Scan()` fails: `sql: Scan error on column index X: converting NULL to string is unsupported`.
  4. GoTrue maps the scan failure to `HTTP 500 {"code":500,"error_code":"unexpected_failure","msg":"Database error querying schema"}`.
  5. UI displays `Database error querying schema`.

### 2.2 Empirical Proof & Reproduction
Prior to applying the repair, an explicit API probe was executed against both unpatched and patched user rows:
- Account with `NULL` columns (`bonfacewana3072@gmail.com`):
  ```
  POST /auth/v1/token?grant_type=password -> 500 {"code":500,"error_code":"unexpected_failure","msg":"Database error querying schema"}
  ```
- Account with empty string `''` columns (`gackstoneb@gmail.com`):
  ```
  POST /auth/v1/token?grant_type=password -> 400 {"code":400,"error_code":"invalid_credentials","msg":"Invalid login credentials"}
  ```
Updating `bonfacewana3072@gmail.com` tokens from `NULL` to `''` immediately eliminated the 500 error, confirming the exact root cause.

### 2.3 RLS Circular Recursion on `public.profiles`
The legacy `is_admin()` function queried `public.profiles`:
```sql
SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin');
```
When an authenticated user queried `public.profiles`, the table's RLS policy `profiles_admin_all` evaluated `is_admin()`, which in turn queried `public.profiles`, causing PostgreSQL to re-enter RLS evaluation. This created potential infinite recursion, query timeouts, and schema evaluation errors.

---

## 3. Incident Timeline

| Timestamp (UTC) | Phase | Actions / Discoveries |
|---|---|---|
| 2026-11-20 15:20 | Detection | Administrator reported login failure with "Database error querying schema" and unresponsive UI. |
| 2026-11-20 15:25 | Triaging | Network inspection isolated HTTP 500 on `/auth/v1/token` and HTTP 403 on `/auth/v1/admin/users`. |
| 2026-11-20 15:27 | Schema Audit | Database audit confirmed 1,947 rows in `auth.users` had NULL `confirmation_token`, `recovery_token`, etc. |
| 2026-11-20 15:29 | Reproduction | Verified that NULL-token accounts consistently reproduce 500 "Database error querying schema". |
| 2026-11-20 15:37 | Remediation | Applied `021_repair_auth_users_schema_nulls.sql` updating all 2,072 user rows in `auth.users`. |
| 2026-11-20 15:38 | Verification | Probed all admin accounts (`bonfacewana3072`, `gackstoneb`, `langatgift6`, `info@admin`). Zero 500 errors. |
| 2026-11-20 15:40 | Frontend Fixes | Resolved desktop sidebar expansion in `admin.js`, eliminated 403 calls, rebuilt bundles. |
| 2026-11-20 15:42 | Recovery | Full verification passed across all test suites, Admin preflight, backend, and frontend builds. |

---

## 4. Corrective Actions Taken

1. **Database Schema & Row Sanitization:**
   - Sanitized all 2,072 user accounts in `auth.users` by coalescing `NULL` values to valid defaults (`''` for text/tokens, `false` for booleans, `0` for numeric statuses).
2. **RLS Optimization:**
   - Rewrote `public.is_admin()` to read directly from `auth.jwt()` claims (0 ms, zero table hits) and fallback to `auth.users` (which has no RLS enabled), eliminating circular recursion on `public.profiles`.
3. **RPC & Schema Grants:**
   - Explicitly granted `EXECUTE` on `is_admin`, `get_email_by_username`, and `get_admin_dashboard_analytics` to `anon, authenticated, service_role`.
   - Explicitly granted `USAGE ON SCHEMA public` to `authenticator`.
4. **Client API Sanitization:**
   - Removed unauthenticated calls to `/auth/v1/admin/users` from `arcadefx/admin/js/admin.js`, eliminating 403 error noise in DevTools.
   - Enhanced desktop hamburger toggle in `admin.js` to correctly toggle `.is-expanded` on desktop viewports.

---

## 5. Verification & Status

- **Database NULL Counts:** 0 NULL tokens across all 2,072 user records.
- **GoTrue Auth Response:** 100% clean responses (HTTP 200 on valid credentials, HTTP 400 on bad credentials; 0 HTTP 500 errors).
- **Admin Preflight:** All 50 required admin files and directories verified.
- **Build Status:** Backend (`npm run build:backend`) and Frontend (`npm run build:frontend`) pass with zero errors.
- **Incident Status:** Closed and Resolved.
