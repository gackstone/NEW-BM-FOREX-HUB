-- =============================================================================
-- Migration 018: Data Integrity Verification Views
-- =============================================================================
CREATE OR REPLACE VIEW public.view_migration_health AS
SELECT 
  (SELECT count(*) FROM auth.users) AS auth_users_count,
  (SELECT count(*) FROM public.profiles) AS profiles_count,
  (SELECT count(*) FROM public.users) AS users_count,
  (SELECT count(*) FROM public.subscriptions) AS subscriptions_count,
  (SELECT count(*) FROM public.payments) AS payments_count,
  (SELECT count(*) FROM public.kyc_verifications) AS kyc_verifications_count,
  (SELECT count(*) FROM public.announcements) AS announcements_count;
