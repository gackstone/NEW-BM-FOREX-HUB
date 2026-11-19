-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 04: Database Functions, Stored Procedures & RPCs
-- Execution Order: 04
-- Dependencies: 02_tables_and_sequences.sql
-- Safety: IDEMPOTENT (CREATE OR REPLACE FUNCTION)
-- Security: SECURITY DEFINER with fixed search_path to prevent privilege escalation
-- =============================================================================

-- =============================================================================
-- 1. Automatic Timestamp Handler
-- =============================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

-- =============================================================================
-- 2. Crash-Proof User Registration Hook (Supabase Auth -> public.profiles)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert into public.profiles
  INSERT INTO public.profiles (
    id,
    first_name,
    last_name,
    email,
    username,
    country_code,
    phone,
    phone_number,
    role,
    status,
    trial_started_at,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'country_code', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone_number', ''),
    'user',
    'active',
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    email = EXCLUDED.email,
    updated_at = NOW();

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Catch block prevents any metadata error from aborting the auth signup transaction
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

-- =============================================================================
-- 3. Administrative Role Verification Helper
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN AS $$
DECLARE
    v_role TEXT;
BEGIN
    -- Check if executing via service_role key
    IF (auth.role() = 'service_role') THEN
        RETURN TRUE;
    END IF;

    -- Check if authenticated user has role = 'admin' in public.profiles or public.users
    SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();
    IF (v_role = 'admin') THEN
        RETURN TRUE;
    END IF;

    SELECT role INTO v_role FROM public.users WHERE id = auth.uid()::text;
    IF (v_role = 'admin') THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth;

-- =============================================================================
-- 4. RPC: Admin Grant / Extend User Subscription
-- =============================================================================
CREATE OR REPLACE FUNCTION public.grant_user_subscription(
    p_user_email TEXT,
    p_plan_key TEXT,
    p_duration_days INT DEFAULT 30,
    p_granted_by TEXT DEFAULT 'admin',
    p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_user_id TEXT;
    v_plan_name TEXT;
    v_now TIMESTAMPTZ := NOW();
    v_period_end TIMESTAMPTZ;
BEGIN
    -- Only admins or service_role can execute this RPC
    IF NOT public.is_admin_user() THEN
        RAISE EXCEPTION 'Access denied. Administrator privileges required.';
    END IF;

    -- Resolve user_id from profiles or auth.users
    SELECT id::text INTO v_user_id FROM public.profiles WHERE lower(email) = lower(p_user_email) LIMIT 1;
    IF v_user_id IS NULL THEN
        SELECT id::text INTO v_user_id FROM auth.users WHERE lower(email) = lower(p_user_email) LIMIT 1;
    END IF;

    IF v_user_id IS NULL THEN
        v_user_id := p_user_email;
    END IF;

    -- Calculate expiry
    IF p_duration_days >= 3650 THEN
        v_period_end := v_now + INTERVAL '100 years'; -- Lifetime
    ELSE
        v_period_end := v_now + (p_duration_days || ' days')::INTERVAL;
    END IF;

    -- Plan name resolution
    v_plan_name := CASE p_plan_key
        WHEN 'starter' THEN 'Starter Bot License'
        WHEN 'pro' THEN 'Pro Bot License'
        WHEN 'institutional' THEN 'Institutional Fleet License'
        WHEN 'copytrading' THEN 'Automated Copy Trading'
        WHEN 'grid_monthly' THEN 'BM Grid Trading Signals (Monthly)'
        WHEN 'grid_lifetime' THEN 'BM Grid Trading Signals (Lifetime)'
        WHEN 'indicator_quantum_edge' THEN 'BM Quantum Edge Suite'
        WHEN 'classes_online' THEN 'Intensive Forex Mastery (Online)'
        WHEN 'classes_physical' THEN 'Elite Trading Residency (Physical)'
        ELSE initcap(replace(p_plan_key, '_', ' '))
    END;

    -- Insert or update subscription
    INSERT INTO public.subscriptions (
        user_id,
        customer_email,
        plan_id,
        plan_key,
        plan_name,
        status,
        current_period_start,
        current_period_end,
        granted_by,
        notes,
        created_at,
        updated_at
    ) VALUES (
        v_user_id,
        p_user_email,
        p_plan_key,
        p_plan_key,
        v_plan_name,
        'active',
        v_now,
        v_period_end,
        p_granted_by,
        p_notes,
        v_now,
        v_now
    );

    RETURN jsonb_build_object(
        'success', true,
        'user_id', v_user_id,
        'email', p_user_email,
        'plan_key', p_plan_key,
        'current_period_end', v_period_end
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth;
