-- =============================================================================
-- Migration 022: Admin Dashboard RLS Policies, Analytics RPCs & Realtime Sync
-- Target Project: rmnudqejyrrklltodiaf (BM Forex Hub Production)
-- Safety: 100% Idempotent (CREATE OR REPLACE / DROP POLICY IF EXISTS)
-- Security: Row Level Security (RLS) remains strictly ENABLED on all tables.
--           Grants full SELECT/INSERT/UPDATE/DELETE exclusively to verified
--           administrators satisfying public.is_admin().
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Non-Recursive Administrator Verification Helper: public.is_admin()
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  -- Require an authenticated session (reject anonymous callers)
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  -- Check 1: Direct role check in public.profiles (bypasses RLS via SECURITY DEFINER)
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND lower(COALESCE(role, '')) IN ('admin', 'superadmin', 'super_admin')
      AND lower(COALESCE(status, 'active')) <> 'suspended'
  ) THEN
    RETURN true;
  END IF;

  -- Check 2: Direct check on auth.users metadata and permanent superadmin emails
  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
      AND (
        lower(COALESCE(raw_user_meta_data->>'role', '')) IN ('admin', 'superadmin', 'super_admin')
        OR lower(COALESCE(email, '')) IN (
          'info@admin.bmforexhub.exchange',
          'gackstoneb@gmail.com',
          'bonfacewana3072@gmail.com',
          'langatgift6@gmail.com'
        )
      )
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon, service_role;

-- Keep alias public.is_admin_user() synchronized with public.is_admin()
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT (auth.role() = 'service_role') OR public.is_admin();
$$;

GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated, anon, service_role;

-- -----------------------------------------------------------------------------
-- 2. Admin RLS Policies Across All Admin-Managed Tables
--    (Keeps RLS enabled; grants full CRUD to authenticated users where is_admin() = true)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
  admin_tables text[] := ARRAY[
    'profiles',
    'users',
    'subscriptions',
    'user_subscriptions',
    'payments',
    'kyc_verifications',
    'kyc_webhook_logs',
    'kyc_audit_logs',
    'elite_circle_enrollments',
    'copy_traders',
    'copy_trader_audit_logs',
    'market_overview_announcements',
    'market_overview',
    'educational_articles',
    'articles',
    'featured_videos',
    'videos',
    'promotions',
    'featured_signals',
    'announcements',
    'live_classes',
    'ai_knowledge',
    'ai_conversations',
    'ai_settings',
    'admin_audit_logs',
    'audit_logs',
    'indicator_plans',
    'indicator_subscriptions',
    'indicator_entitlements',
    'indicator_access_log',
    'indicator_admin_log',
    'email_queue',
    'email_history',
    'email_drafts',
    'email_logs',
    'contact_inquiries',
    'contact_export_logs',
    'trading_accounts',
    'reconstructed_positions'
  ];
BEGIN
  FOREACH tbl IN ARRAY admin_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_admin_all', tbl);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());',
        tbl || '_admin_all',
        tbl
      );
    END IF;
  END LOOP;
END $$;

