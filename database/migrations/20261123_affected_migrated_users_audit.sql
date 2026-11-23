-- ============================================================================
-- Audit & Recovery Reference: 1,946 Migrated Accounts With 61-Char Placeholder Hash
-- Date: 2026-11-23
-- ============================================================================
-- ROOT CAUSE:
--   During the project transfer from iwoytmcxmbhmmbrbpzvf -> rmnudqejyrrklltodiaf,
--   scripts/database/migrate.js imported users from source_auth_users.json (which
--   did not contain encrypted_password) and inserted a fake 61-character string
--   for 1,946 real customer accounts. Standard bcrypt hashes are strictly 60 chars.
--
-- BEFORE ANY WRITE:
--   Export a backup of auth.users (id, email, encrypted_password, updated_at)
--   using Supabase Dashboard -> Database -> Backups or pg_dump.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. READ-ONLY AUDIT: Count & inspect affected accounts (no hashes printed)
-- ----------------------------------------------------------------------------
SELECT
  COUNT(*) AS affected_users_count,
  MIN(created_at) AS earliest_account,
  MAX(created_at) AS latest_account
FROM auth.users
WHERE length(encrypted_password) = 61;

-- List affected user IDs and emails for review (for controlled reset campaign):
SELECT id, email, created_at, last_sign_in_at
FROM auth.users
WHERE length(encrypted_password) = 61
ORDER BY created_at DESC;

-- ----------------------------------------------------------------------------
-- 2. OPTION A (ONLY IF OLD PROJECT iwoytmcxmbhmmbrbpzvf POSTGRES IS STILL ACCESSIBLE)
-- ----------------------------------------------------------------------------
-- Step A1 (run on OLD project iwoytmcxmbhmmbrbpzvf Postgres):
--   \copy (SELECT id, encrypted_password FROM auth.users WHERE length(encrypted_password) = 60) TO 'old_hashes.csv' CSV HEADER;
--
-- Step A2 (run on NEW project rmnudqejyrrklltodiaf Postgres inside a transaction):
--   BEGIN;
--   CREATE TEMP TABLE _old_password_hashes (id uuid PRIMARY KEY, encrypted_password text NOT NULL);
--   -- Load old_hashes.csv into _old_password_hashes
--   -- Dry-run count check (must match <= 1946):
--   SELECT COUNT(*) FROM auth.users u
--   JOIN _old_password_hashes o ON o.id = u.id
--   WHERE length(u.encrypted_password) = 61 AND length(o.encrypted_password) = 60;
--
--   UPDATE auth.users u
--   SET encrypted_password = o.encrypted_password,
--       updated_at = now()
--   FROM _old_password_hashes o
--   WHERE u.id = o.id
--     AND length(u.encrypted_password) = 61
--     AND length(o.encrypted_password) = 60;
--   COMMIT;
--
-- Rollback for Option A: restore from the pre-migration backup snapshot of auth.users.
