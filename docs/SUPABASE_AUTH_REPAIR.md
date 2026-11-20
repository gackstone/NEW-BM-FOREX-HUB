# SUPABASE AUTH REPAIR & SCHEMA SPECIFICATION

**Target Project:** `rmnudqejyrrklltodiaf` (AWS eu-west-1)  
**Migration Reference:** `database/migrations/021_repair_auth_users_schema_nulls.sql`  
**Applicability:** Production Supabase GoTrue Auth Daemon & PostgREST Data API  

---

## 1. Overview of the Defect

When transferring user accounts from legacy databases or executing manual SQL dumps into Supabase PostgreSQL, `auth.users` columns are frequently inserted with `NULL` defaults. 

While PostgreSQL permits `NULL` values in these columns (as `is_nullable = 'YES'`), Supabase's internal GoTrue authentication engine maps these columns to non-pointer Golang struct fields:

```go
// Simplified GoTrue internal representation
type User struct {
    ConfirmationToken      string `db:"confirmation_token"`
    RecoveryToken          string `db:"recovery_token"`
    EmailChangeTokenNew    string `db:"email_change_token_new"`
    EmailChange            string `db:"email_change"`
    PhoneChange            string `db:"phone_change"`
    PhoneChangeToken       string `db:"phone_change_token"`
    EmailChangeTokenCurrent string `db:"email_change_token_current"`
    ReauthenticationToken  string `db:"reauthentication_token"`
}
```

When Go's `database/sql` driver attempts to scan a database `NULL` into a Go `string`, it terminates with:
```
sql: Scan error on column index X: converting NULL to string is unsupported
```
Because this occurs inside the internal auth query handler, GoTrue emits an unhandled error to the client:
```json
{
  "code": 500,
  "error_code": "unexpected_failure",
  "msg": "Database error querying schema"
}
```

---

## 2. Schema Repair Details

### 2.1 Applied SQL Transformation

The following migration script was applied directly to production:

```sql
-- 1. Sanitize all string and token columns in auth.users
UPDATE auth.users
SET 
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  email_change = COALESCE(email_change, ''),
  phone_change = COALESCE(phone_change, ''),
  phone_change_token = COALESCE(phone_change_token, ''),
  email_change_token_current = COALESCE(email_change_token_current, ''),
  reauthentication_token = COALESCE(reauthentication_token, ''),
  email_change_confirm_status = COALESCE(email_change_confirm_status, 0),
  is_sso_user = COALESCE(is_sso_user, false),
  is_anonymous = COALESCE(is_anonymous, false),
  is_super_admin = COALESCE(is_super_admin, false),
  aud = COALESCE(aud, 'authenticated'),
  role = COALESCE(role, 'authenticated'),
  raw_app_meta_data = COALESCE(raw_app_meta_data, '{"provider":"email","providers":["email"]}'::jsonb),
  raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb);
```

### 2.2 Verification Metrics

Pre-migration vs. Post-migration NULL counts on `auth.users`:

| Column | Pre-Migration NULL Count | Post-Migration NULL Count | Status |
|---|---|---|---|
| `confirmation_token` | 1,947 | **0** | RESOLVED |
| `recovery_token` | 1,947 | **0** | RESOLVED |
| `email_change_token_new` | 1,947 | **0** | RESOLVED |
| `email_change` | 1,947 | **0** | RESOLVED |
| `is_super_admin` | 2,072 | **0** | RESOLVED |
| `phone_change` | 0 | **0** | HEALTHY |
| `phone_change_token` | 0 | **0** | HEALTHY |
| `reauthentication_token` | 0 | **0** | HEALTHY |
| `email_change_confirm_status` | 0 | **0** | HEALTHY |

---

## 3. RLS Recursion Prevention

### 3.1 The Vulnerability
PostgreSQL Row-Level Security evaluates policies recursively when a policy references a function that queries the protected table. 

- Policy: `profiles_admin_all` ON `public.profiles` FOR `ALL` TO `authenticated` USING `(is_admin() OR is_service_or_admin())`.
- Legacy `is_admin()` implementation:
  ```sql
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'superadmin');
  ```
Because `is_admin()` executed `SELECT FROM public.profiles`, PostgreSQL re-triggered RLS on `public.profiles`, causing a recursive policy evaluation loop.

### 3.2 The Non-Recursive Implementation
The optimized `is_admin()` function resolves authorization in tiered order without touching `public.profiles`:

```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  -- Tier 1: Zero-latency check from JWT token claim (0 ms, zero DB hits)
  IF (auth.jwt() -> 'user_metadata' ->> 'role') IN ('admin', 'superadmin') THEN
    RETURN true;
  END IF;

  -- Tier 2: Check for permanent administrator email from JWT claim
  IF lower(COALESCE(auth.jwt() ->> 'email', '')) IN (
    'info@admin.bmforexhub.exchange',
    'gackstoneb@gmail.com',
    'bonfacewana3072@gmail.com',
    'langatgift6@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  -- Tier 3: Direct check against auth.users (RLS is disabled on auth.users; zero recursion)
  RETURN EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid() AND (
      raw_user_meta_data->>'role' IN ('admin', 'superadmin')
      OR lower(email) IN (
        'info@admin.bmforexhub.exchange',
        'gackstoneb@gmail.com',
        'bonfacewana3072@gmail.com',
        'langatgift6@gmail.com'
      )
    )
  );
END;
$$;
```

---

## 4. Operational Grants

The following permissions ensure proper PostgREST RPC dispatch:

```sql
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(integer, text) TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role, authenticator;
```
