-- ============================================================================
-- Migration: Backfill Missing public.profiles Rows for auth.users
-- Date: 2026-11-23
-- ============================================================================
-- Audit finding: 123 auth.users rows (17 real customers + 106 test accounts)
-- currently have no matching row in public.profiles.
--
-- IMPORTANT: Run Step 1 (dry-run SELECT) first and confirm expected row count
-- before running Step 2 inside a transaction.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. DRY-RUN PREVIEW (READ-ONLY)
-- ----------------------------------------------------------------------------
SELECT
  COUNT(*) AS total_missing_profiles,
  COUNT(*) FILTER (
    WHERE lower(u.email) NOT LIKE '%@alphacoach.io'
      AND lower(u.email) NOT LIKE '%@metacoach.io'
      AND lower(u.email) NOT LIKE '%@alphacoach.test'
      AND lower(u.email) NOT LIKE '%@arcadefx.live'
  ) AS real_customer_missing_profiles
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- ----------------------------------------------------------------------------
-- 2. BACKFILL (TRANSACTIONAL — run after reviewing Step 1 count)
-- ----------------------------------------------------------------------------
-- Expected row count: 123 rows (17 real customers + 106 test accounts).
--
-- BEGIN;
--
-- INSERT INTO public.profiles (
--   id,
--   email,
--   first_name,
--   last_name,
--   role,
--   status,
--   created_at,
--   updated_at
-- )
-- SELECT
--   u.id,
--   u.email,
--   COALESCE(NULLIF(u.raw_user_meta_data->>'first_name', ''), 'Trader'),
--   COALESCE(NULLIF(u.raw_user_meta_data->>'last_name', ''), 'Member'),
--   COALESCE(NULLIF(u.raw_user_meta_data->>'role', ''), 'trader'),
--   'active',
--   COALESCE(u.created_at, now()),
--   now()
-- FROM auth.users u
-- LEFT JOIN public.profiles p ON p.id = u.id
-- WHERE p.id IS NULL
-- ON CONFLICT (id) DO NOTHING;
--
-- -- Verify 0 missing profiles remain:
-- SELECT COUNT(*) AS remaining_missing
-- FROM auth.users u
-- LEFT JOIN public.profiles p ON p.id = u.id
-- WHERE p.id IS NULL;
--
-- COMMIT;

-- ----------------------------------------------------------------------------
-- 3. ROLLBACK (if needed — removes only rows created by this backfill)
-- ----------------------------------------------------------------------------
-- Record the timestamp before running Step 2 as '<BACKFILL_START_ISO>', then:
-- DELETE FROM public.profiles
-- WHERE updated_at >= '<BACKFILL_START_ISO>'::timestamptz
--   AND first_name = 'Trader'
--   AND last_name = 'Member';
