-- ============================================================================
-- BM Forex Hub — Administrator Account Seed & Role Synchronization
-- File: database/migrations/023_ensure_bonface_admin_seed.sql
--
-- Target Admin:
--   Email    : bonfacewana3072@gmail.com
--   Password : Muyuka@254
--   Username : bmforex
--   Role     : admin
--
-- Instructions:
--   You can run `node scripts/ensure-admin.mjs` OR paste this SQL into the
--   Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- ============================================================================

BEGIN;

-- Ensure pgcrypto is available for bcrypt password hashing in auth.users
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_email    CONSTANT text := 'bonfacewana3072@gmail.com';
  v_password CONSTANT text := 'Muyuka@254';
  v_username CONSTANT text := 'bmforex';
  v_user_id  uuid;
BEGIN
  -- 1. Check if the user already exists in auth.users
  SELECT id
    INTO v_user_id
    FROM auth.users
   WHERE lower(trim(email)) = v_email
   ORDER BY created_at ASC
   LIMIT 1;

  IF v_user_id IS NULL THEN
    -- If missing from auth.users, check if a profile UUID already exists so we reuse it
    SELECT id
      INTO v_user_id
      FROM public.profiles
     WHERE lower(trim(email)) = v_email
     ORDER BY created_at ASC
     LIMIT 1;

    IF v_user_id IS NULL THEN
      v_user_id := gen_random_uuid();
    END IF;

    -- Insert confirmed user into auth.users
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', 'admin', 'roles', jsonb_build_array('admin', 'super_admin')),
      jsonb_build_object('email', v_email, 'username', v_username, 'first_name', 'BONFACE', 'last_name', 'MASETE', 'role', 'admin', 'super_admin', true, 'status', 'active', 'email_verified', true),
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    -- Ensure email identity exists in auth.identities
    INSERT INTO auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      v_user_id,
      v_user_id::text,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
      'email',
      now(),
      now(),
      now()
    )
    ON CONFLICT DO NOTHING;

  ELSE
    -- User already exists in auth.users: set password to Muyuka@254 and confirm email
    UPDATE auth.users
       SET encrypted_password = crypt(v_password, gen_salt('bf')),
           email_confirmed_at = COALESCE(email_confirmed_at, now()),
           raw_app_meta_data  = COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin', 'roles', jsonb_build_array('admin', 'super_admin')),
           raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('email', v_email, 'role', 'admin', 'super_admin', true, 'status', 'active', 'email_verified', true),
           updated_at         = now()
     WHERE id = v_user_id;
  END IF;

  -- 2. Remove any duplicate public.profiles rows for this email that don't match v_user_id
  DELETE FROM public.profiles
   WHERE lower(trim(email)) = v_email
     AND id <> v_user_id;

  -- 3. Upsert the authoritative public.profiles row with role = 'admin' and status = 'active'
  INSERT INTO public.profiles (
    id,
    email,
    username,
    first_name,
    last_name,
    role,
    status,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    v_email,
    v_username,
    'BONFACE',
    'MASETE',
    'admin',
    'active',
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE
    SET email      = EXCLUDED.email,
        username   = COALESCE(NULLIF(public.profiles.username, ''), EXCLUDED.username),
        first_name = COALESCE(NULLIF(public.profiles.first_name, ''), EXCLUDED.first_name),
        last_name  = COALESCE(NULLIF(public.profiles.last_name, ''), EXCLUDED.last_name),
        role       = 'admin',
        status     = 'active',
        updated_at = now();

END $$;

-- ============================================================================
-- Helper RPC: Resolve Email by Username for "Admin email or username" Sign-In
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_email_by_username(p_username text)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT lower(trim(email))
    FROM public.profiles
   WHERE lower(trim(username)) = lower(trim(p_username))
      OR lower(split_part(trim(email), '@', 1)) = lower(trim(p_username))
   ORDER BY CASE WHEN role IN ('admin', 'super_admin') THEN 0 ELSE 1 END,
            created_at ASC
   LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO anon, authenticated, service_role;

-- ============================================================================
-- Helper Function: public.is_admin() for RLS Policies & Login Role Verification
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.profiles p
     WHERE (
             p.id = auth.uid()
             OR (
               coalesce(auth.jwt() ->> 'email', '') <> ''
               AND lower(trim(p.email)) = lower(trim(auth.jwt() ->> 'email'))
             )
           )
       AND lower(coalesce(p.role, '')) IN ('admin', 'super_admin', 'superadmin')
       AND lower(coalesce(p.status, 'active')) <> 'suspended'
       AND lower(coalesce(p.status, 'active')) <> 'deleted'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

COMMIT;
