const { Client } = require('../../arcadefx/backend/node_modules/pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres', 
  ssl: { rejectUnauthorized: false } 
});

async function createAnalyticsRpc() {
  await client.connect();

  const sql = `
    CREATE OR REPLACE FUNCTION public.get_admin_dashboard_analytics(
      p_days integer DEFAULT 30,
      p_timezone text DEFAULT 'Africa/Nairobi'
    )
    RETURNS json
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $$
    DECLARE
      v_now timestamp with time zone := now();
      v_tz text := COALESCE(p_timezone, 'Africa/Nairobi');
      v_today_start timestamp with time zone;
      v_week_start timestamp with time zone;
      v_total_users integer;
      v_active_this_week integer;
      v_new_this_week integer;
      v_new_today integer;
      v_total_revenue numeric;
      v_active_subscriptions integer;
      v_pending_payments integer;
      v_pending_kyc integer;
      v_trend_series json;
      v_result json;
    BEGIN
      -- Calculate date boundaries using business timezone
      v_today_start := date_trunc('day', v_now AT TIME ZONE v_tz) AT TIME ZONE v_tz;
      v_week_start := v_now - interval '7 days';

      -- Top Metric Cards (Exact DB Aggregations)
      SELECT count(*) INTO v_total_users FROM public.profiles;
      SELECT count(*) INTO v_active_this_week FROM public.profiles WHERE created_at >= v_week_start;
      SELECT count(*) INTO v_new_this_week FROM public.profiles WHERE created_at >= v_week_start;
      SELECT count(*) INTO v_new_today FROM public.profiles WHERE created_at >= v_today_start;
      SELECT COALESCE(sum(amount), 0) INTO v_total_revenue FROM public.payments WHERE status = 'succeeded';
      SELECT count(*) INTO v_active_subscriptions FROM public.subscriptions WHERE status = 'active';
      SELECT count(*) INTO v_pending_payments FROM public.payments WHERE status = 'pending';
      SELECT count(*) INTO v_pending_kyc FROM public.kyc_verifications WHERE status IN ('Pending', 'PENDING');

      -- Time-series aggregation
      IF p_days = 1 THEN
        -- 24 hourly buckets
        WITH hourly_series AS (
          SELECT generate_series(
            date_trunc('hour', v_now - interval '23 hours'),
            date_trunc('hour', v_now),
            interval '1 hour'
          ) as bucket_hour
        ),
        user_counts AS (
          SELECT date_trunc('hour', created_at) as bucket_hour, count(*) as user_count
          FROM public.profiles
          WHERE created_at >= (v_now - interval '24 hours')
          GROUP BY 1
        ),
        rev_counts AS (
          SELECT date_trunc('hour', created_at::timestamptz) as bucket_hour, COALESCE(sum(amount), 0) as rev_amount
          FROM public.payments
          WHERE (created_at::timestamptz) >= (v_now - interval '24 hours') AND (status = 'succeeded' OR status IS NULL)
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
        -- Daily buckets for 7, 14, 30, 90, 365 days
        WITH daily_series AS (
          SELECT generate_series(
            date_trunc('day', (v_now - (p_days || ' days')::interval) AT TIME ZONE v_tz),
            date_trunc('day', v_now AT TIME ZONE v_tz),
            interval '1 day'
          ) as bucket_date
        ),
        user_counts AS (
          SELECT date_trunc('day', created_at AT TIME ZONE v_tz) as bucket_date, count(*) as user_count
          FROM public.profiles
          WHERE created_at >= (v_now - (p_days || ' days')::interval)
          GROUP BY 1
        ),
        rev_counts AS (
          SELECT date_trunc('day', (created_at::timestamptz) AT TIME ZONE v_tz) as bucket_date, COALESCE(sum(amount), 0) as rev_amount
          FROM public.payments
          WHERE (created_at::timestamptz) >= (v_now - (p_days || ' days')::interval) AND (status = 'succeeded' OR status IS NULL)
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

      v_result := json_build_object(
        'total_users', v_total_users,
        'active_this_week', v_active_this_week,
        'new_this_week', v_new_this_week,
        'new_today', v_new_today,
        'total_revenue', v_total_revenue,
        'active_subscriptions', v_active_subscriptions,
        'pending_payments', v_pending_payments,
        'pending_kyc', v_pending_kyc,
        'days', p_days,
        'timezone', v_tz,
        'sync_time', to_char(v_now AT TIME ZONE v_tz, 'HH24:MI:SS'),
        'trend', COALESCE(v_trend_series, '[]'::json)
      );

      RETURN v_result;
    END;
    $$;

    GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(integer, text) TO authenticated, anon;
  `;

  await client.query(sql);
  console.log('Created get_admin_dashboard_analytics RPC function successfully.');

  // Test calls for 1, 7, 14, 30 days
  for (const days of [1, 7, 14, 30]) {
    const testRes = await client.query("SELECT public.get_admin_dashboard_analytics($1);", [days]);
    const data = testRes.rows[0].get_admin_dashboard_analytics;
    console.log(`[SUCCESS] Aggregated ${days}D:`, {
      total_users: data.total_users,
      active_this_week: data.active_this_week,
      new_this_week: data.new_this_week,
      new_today: data.new_today,
      total_revenue: data.total_revenue,
      active_subscriptions: data.active_subscriptions,
      trend_points: data.trend.length
    });
  }

  await client.end();
}

createAnalyticsRpc().catch(console.error);