-- Ensure public read policy exists on market_overview_announcements for published banners
DO $$
BEGIN
  IF to_regclass('public.market_overview_announcements') IS NOT NULL THEN
    DROP POLICY IF EXISTS market_overview_announcements_public_read ON public.market_overview_announcements;
    CREATE POLICY market_overview_announcements_public_read
      ON public.market_overview_announcements
      FOR SELECT
      TO anon, authenticated
      USING (lower(COALESCE(status, 'published')) IN ('published', 'active'));
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. Authoritative Dashboard Analytics RPC: public.get_admin_dashboard_analytics
--    Computes all KPI counts, revenue sums (KES & USD), and trend series in Postgres.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_analytics(
  p_days integer DEFAULT 30,
  p_timezone text DEFAULT 'Africa/Nairobi'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_now timestamptz := now();
  v_tz text := COALESCE(NULLIF(trim(p_timezone), ''), 'Africa/Nairobi');
  v_today_start timestamptz;
  v_week_start timestamptz;
  v_total_users integer := 0;
  v_active_users integer := 0;
  v_suspended_users integer := 0;
  v_active_this_week integer := 0;
  v_new_this_week integer := 0;
  v_new_today integer := 0;
  v_total_revenue_kes numeric := 0;
  v_total_revenue_usd numeric := 0;
  v_succeeded_payments integer := 0;
  v_pending_payments integer := 0;
  v_failed_payments integer := 0;
  v_total_payments integer := 0;
  v_active_subscriptions integer := 0;
  v_expired_subscriptions integer := 0;
  v_canceled_subscriptions integer := 0;
  v_total_subscriptions integer := 0;
  v_pending_kyc integer := 0;
  v_in_review_kyc integer := 0;
  v_approved_kyc integer := 0;
  v_total_kyc integer := 0;
  v_trend_series json;
BEGIN
  -- Calculate date boundaries in business timezone
  v_today_start := date_trunc('day', v_now AT TIME ZONE v_tz) AT TIME ZONE v_tz;
  v_week_start := v_now - interval '7 days';

  -- 1. User / Profile Aggregations
  SELECT
    count(*),
    count(*) FILTER (WHERE lower(COALESCE(status, 'active')) = 'active'),
    count(*) FILTER (WHERE lower(COALESCE(status, 'active')) = 'suspended'),
    count(*) FILTER (WHERE created_at >= v_week_start),
    count(*) FILTER (WHERE created_at >= v_week_start),
    count(*) FILTER (WHERE created_at >= v_today_start)
  INTO
    v_total_users,
    v_active_users,
    v_suspended_users,
    v_active_this_week,
    v_new_this_week,
    v_new_today
  FROM public.profiles;

  -- 2. Payment & Revenue Aggregations
  SELECT
    count(*),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) IN ('succeeded', 'completed')),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) = 'pending'),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) = 'failed'),
    COALESCE(sum(COALESCE(NULLIF(amount_kes, 0), amount, 0)) FILTER (WHERE lower(COALESCE(status, '')) IN ('succeeded', 'completed')), 0),
    COALESCE(sum(COALESCE(NULLIF(amount_usd, 0), ROUND((COALESCE(NULLIF(amount_kes, 0), amount, 0) / 130.0)::numeric, 2))) FILTER (WHERE lower(COALESCE(status, '')) IN ('succeeded', 'completed')), 0)
  INTO
    v_total_payments,
    v_succeeded_payments,
    v_pending_payments,
    v_failed_payments,
    v_total_revenue_kes,
    v_total_revenue_usd
  FROM public.payments;

  -- 3. Subscription Aggregations
  SELECT
    count(*),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) = 'active'),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) = 'expired'),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) IN ('canceled', 'cancelled'))
  INTO
    v_total_subscriptions,
    v_active_subscriptions,
    v_expired_subscriptions,
    v_canceled_subscriptions
  FROM public.subscriptions;

  -- 4. KYC Verification Aggregations
  SELECT
    count(*),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) = 'pending'),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) IN ('pending', 'in review', 'in progress', 'resubmitted')),
    count(*) FILTER (WHERE lower(COALESCE(status, '')) = 'approved')
  INTO
    v_total_kyc,
    v_pending_kyc,
    v_in_review_kyc,
    v_approved_kyc
  FROM public.kyc_verifications;

  -- 5. Time-series aggregation for User Growth & Revenue Spline Chart
  IF p_days = 1 THEN
    WITH hourly_series AS (
      SELECT generate_series(
        date_trunc('hour', v_now - interval '23 hours'),
        date_trunc('hour', v_now),
        interval '1 hour'
      ) AS bucket_hour
    ),
    user_counts AS (
      SELECT date_trunc('hour', created_at) AS bucket_hour, count(*) AS user_count
      FROM public.profiles
      WHERE created_at >= (v_now - interval '24 hours')
      GROUP BY 1
    ),
    rev_counts AS (
      SELECT date_trunc('hour', created_at::timestamptz) AS bucket_hour,
             COALESCE(sum(COALESCE(NULLIF(amount_kes, 0), amount, 0)), 0) AS rev_amount
      FROM public.payments
      WHERE (created_at::timestamptz) >= (v_now - interval '24 hours')
        AND lower(COALESCE(status, 'succeeded')) IN ('succeeded', 'completed')
      GROUP BY 1
    )
    SELECT json_agg(json_build_object(
      'date', to_char(s.bucket_hour AT TIME ZONE v_tz, 'YYYY-MM-DD HH24:00'),
      'label', to_char(s.bucket_hour AT TIME ZONE v_tz, 'HH24:MI'),
      'full_date', to_char(s.bucket_hour AT TIME ZONE v_tz, 'Dy, DD Mon HH24:MI'),
      'users', COALESCE(u.user_count, 0),
      'revenue', COALESCE(r.rev_amount, 0)
    ))
    INTO v_trend_series
    FROM hourly_series s
    LEFT JOIN user_counts u ON s.bucket_hour = u.bucket_hour
    LEFT JOIN rev_counts r ON s.bucket_hour = r.bucket_hour;
  ELSE
    WITH daily_series AS (
      SELECT generate_series(
        date_trunc('day', (v_now - ((GREATEST(p_days, 1) - 1) || ' days')::interval) AT TIME ZONE v_tz),
        date_trunc('day', v_now AT TIME ZONE v_tz),
        interval '1 day'
      ) AS bucket_date
    ),
    user_counts AS (
      SELECT date_trunc('day', created_at AT TIME ZONE v_tz) AS bucket_date, count(*) AS user_count
      FROM public.profiles
      WHERE created_at >= (v_now - (GREATEST(p_days, 1) || ' days')::interval)
      GROUP BY 1
    ),
    rev_counts AS (
      SELECT date_trunc('day', (created_at::timestamptz) AT TIME ZONE v_tz) AS bucket_date,
             COALESCE(sum(COALESCE(NULLIF(amount_kes, 0), amount, 0)), 0) AS rev_amount
      FROM public.payments
      WHERE (created_at::timestamptz) >= (v_now - (GREATEST(p_days, 1) || ' days')::interval)
        AND lower(COALESCE(status, 'succeeded')) IN ('succeeded', 'completed')
      GROUP BY 1
    )
    SELECT json_agg(json_build_object(
      'date', to_char(s.bucket_date, 'YYYY-MM-DD'),
      'label', to_char(s.bucket_date, 'DD Mon'),
      'full_date', to_char(s.bucket_date, 'Dy, DD Mon YYYY'),
      'users', COALESCE(u.user_count, 0),
      'revenue', COALESCE(r.rev_amount, 0)
    ))
    INTO v_trend_series
    FROM daily_series s
    LEFT JOIN user_counts u ON s.bucket_date = u.bucket_date
    LEFT JOIN rev_counts r ON s.bucket_date = r.bucket_date;
  END IF;

  RETURN json_build_object(
    'total_users', v_total_users,
    'active_users', v_active_users,
    'suspended_users', v_suspended_users,
    'active_this_week', v_active_this_week,
    'new_this_week', v_new_this_week,
    'new_today', v_new_today,
    'total_revenue', v_total_revenue_kes,
    'total_revenue_kes', v_total_revenue_kes,
    'total_revenue_usd', v_total_revenue_usd,
    'succeeded_payments', v_succeeded_payments,
    'pending_payments', v_pending_payments,
    'failed_payments', v_failed_payments,
    'total_payments', v_total_payments,
    'active_subscriptions', v_active_subscriptions,
    'expired_subscriptions', v_expired_subscriptions,
    'canceled_subscriptions', v_canceled_subscriptions,
    'total_subscriptions', v_total_subscriptions,
    'pending_kyc', v_pending_kyc,
    'in_review_kyc', v_in_review_kyc,
    'approved_kyc', v_approved_kyc,
    'total_kyc', v_total_kyc,
    'days', p_days,
    'timezone', v_tz,
    'sync_time', to_char(v_now AT TIME ZONE v_tz, 'HH24:MI:SS'),
    'trend', COALESCE(v_trend_series, '[]'::json)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(integer, text) TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 4. Enable Supabase Realtime on Core Admin Dashboard Tables
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  rt_tbl text;
  rt_tables text[] := ARRAY[
    'profiles',
    'payments',
    'subscriptions',
    'kyc_verifications',
    'elite_circle_enrollments',
    'copy_traders',
    'announcements',
    'market_overview_announcements',
    'featured_signals',
    'promotions',
    'live_classes',
    'admin_audit_logs'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH rt_tbl IN ARRAY rt_tables LOOP
      IF to_regclass('public.' || rt_tbl) IS NOT NULL THEN
        IF NOT EXISTS (
          SELECT 1 FROM pg_publication_tables
          WHERE pubname = 'supabase_realtime'
            AND schemaname = 'public'
            AND tablename = rt_tbl
        ) THEN
          EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_tbl);
        END IF;
      END IF;
    END LOOP;
  END IF;
END $$;
