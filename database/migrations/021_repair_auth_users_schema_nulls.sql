-- =========================================================================
-- BM FOREX HUB / ARCADEFX MIGRATION 021: REPAIR AUTH.USERS SCHEMA NULLS & RLS RECURSION
-- Authoritative Production Hotfix for Incident: "Database error querying schema"
-- =========================================================================

-- 1. Sanitize all string and token columns in auth.users to eliminate Go database/sql scanner NULL errors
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

-- 2. Update is_admin() function to prevent circular RLS recursion on public.profiles
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  -- Fast check from JWT token claim without DB query
  IF (auth.jwt() -> 'user_metadata' ->> 'role') IN ('admin', 'superadmin') THEN
    RETURN true;
  END IF;

  -- Fast check for permanent admin emails from JWT
  IF lower(COALESCE(auth.jwt() ->> 'email', '')) IN (
    'info@admin.bmforexhub.exchange',
    'gackstoneb@gmail.com',
    'bonfacewana3072@gmail.com',
    'langatgift6@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  -- Direct check on auth.users (RLS-free table, eliminates recursion on public.profiles)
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

-- 3. Ensure RPC execution permissions and schema usage
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(integer, text) TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role, authenticator;
