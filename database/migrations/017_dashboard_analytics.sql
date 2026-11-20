-- =============================================================================
-- Migration 017: Admin Dashboard KPI Analytics Function
-- =============================================================================
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_metrics()
RETURNS json AS $$
DECLARE
  total_users_count integer;
  active_week_count integer;
  new_week_count integer;
  new_today_count integer;
  total_revenue_amount numeric;
  active_subscriptions_count integer;
  result json;
BEGIN
  SELECT count(*) INTO total_users_count FROM public.profiles;
  SELECT count(*) INTO active_week_count FROM public.profiles WHERE created_at >= (now() - interval '7 days');
  SELECT count(*) INTO new_week_count FROM public.profiles WHERE created_at >= (now() - interval '7 days');
  SELECT count(*) INTO new_today_count FROM public.profiles WHERE created_at >= date_trunc('day', now());
  SELECT COALESCE(sum(amount), 0) INTO total_revenue_amount FROM public.payments WHERE status = 'succeeded';
  SELECT count(*) INTO active_subscriptions_count FROM public.subscriptions WHERE status = 'active';

  result := json_build_object(
    'total_users', total_users_count,
    'active_this_week', active_week_count,
    'new_this_week', new_week_count,
    'new_today', new_today_count,
    'total_revenue', total_revenue_amount,
    'active_subscriptions', active_subscriptions_count
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
