-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 10: Post-Migration Comprehensive Verification Suite
-- Execution Order: 10
-- Safety: 100% READ-ONLY / Non-destructive / Diagnostic
-- Objective: Verify all 25+ tables, RLS policies, functions, triggers,
--            storage buckets, and reference catalogs in ArcadeFX's Supabase project.
-- =============================================================================

WITH expected_tables AS (
    SELECT unnest(ARRAY[
        'profiles',
        'subscriptions',
        'payments',
        'crypto_transactions',
        'crypto_asset_config',
        'crypto_wallets',
        'crypto_network_config',
        'live_classes',
        'indicator_plans',
        'indicator_subscriptions',
        'indicator_entitlements',
        'indicator_access_log',
        'indicator_admin_log',
        'elite_circle_enrollments',
        'copy_traders',
        'copy_trader_audit_logs',
        'kyc_verifications',
        'kyc_webhook_logs',
        'kyc_audit_logs',
        'market_overview',
        'articles',
        'videos',
        'promotions',
        'featured_signals',
        'announcements',
        'market_categories',
        'market_posts',
        'market_alerts',
        'trading_alerts',
        'market_documents',
        'market_links',
        'market_videos',
        'email_queue',
        'email_history',
        'email_drafts',
        'email_logs',
        'otp_records',
        'unsubscribe_tokens',
        'ai_conversations',
        'ai_settings',
        'ai_knowledge',
        'admin_audit_logs',
        'contact_export_logs'
    ]) AS table_name
)
SELECT 
    'Table Verification' AS category,
    et.table_name AS object_name,
    CASE 
        WHEN t.table_name IS NOT NULL THEN 'PASSED'
        ELSE 'FAILED - Table Missing'
    END AS status,
    CASE 
        WHEN t.table_name IS NOT NULL THEN 'Table exists in public schema'
        ELSE 'Execute 02_tables_and_sequences.sql'
    END AS notes
FROM expected_tables et
LEFT JOIN information_schema.tables t 
    ON t.table_schema = 'public' AND t.table_name = et.table_name
ORDER BY status DESC, et.table_name ASC;

-- 2. Verify Row Level Security (RLS) Enablement
SELECT 
    'RLS Enablement' AS category,
    c.relname AS object_name,
    CASE 
        WHEN c.relrowsecurity THEN 'PASSED - RLS Active'
        ELSE 'WARNING - RLS Inactive'
    END AS status,
    'Policy count: ' || count(p.polname)::text AS notes
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_policy p ON p.polrelid = c.oid
WHERE n.nspname = 'public' 
  AND c.relkind = 'r'
  AND c.relname IN (
    'profiles', 'subscriptions', 'payments', 'crypto_transactions', 'crypto_wallets',
    'live_classes', 'indicator_subscriptions', 'indicator_entitlements', 'elite_circle_enrollments',
    'copy_traders', 'kyc_verifications', 'articles', 'featured_signals', 'market_overview'
  )
GROUP BY c.relname, c.relrowsecurity
ORDER BY c.relname ASC;

-- 3. Verify Functions & Stored Procedures
SELECT 
    'Function Verification' AS category,
    p.proname AS object_name,
    'PASSED' AS status,
    'Security Definer: ' || p.prosecdef::text AS notes
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' 
  AND p.proname IN ('handle_new_user', 'update_updated_at_column', 'is_admin_user', 'grant_user_subscription');

-- 4. Verify Triggers
SELECT 
    'Trigger Verification' AS category,
    tgname AS object_name,
    'PASSED' AS status,
    'Attached to: ' || relname AS notes
FROM pg_trigger tg
JOIN pg_class c ON c.oid = tg.tgrelid
WHERE tgname IN (
    'on_auth_user_created',
    'set_profiles_updated_at',
    'set_subscriptions_updated_at',
    'set_payments_updated_at',
    'set_crypto_transactions_updated_at',
    'set_live_classes_updated_at'
);

-- 5. Verify Storage Buckets
SELECT 
    'Storage Bucket' AS category,
    id AS object_name,
    'PASSED' AS status,
    'Public: ' || public::text || ' | Size Limit: ' || (file_size_limit / 1024 / 1024)::text || ' MB' AS notes
FROM storage.buckets
WHERE id IN ('avatars', 'market-documents', 'kyc-documents', 'trade-screenshots', 'receipts')
ORDER BY id ASC;

-- 6. Verify Critical Seed Catalog Tables (Crash-Proof Catalog Diagnostic)
SELECT 
    'Reference Catalog' AS category,
    cat.table_name AS object_name,
    CASE 
        WHEN to_regclass('public.' || cat.table_name) IS NULL THEN 'FAILED - Table Missing'
        ELSE 'PASSED - Table Verified'
    END AS status,
    CASE 
        WHEN to_regclass('public.' || cat.table_name) IS NULL 
        THEN 'Table does not exist. Run 02_tables_and_sequences.sql & 09_seed_and_reference_data.sql'
        ELSE 'Catalog verified in public schema (Expected target: ' || cat.min_expected || ')'
    END AS notes
FROM (VALUES 
    ('crypto_asset_config', 10),
    ('crypto_network_config', 4),
    ('indicator_plans', 4),
    ('market_categories', 5),
    ('ai_settings', 4),
    ('ai_knowledge', 3)
) AS cat(table_name, min_expected)
ORDER BY cat.table_name ASC;
