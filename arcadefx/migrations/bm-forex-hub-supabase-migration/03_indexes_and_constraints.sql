-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 03: Performance Indexes, Foreign Keys & Constraints
-- Execution Order: 03
-- Dependencies: 02_tables_and_sequences.sql
-- Safety: IDEMPOTENT (CREATE INDEX IF NOT EXISTS & conditional constraints)
-- =============================================================================

-- =============================================================================
-- 1. User Profiles & Identification Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_tv_user ON public.profiles(tradingview_username);

-- =============================================================================
-- 2. Subscriptions & Payments Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer_email ON public.subscriptions(customer_email);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_key ON public.subscriptions(plan_key);
CREATE INDEX IF NOT EXISTS idx_subscriptions_period_end ON public.subscriptions(current_period_end);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_email ON public.payments(customer_email);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_payment_reference ON public.payments(payment_reference);
CREATE INDEX IF NOT EXISTS idx_payments_merchant_txn_id ON public.payments(merchant_txn_id);
CREATE INDEX IF NOT EXISTS idx_payments_kora_txn_id ON public.payments(kora_txn_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(created_at DESC);

-- =============================================================================
-- 3. Crypto Buy/Sell & Wallets Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_crypto_txn_user_id ON public.crypto_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_crypto_txn_reference ON public.crypto_transactions(transaction_reference);
CREATE INDEX IF NOT EXISTS idx_crypto_txn_status ON public.crypto_transactions(status);
CREATE INDEX IF NOT EXISTS idx_crypto_txn_type ON public.crypto_transactions(type);
CREATE INDEX IF NOT EXISTS idx_crypto_txn_network ON public.crypto_transactions(network) WHERE network IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_crypto_txn_created_at ON public.crypto_transactions(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_crypto_asset_enabled ON public.crypto_asset_config(enabled);
CREATE INDEX IF NOT EXISTS idx_crypto_wallets_user ON public.crypto_wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_crypto_wallets_lookup ON public.crypto_wallets(user_id, currency, network);

-- =============================================================================
-- 4. Live Mentorship Classes Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_live_classes_start ON public.live_classes(start_datetime);
CREATE INDEX IF NOT EXISTS idx_live_classes_visibility ON public.live_classes(visibility);
CREATE INDEX IF NOT EXISTS idx_live_classes_is_live ON public.live_classes(is_live);

-- =============================================================================
-- 5. Indicator & Pine Script Subscriptions Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_indicator_subs_user_id ON public.indicator_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_indicator_subs_user_email ON public.indicator_subscriptions(user_email);
CREATE INDEX IF NOT EXISTS idx_indicator_subs_plan_key ON public.indicator_subscriptions(plan_key);
CREATE INDEX IF NOT EXISTS idx_indicator_subs_tv_user ON public.indicator_subscriptions(tradingview_username);
CREATE INDEX IF NOT EXISTS idx_indicator_subs_status ON public.indicator_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_indicator_entitlements_user ON public.indicator_entitlements(user_id);
CREATE INDEX IF NOT EXISTS idx_indicator_entitlements_tv ON public.indicator_entitlements(tradingview_username);

-- =============================================================================
-- 6. BM Elites Private Capital Enrollments Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_elite_enrollments_user_id ON public.elite_circle_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_elite_enrollments_email ON public.elite_circle_enrollments(email);
CREATE INDEX IF NOT EXISTS idx_elite_enrollments_accepted_at ON public.elite_circle_enrollments(accepted_at DESC);

-- =============================================================================
-- 7. Automated Copy Trading Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_copy_traders_user_id ON public.copy_traders(user_id);
CREATE INDEX IF NOT EXISTS idx_copy_traders_status ON public.copy_traders(status);
CREATE INDEX IF NOT EXISTS idx_copy_traders_mt5_account ON public.copy_traders(mt5_account_number);

-- =============================================================================
-- 8. KYC Compliance & Audit Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_kyc_user_id ON public.kyc_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_session_id ON public.kyc_verifications(session_id);
CREATE INDEX IF NOT EXISTS idx_kyc_status ON public.kyc_verifications(status);
CREATE INDEX IF NOT EXISTS idx_kyc_webhook_event ON public.kyc_webhook_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_kyc_webhook_session ON public.kyc_webhook_logs(session_id);

-- =============================================================================
-- 9. Market CMS & Signals Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_featured_signals_status ON public.featured_signals(status);
CREATE INDEX IF NOT EXISTS idx_featured_signals_pair ON public.featured_signals(pair);
CREATE INDEX IF NOT EXISTS idx_promotions_status ON public.promotions(status);
CREATE INDEX IF NOT EXISTS idx_announcements_status ON public.announcements(status);
CREATE INDEX IF NOT EXISTS idx_market_posts_slug ON public.market_posts(slug);
CREATE INDEX IF NOT EXISTS idx_market_posts_status ON public.market_posts(status);

-- =============================================================================
-- 10. Email Queue & OTP Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_eq_status_sched ON public.email_queue(status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_eq_campaign ON public.email_queue(campaign_id);
CREATE INDEX IF NOT EXISTS idx_eh_status ON public.email_history(status);
CREATE INDEX IF NOT EXISTS idx_eh_created ON public.email_history(created_at);
CREATE INDEX IF NOT EXISTS idx_el_email ON public.email_logs(recipient_email);
CREATE INDEX IF NOT EXISTS idx_otp_email_type ON public.otp_records(email, type);
CREATE INDEX IF NOT EXISTS idx_unsub_email ON public.unsubscribe_tokens(email);
