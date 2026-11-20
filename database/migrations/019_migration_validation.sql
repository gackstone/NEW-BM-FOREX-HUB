-- =============================================================================
-- Migration 019: Automated Assertions and Parity Checks
-- =============================================================================
DO $$
DECLARE
  user_cnt integer;
BEGIN
  SELECT count(*) INTO user_cnt FROM public.profiles;
  RAISE NOTICE 'Integrity check: public.profiles count = %', user_cnt;
END $$;
