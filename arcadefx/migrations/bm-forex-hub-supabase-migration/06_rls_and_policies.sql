-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 06: Row Level Security (RLS) & Tenant Access Policies
-- Execution Order: 06
-- Dependencies: 02_tables_and_sequences.sql
-- Safety: IDEMPOTENT (DROP POLICY IF EXISTS followed by CREATE POLICY)
-- Security: Multi-tenant user isolation (auth.uid() = user_id)
--           Privileged bypass exclusively for trusted service_role backend operations
--           Public read access strictly limited to published educational & signal items
-- =============================================================================

-- =============================================================================
-- 1. Enable RLS On All Migrated Tables
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crypto_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crypto_asset_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crypto_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crypto_network_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicator_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicator_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicator_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicator_access_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicator_admin_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.elite_circle_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_traders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_trader_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_webhook_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_overview ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.featured_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trading_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unsubscribe_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_export_logs ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 2. Profiles Table Policies
-- =============================================================================
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Service role full access on profiles" ON public.profiles;
CREATE POLICY "Service role full access on profiles"
    ON public.profiles FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 3. Subscriptions & Payments Policies
-- =============================================================================
DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can view own subscriptions"
    ON public.subscriptions FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id OR auth.jwt()->>'email' = customer_email);

DROP POLICY IF EXISTS "Service role full access on subscriptions" ON public.subscriptions;
CREATE POLICY "Service role full access on subscriptions"
    ON public.subscriptions FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own payments" ON public.payments;
CREATE POLICY "Users can view own payments"
    ON public.payments FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id OR auth.jwt()->>'email' = customer_email);

DROP POLICY IF EXISTS "Service role full access on payments" ON public.payments;
CREATE POLICY "Service role full access on payments"
    ON public.payments FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 4. Crypto Transactions & Wallets Policies
-- =============================================================================
DROP POLICY IF EXISTS "Users can view own crypto transactions" ON public.crypto_transactions;
CREATE POLICY "Users can view own crypto transactions"
    ON public.crypto_transactions FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Service role full access on crypto_transactions" ON public.crypto_transactions;
CREATE POLICY "Service role full access on crypto_transactions"
    ON public.crypto_transactions FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view active crypto assets" ON public.crypto_asset_config;
CREATE POLICY "Public can view active crypto assets"
    ON public.crypto_asset_config FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Service role full access on crypto_asset_config" ON public.crypto_asset_config;
CREATE POLICY "Service role full access on crypto_asset_config"
    ON public.crypto_asset_config FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own crypto wallets" ON public.crypto_wallets;
CREATE POLICY "Users can view own crypto wallets"
    ON public.crypto_wallets FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Service role full access on crypto_wallets" ON public.crypto_wallets;
CREATE POLICY "Service role full access on crypto_wallets"
    ON public.crypto_wallets FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view active crypto networks" ON public.crypto_network_config;
CREATE POLICY "Public can view active crypto networks"
    ON public.crypto_network_config FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Service role full access on crypto_network_config" ON public.crypto_network_config;
CREATE POLICY "Service role full access on crypto_network_config"
    ON public.crypto_network_config FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 5. Live Classes Policies
-- =============================================================================
DROP POLICY IF EXISTS "Public can view published live classes" ON public.live_classes;
CREATE POLICY "Public can view published live classes"
    ON public.live_classes FOR SELECT
    USING (COALESCE(visibility, 'published') = 'published' OR is_live = TRUE);

DROP POLICY IF EXISTS "Service role full access on live_classes" ON public.live_classes;
CREATE POLICY "Service role full access on live_classes"
    ON public.live_classes FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 6. Indicator Subscriptions & Plans Policies
-- =============================================================================
DROP POLICY IF EXISTS "Public can view indicator plans" ON public.indicator_plans;
CREATE POLICY "Public can view indicator plans"
    ON public.indicator_plans FOR SELECT
    USING (is_active = true);

DROP POLICY IF EXISTS "Users can view own indicator subscriptions" ON public.indicator_subscriptions;
CREATE POLICY "Users can view own indicator subscriptions"
    ON public.indicator_subscriptions FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id OR auth.jwt()->>'email' = user_email);

