-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 00: Pre-Migration Health Checks & Existing Schema Diagnostic
-- Execution Order: 00
-- Safety: 100% READ-ONLY / Non-destructive / Idempotent
-- Objective: Verify destination Supabase environment, inspect existing ArcadeFX
--            tables, and confirm safety before creating any objects.
-- Target Supabase Project: rmnudqejyrrklltodiaf (ArcadeFX)
-- =============================================================================

-- 1. Destination PostgreSQL & Supabase Environment Check
SELECT 
    current_database() AS connected_database,
    current_user AS connected_user,
    version() AS postgres_version;

-- 2. Check installed extensions
SELECT 
    extname AS extension_name, 
    extversion AS installed_version
FROM pg_extension
WHERE extname IN ('uuid-ossp', 'pgcrypto', 'citext', 'pg_stat_statements');

-- 3. Diagnostic: Audit Existing ArcadeFX Tables in 'public' Schema
-- Confirms that ArcadeFX's existing tables are intact and identifies any shared tables.
SELECT 
    table_name,
    (SELECT count(*) FROM information_schema.columns c WHERE c.table_schema = 'public' AND c.table_name = t.table_name) AS column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
ORDER BY table_name ASC;

-- 4. Check whether public.subscriptions or public.users exist in destination
SELECT 
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscriptions') AS has_subscriptions,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') AS has_users,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') AS has_profiles,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'payments') AS has_payments;

-- 5. Inspect existing storage buckets
SELECT 
    id, 
    name, 
    public, 
    created_at 
FROM storage.buckets 
ORDER BY name ASC;

-- 6. Check existing Row Level Security (RLS) policies
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    permissive, 
    roles, 
    cmd 
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Diagnostic check complete. Review output before proceeding to 01_extensions_and_types.sql.
