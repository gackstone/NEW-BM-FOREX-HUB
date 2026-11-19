-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 08: Permissions, Roles & Grants Configuration
-- Execution Order: 08
-- Dependencies: 06_rls_and_policies.sql, 07_storage_buckets_and_policies.sql
-- Safety: IDEMPOTENT (GRANT statements)
-- Objective: Ensure that PostgREST API roles (anon, authenticated, service_role)
--            have precisely tuned schema and table permissions.
-- =============================================================================

-- =============================================================================
-- 1. Schema Usage Grants
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;

-- =============================================================================
-- 2. Public / Anonymous Access Grants (Read-Only on Catalog & Content)
-- =============================================================================
GRANT SELECT ON public.crypto_asset_config TO anon, authenticated;
GRANT SELECT ON public.crypto_network_config TO anon, authenticated;
GRANT SELECT ON public.indicator_plans TO anon, authenticated;
GRANT SELECT ON public.live_classes TO anon, authenticated;
GRANT SELECT ON public.market_overview TO anon, authenticated;
GRANT SELECT ON public.articles TO anon, authenticated;
GRANT SELECT ON public.videos TO anon, authenticated;
GRANT SELECT ON public.promotions TO anon, authenticated;
GRANT SELECT ON public.featured_signals TO anon, authenticated;
GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT SELECT ON public.market_categories TO anon, authenticated;
GRANT SELECT ON public.market_posts TO anon, authenticated;
GRANT SELECT ON public.market_alerts TO anon, authenticated;
GRANT SELECT ON public.trading_alerts TO anon, authenticated;
GRANT SELECT ON public.market_documents TO anon, authenticated;
GRANT SELECT ON public.market_links TO anon, authenticated;
GRANT SELECT ON public.market_videos TO anon, authenticated;
GRANT SELECT ON public.ai_knowledge TO anon, authenticated;

-- =============================================================================
-- 3. Authenticated User Grants (RLS Enforced at Row-Level)
-- =============================================================================
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT, INSERT ON public.crypto_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.crypto_wallets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.copy_traders TO authenticated;
GRANT SELECT, INSERT ON public.elite_circle_enrollments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.indicator_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.indicator_entitlements TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.kyc_verifications TO authenticated;
GRANT SELECT, INSERT ON public.ai_conversations TO authenticated;

-- =============================================================================
-- 4. Service Role Privileged Grants (Backend / Admin Ops)
-- =============================================================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

-- =============================================================================
-- 5. Sequence Usage for Authenticated / Anon
-- =============================================================================
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.market_categories_id_seq TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.market_posts_id_seq TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.market_alerts_id_seq TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.trading_alerts_id_seq TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.market_documents_id_seq TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.market_links_id_seq TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.market_videos_id_seq TO anon, authenticated;

-- =============================================================================
-- 6. RPC Function Execution Grants
-- =============================================================================
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.grant_user_subscription(TEXT, TEXT, INT, TEXT, TEXT) TO authenticated, service_role;