DROP POLICY IF EXISTS "Users can view own indicator entitlements" ON public.indicator_entitlements;
CREATE POLICY "Users can view own indicator entitlements"
    ON public.indicator_entitlements FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Service role full access on indicator_entitlements" ON public.indicator_entitlements;
CREATE POLICY "Service role full access on indicator_entitlements"
    ON public.indicator_entitlements FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on indicator_subscriptions" ON public.indicator_subscriptions;
CREATE POLICY "Service role full access on indicator_subscriptions"
    ON public.indicator_subscriptions FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on indicator logs" ON public.indicator_access_log;
CREATE POLICY "Service role full access on indicator logs"
    ON public.indicator_access_log FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on indicator admin log" ON public.indicator_admin_log;
CREATE POLICY "Service role full access on indicator admin log"
    ON public.indicator_admin_log FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 7. BM Elites Enrollments Policies
-- =============================================================================
DROP POLICY IF EXISTS "Users can view own elite enrollments" ON public.elite_circle_enrollments;
CREATE POLICY "Users can view own elite enrollments"
    ON public.elite_circle_enrollments FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id OR auth.jwt()->>'email' = email);

DROP POLICY IF EXISTS "Service role full access on elite enrollments" ON public.elite_circle_enrollments;
CREATE POLICY "Service role full access on elite enrollments"
    ON public.elite_circle_enrollments FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 8. Copy Trading Policies
-- =============================================================================
DROP POLICY IF EXISTS "Users can view own copy trading accounts" ON public.copy_traders;
CREATE POLICY "Users can view own copy trading accounts"
    ON public.copy_traders FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Service role full access on copy_traders" ON public.copy_traders;
CREATE POLICY "Service role full access on copy_traders"
    ON public.copy_traders FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on copy_trader_audit_logs" ON public.copy_trader_audit_logs;
CREATE POLICY "Service role full access on copy_trader_audit_logs"
    ON public.copy_trader_audit_logs FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 9. KYC Compliance Policies
-- =============================================================================
DROP POLICY IF EXISTS "Users can view own KYC status" ON public.kyc_verifications;
CREATE POLICY "Users can view own KYC status"
    ON public.kyc_verifications FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Service role full access on kyc_verifications" ON public.kyc_verifications;
CREATE POLICY "Service role full access on kyc_verifications"
    ON public.kyc_verifications FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on kyc_webhook_logs" ON public.kyc_webhook_logs;
CREATE POLICY "Service role full access on kyc_webhook_logs"
    ON public.kyc_webhook_logs FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on kyc_audit_logs" ON public.kyc_audit_logs;
CREATE POLICY "Service role full access on kyc_audit_logs"
    ON public.kyc_audit_logs FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- =============================================================================
-- 10. CMS & Intelligence Public Read Policies
-- =============================================================================
DROP POLICY IF EXISTS "Public can view published market overview" ON public.market_overview;
CREATE POLICY "Public can view published market overview"
    ON public.market_overview FOR SELECT
    USING (status = 'published');

DROP POLICY IF EXISTS "Public can view published articles" ON public.articles;
CREATE POLICY "Public can view published articles"
    ON public.articles FOR SELECT
    USING (status = 'published');

DROP POLICY IF EXISTS "Public can view published videos" ON public.videos;
CREATE POLICY "Public can view published videos"
    ON public.videos FOR SELECT
    USING (status = 'published');

DROP POLICY IF EXISTS "Public can view active promotions" ON public.promotions;
CREATE POLICY "Public can view active promotions"
    ON public.promotions FOR SELECT
    USING (status = 'active');

DROP POLICY IF EXISTS "Public can view published signals" ON public.featured_signals;
CREATE POLICY "Public can view published signals"
    ON public.featured_signals FOR SELECT
    USING (status = 'published' OR status = 'active');

DROP POLICY IF EXISTS "Public can view active announcements" ON public.announcements;
CREATE POLICY "Public can view active announcements"
    ON public.announcements FOR SELECT
    USING (status = 'active');

DROP POLICY IF EXISTS "Public can view market categories" ON public.market_categories;
CREATE POLICY "Public can view market categories"
    ON public.market_categories FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Public can view published market posts" ON public.market_posts;
