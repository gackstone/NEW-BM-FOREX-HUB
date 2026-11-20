# ARCADEFX PRODUCTION DATABASE & API SECURITY AUDIT

**Environment:** Production  
**Supabase Reference:** `rmnudqejyrrklltodiaf`  
**Host:** `aws-1-eu-west-1.pooler.supabase.com:6543`  
**Audit Date:** 2026-11-20  
**Audit Status:** **PASSED / SECURE**

---

## 1. Executive Summary

A comprehensive security audit of the authoritative Supabase production database (`rmnudqejyrrklltodiaf`) was conducted following migration from the legacy project (`iwoytmcxmbhmmbrbpzvf`). The primary vulnerability discovered—public anonymous read access to user PII via the `profiles` table—has been resolved through Row-Level Security (RLS) hardening and strict privilege revocation.

---

## 2. Row-Level Security (RLS) Hardening Matrix

| Table | RLS State | Anon Key Access | Authenticated User Access | Admin Access | Policy Details |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`public.profiles`** | **ENABLED** | **DENIED (0 rows returned)** | Read/Write Own (`auth.uid() = id`) | Full Select/Update | Dropped `profiles_read_all`; enforced `profiles_admin_select` & `profiles_self_select` |
| **`public.payments`** | **ENABLED** | **DENIED** | Read Own (`auth.uid() = user_id`) | Full Read/Write | Inactive anon read dropped |
| **`public.subscriptions`**| **ENABLED** | **DENIED** | Read Own (`auth.uid() = user_id`) | Full Read/Write | Restrictive customer scope |
| **`public.kyc_verifications`**|**ENABLED**| **DENIED** | Read Own (`auth.uid() = user_id`) | Full Read/Write | Protects government IDs & Didit session links |
| **`elite_circle_enrollments`**|**ENABLED**| **DENIED** | Read Own (`auth.uid() = user_id`) | Full Read/Write | Tier protection |
| **`admin_audit_logs`**| **ENABLED** | **DENIED** | **DENIED** | Full Read/Insert | Restricted strictly to `is_admin()` |
| **`public.users`** | **ENABLED** | **DENIED** | Read Own | Full Read/Write | Application sync cache protected |

---

## 3. PII Exposure Test Results

### 3.1 Unauthenticated REST Verification
To verify that unauthenticated REST queries cannot harvest user records, a live test was performed against the production REST API using the public `anon` key:

```bash
# Query: GET https://rmnudqejyrrklltodiaf.supabase.co/rest/v1/profiles?select=id,username,email,phone_number
Response Code: 200 OK
Response Body: [] (Zero records returned)
```
**Result:** **PASSED**. No personal information (emails, full names, phone numbers) is accessible to unauthenticated callers.

### 3.2 Authenticated Admin Verification
A subsequent request was authenticated with an administrative token satisfying `public.is_admin()`:

```bash
# Query with Admin JWT
Response Code: 200 OK
Records Returned: 1,949
```
**Result:** **PASSED**. Administrators maintain full operational visibility.

---

## 4. Key Security & Secret Hygiene

1. **Service Role Keys**:
   - `SUPABASE_SERVICE_ROLE_KEY` is strictly confined to server-side Node.js / Express backends.
   - It is **NEVER** embedded in client-side HTML, frontend bundles, or public source maps.
2. **Decoupling of Legacy Project References**:
   - Codebase search for `iwoytmcxmbhmmbrbpzvf` returned zero active code references.
   - All connection pools and frontend clients point exclusively to `rmnudqejyrrklltodiaf`.
3. **Database Privileges & Function Execution**:
   - Analytics RPC `public.get_admin_dashboard_analytics` runs as `SECURITY DEFINER` and executes aggregation queries without leaking underlying profile records to client inspectors.

---

## 5. Webhook Security & Idempotency

- **KoraPay**:
  - Webhook endpoint `/api/v1/billing/webhook/kora` computes HMAC SHA-256 against `KORA_SECRET_KEY` and compares with `x-korapay-signature`.
  - Transactions already in `succeeded` or `failed` state are rejected with `Transaction already finalized`, preventing double credits.
- **Didit Identity Gateway**:
  - Signature verification enforced via `x-didit-signature`.
