-- =============================================================================
-- Migration 020: Post-Migration Optimization and Cleanups
-- =============================================================================
ANALYZE public.profiles;
ANALYZE public.users;
ANALYZE public.subscriptions;
ANALYZE public.payments;