CREATE POLICY "Public can view published market posts"
    ON public.market_posts FOR SELECT
    USING (status = 'published');

DROP POLICY IF EXISTS "Public can view active market alerts" ON public.market_alerts;
CREATE POLICY "Public can view active market alerts"
    ON public.market_alerts FOR SELECT
    USING (status = 'active');

DROP POLICY IF EXISTS "Public can view active trading alerts" ON public.trading_alerts;
CREATE POLICY "Public can view active trading alerts"
    ON public.trading_alerts FOR SELECT
    USING (status = 'active');

DROP POLICY IF EXISTS "Public can view active market documents" ON public.market_documents;
CREATE POLICY "Public can view active market documents"
    ON public.market_documents FOR SELECT
    USING (status = 'active');

DROP POLICY IF EXISTS "Public can view active market links" ON public.market_links;
CREATE POLICY "Public can view active market links"
    ON public.market_links FOR SELECT
    USING (status = 'active');

DROP POLICY IF EXISTS "Public can view active market videos" ON public.market_videos;
CREATE POLICY "Public can view active market videos"
    ON public.market_videos FOR SELECT
    USING (status = 'active');

-- Service role full access on all CMS tables
DROP POLICY IF EXISTS "Service role full on market_overview" ON public.market_overview;
CREATE POLICY "Service role full on market_overview" ON public.market_overview FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on articles" ON public.articles;
CREATE POLICY "Service role full on articles" ON public.articles FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on videos" ON public.videos;
CREATE POLICY "Service role full on videos" ON public.videos FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on promotions" ON public.promotions;
CREATE POLICY "Service role full on promotions" ON public.promotions FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on featured_signals" ON public.featured_signals;
CREATE POLICY "Service role full on featured_signals" ON public.featured_signals FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on announcements" ON public.announcements;
CREATE POLICY "Service role full on announcements" ON public.announcements FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on market_categories" ON public.market_categories;
CREATE POLICY "Service role full on market_categories" ON public.market_categories FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on market_posts" ON public.market_posts;
CREATE POLICY "Service role full on market_posts" ON public.market_posts FOR ALL TO service_role USING (true) WITH CHECK (true);

-- =============================================================================
-- 11. Email, AI & Administrative Logs Policies (Strict Service Role Only)
-- =============================================================================
DROP POLICY IF EXISTS "Service role full on email_queue" ON public.email_queue;
CREATE POLICY "Service role full on email_queue" ON public.email_queue FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on email_history" ON public.email_history;
CREATE POLICY "Service role full on email_history" ON public.email_history FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on email_drafts" ON public.email_drafts;
CREATE POLICY "Service role full on email_drafts" ON public.email_drafts FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on email_logs" ON public.email_logs;
CREATE POLICY "Service role full on email_logs" ON public.email_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on otp_records" ON public.otp_records;
CREATE POLICY "Service role full on otp_records" ON public.otp_records FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on unsubscribe_tokens" ON public.unsubscribe_tokens;
CREATE POLICY "Service role full on unsubscribe_tokens" ON public.unsubscribe_tokens FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view published AI knowledge" ON public.ai_knowledge;
CREATE POLICY "Public can view published AI knowledge" ON public.ai_knowledge FOR SELECT USING (published = 1);

DROP POLICY IF EXISTS "Service role full on ai_conversations" ON public.ai_conversations;
CREATE POLICY "Service role full on ai_conversations" ON public.ai_conversations FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on ai_settings" ON public.ai_settings;
CREATE POLICY "Service role full on ai_settings" ON public.ai_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on ai_knowledge" ON public.ai_knowledge;
CREATE POLICY "Service role full on ai_knowledge" ON public.ai_knowledge FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on admin_audit_logs" ON public.admin_audit_logs;
CREATE POLICY "Service role full on admin_audit_logs" ON public.admin_audit_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full on contact_export_logs" ON public.contact_export_logs;
CREATE POLICY "Service role full on contact_export_logs" ON public.contact_export_logs FOR ALL TO service_role USING (true) WITH CHECK (true);
