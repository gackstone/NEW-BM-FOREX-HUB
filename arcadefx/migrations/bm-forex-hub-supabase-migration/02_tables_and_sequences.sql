-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 02: Relational Tables & Sequences DDL
-- Execution Order: 02
-- Dependencies: 01_extensions_and_types.sql
-- Safety: IDEMPOTENT (CREATE TABLE IF NOT EXISTS & ALTER TABLE ... ADD COLUMN IF NOT EXISTS)
-- Collision Protection: Reconciles shared tables (subscriptions, payments) without
--                      altering or dropping existing ArcadeFX tables/columns.
-- =============================================================================

-- =============================================================================
-- SECTION 1: AUTHENTICATION & USER PROFILES
-- =============================================================================

-- 1.1 User Profiles Table (Linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    avatar_url TEXT,
    country_code TEXT,
    phone TEXT,
    phone_number TEXT,
    role TEXT DEFAULT 'user',
    status TEXT DEFAULT 'active',
    trial_started_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure all required columns exist if table was partially created
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country_code TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_number TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tradingview_username TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- =============================================================================
-- SECTION 2: SUBSCRIPTIONS & COMMERCIAL BILLING HARMONIZATION
-- =============================================================================

-- 2.1 Subscriptions Table
-- Reconciles ArcadeFX's existing public.subscriptions with BM Forex Hub's commercial columns.
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,
    customer_email TEXT,
    plan_id TEXT,
    plan_key TEXT,
    plan_name TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    current_period_start TIMESTAMPTZ DEFAULT NOW(),
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    amount_usd NUMERIC(10, 2) DEFAULT 0.00,
    amount_kes NUMERIC(12, 2) DEFAULT 0.00,
    currency TEXT DEFAULT 'USD',
    granted_by TEXT,
    notes TEXT,
    username TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add additive columns to existing subscriptions table safely
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS customer_email TEXT;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS plan_key TEXT;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS plan_name TEXT;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS amount_usd NUMERIC(10, 2) DEFAULT 0.00;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS amount_kes NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD';
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS granted_by TEXT;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS username TEXT;

-- 2.2 Master Payments Ledger (Kora Pay, Binance USDT TRC20, Stripe, Kotani)
CREATE TABLE IF NOT EXISTS public.payments (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT,
    username TEXT,
    customer_email TEXT,
    plan TEXT,
    plan_key TEXT,
    plan_name TEXT,
    provider TEXT NOT NULL DEFAULT 'kora',
    amount NUMERIC(12, 2) DEFAULT 0.00,
    amount_usd NUMERIC(10, 2) DEFAULT 0.00,
    amount_kes NUMERIC(12, 2) DEFAULT 0.00,
    currency TEXT DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'succeeded',
    phone TEXT,
    merchant_txn_id TEXT,
    payment_reference TEXT,
    kora_txn_id TEXT,
    kora_reference TEXT,
    failure_reason TEXT,
    raw_webhook JSONB,
    metadata JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure all optional gateway fields exist
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS customer_email TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS plan_key TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS plan_name TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT 'kora';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS amount_usd NUMERIC(10, 2) DEFAULT 0.00;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS amount_kes NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS payment_reference TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS kora_txn_id TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS kora_reference TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS failure_reason TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS raw_webhook JSONB;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS metadata JSONB;

-- =============================================================================
-- SECTION 3: CRYPTOCURRENCY SETTLEMENT & WALLETS
-- =============================================================================

-- 3.1 Crypto Transactions Ledger
CREATE TABLE IF NOT EXISTS public.crypto_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    transaction_reference TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK (type IN ('BUY', 'SELL')),
    fiat_currency TEXT NOT NULL,
    fiat_amount NUMERIC(18, 2) NOT NULL,
    crypto_symbol TEXT NOT NULL,
    crypto_amount NUMERIC(28, 10) NOT NULL,
    quoted_rate NUMERIC(28, 10) NOT NULL,
    fee_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    fee_currency TEXT NOT NULL DEFAULT 'KES',
    status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT'
        CHECK (status IN (
            'PENDING_PAYMENT', 'PAYMENT_PROCESSING', 'PAYMENT_CONFIRMED',
            'SETTLEMENT_PENDING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'
        )),
    payment_method TEXT,
    kora_reference TEXT,
    settlement_reference TEXT,
    settlement_provider TEXT DEFAULT 'kotani',
    settlement_note TEXT,
    network TEXT,
    wallet_address TEXT,
    destination_address TEXT,
    blockchain_tx_hash TEXT,
    quote_hash TEXT,
    quote_expires_at TIMESTAMPTZ,
    failure_reason TEXT,
    raw_webhook JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.2 Crypto Asset Configuration Catalog
CREATE TABLE IF NOT EXISTS public.crypto_asset_config (
    symbol TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('CRYPTO', 'FIAT')),
    name TEXT NOT NULL,
    coingecko_id TEXT,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    buy_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    sell_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.3 User Crypto Wallets
CREATE TABLE IF NOT EXISTS public.crypto_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    currency TEXT NOT NULL,
    network TEXT NOT NULL,
    wallet_reference TEXT,
    wallet_address TEXT,
    provider TEXT NOT NULL DEFAULT 'kotani' CHECK (provider IN ('kora', 'kotani', 'binance')),
    provider_reference TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'DISABLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_currency_network UNIQUE (user_id, currency, network)
);

-- 3.4 Supported Blockchain Networks Configuration
CREATE TABLE IF NOT EXISTS public.crypto_network_config (
    symbol TEXT NOT NULL,
    network TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    min_amount NUMERIC(28, 10),
    sort_order INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (symbol, network)
);

-- =============================================================================
-- SECTION 4: LIVE MENTORSHIP & MASTERCLASSES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.live_classes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    instructor TEXT DEFAULT 'BM Forex Hub Master Instructor',
    instructor_name TEXT NOT NULL DEFAULT 'BM Forex Hub Team',
    instructor_photo TEXT,
    class_date DATE,
    class_time TEXT,
    meeting_platform TEXT DEFAULT 'Google Meet',
    meeting_link TEXT NOT NULL,
    meeting_id TEXT,
    meeting_password TEXT,
    start_datetime TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_datetime TIMESTAMPTZ,
    timezone TEXT DEFAULT 'Africa/Nairobi (EAT)',
    duration_minutes INTEGER DEFAULT 60 NOT NULL,
    class_banner TEXT,
    class_notes_pdf TEXT,
    recording_link TEXT,
    max_attendees INTEGER DEFAULT 500,
    visibility TEXT DEFAULT 'published',
    live_status TEXT DEFAULT 'scheduled',
    meeting_status TEXT DEFAULT 'waiting',
    class_status TEXT DEFAULT 'active',
    is_live BOOLEAN DEFAULT FALSE NOT NULL,
    meeting_ready BOOLEAN DEFAULT FALSE NOT NULL,
    created_by TEXT DEFAULT 'Admin',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Ensure all live_classes columns exist if table was pre-existing from ArcadeFX
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS instructor TEXT DEFAULT 'BM Forex Hub Master Instructor';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS instructor_name TEXT DEFAULT 'BM Forex Hub Team';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS instructor_photo TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS class_date DATE;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS class_time TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS meeting_platform TEXT DEFAULT 'Google Meet';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS meeting_link TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS meeting_id TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS meeting_password TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS start_datetime TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS end_datetime TIMESTAMPTZ;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'Africa/Nairobi (EAT)';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 60;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS class_banner TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS class_notes_pdf TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS recording_link TEXT;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS max_attendees INTEGER DEFAULT 500;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'published';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS live_status TEXT DEFAULT 'scheduled';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS meeting_status TEXT DEFAULT 'waiting';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS class_status TEXT DEFAULT 'active';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS is_live BOOLEAN DEFAULT FALSE;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS meeting_ready BOOLEAN DEFAULT FALSE;
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS created_by TEXT DEFAULT 'Admin';
ALTER TABLE public.live_classes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Reconcile and backfill live_classes columns for pre-existing rows
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'live_classes' AND column_name = 'start_datetime'
    ) THEN
        UPDATE public.live_classes
        SET start_datetime = COALESCE(
            start_datetime,
            CASE 
                WHEN class_date IS NOT NULL AND class_time IS NOT NULL AND class_time ~ '^[0-9]{1,2}:[0-9]{2}' 
                THEN (class_date || ' ' || class_time)::timestamptz
                WHEN class_date IS NOT NULL 
                THEN class_date::timestamptz
                ELSE created_at
            END,
            NOW()
        )
        WHERE start_datetime IS NULL;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'live_classes' AND column_name = 'visibility'
    ) THEN
        UPDATE public.live_classes
        SET visibility = COALESCE(visibility, 'published')
        WHERE visibility IS NULL;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'live_classes' AND column_name = 'instructor_name'
    ) THEN
        UPDATE public.live_classes
        SET instructor_name = COALESCE(instructor_name, instructor, 'BM Forex Hub Team')
        WHERE instructor_name IS NULL;
    END IF;
END $$;

-- =============================================================================
-- SECTION 5: TRADINGVIEW PINE SCRIPT & QUANTUM EDGE INDICATORS
-- =============================================================================

-- 5.1 Indicator Plans Catalog
CREATE TABLE IF NOT EXISTS public.indicator_plans (
    id TEXT PRIMARY KEY,
    plan_key TEXT NOT NULL UNIQUE,
    plan_name TEXT NOT NULL,
    plan_badge TEXT DEFAULT '',
    price_usd NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    price_kes NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    billing_period TEXT DEFAULT 'lifetime',
    description TEXT,
    features TEXT,
    is_popular BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.2 Trader Indicator Subscriptions & TradingView Username Entitlements
CREATE TABLE IF NOT EXISTS public.indicator_subscriptions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT,
    user_email TEXT,
    user_name TEXT,
    plan_key TEXT NOT NULL,
    plan_name TEXT,
    status TEXT DEFAULT 'pending',
    indicator_access INT DEFAULT 0,
    signals_access INT DEFAULT 0,
    ai_access INT DEFAULT 0,
    premium_dashboard INT DEFAULT 0,
    tradingview_username TEXT,
    tv_username_verified INT DEFAULT 0,
    payment_reference TEXT,
    payment_provider TEXT DEFAULT 'kora',
    amount_paid_usd NUMERIC(10, 2),
    amount_paid_kes NUMERIC(12, 2),
    started_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    last_sync TIMESTAMPTZ,
    admin_notes TEXT,
    granted_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.3 Indicator User Access Audit Log
CREATE TABLE IF NOT EXISTS public.indicator_access_log (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT,
    user_email TEXT,
    action TEXT NOT NULL,
    plan_key TEXT,
    ip_address TEXT,
    user_agent TEXT,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.4 Indicator Administrative Action Log
CREATE TABLE IF NOT EXISTS public.indicator_admin_log (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    admin_email TEXT NOT NULL,
    admin_ip TEXT,
    target_user_id TEXT,
    target_email TEXT,
    action TEXT NOT NULL,
    subscription_id TEXT,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5.5 Indicator Entitlements (TradingView Access Synchronization)
CREATE TABLE IF NOT EXISTS public.indicator_entitlements (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,
    tradingview_username TEXT,
    indicator_name TEXT NOT NULL,
    access_granted INTEGER NOT NULL DEFAULT 1,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.indicator_entitlements ADD COLUMN IF NOT EXISTS tradingview_username TEXT;
ALTER TABLE public.indicator_entitlements ADD COLUMN IF NOT EXISTS indicator_name TEXT;
ALTER TABLE public.indicator_entitlements ADD COLUMN IF NOT EXISTS access_granted INTEGER DEFAULT 1;
ALTER TABLE public.indicator_entitlements ADD COLUMN IF NOT EXISTS granted_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.indicator_entitlements ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- =============================================================================
-- SECTION 6: BM ELITES PRIVATE INVESTMENT CIRCLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.elite_circle_enrollments (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,
    member_name TEXT NOT NULL,
    id_passport_number TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    country TEXT NOT NULL,
    investment_amount NUMERIC(12, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    payment_reference TEXT,
    investment_start_date DATE NOT NULL,
    expected_cycle_completion_date DATE NOT NULL,
    terms_version TEXT NOT NULL DEFAULT '1.0',
    terms_effective_date TEXT NOT NULL DEFAULT '2026-01-05',
    terms_content_hash TEXT NOT NULL,
    accepted BOOLEAN NOT NULL DEFAULT TRUE,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_ip_address TEXT,
    user_agent TEXT,
    email_status TEXT DEFAULT 'pending',
    email_sent_at TIMESTAMPTZ,
    email_error TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- SECTION 7: AUTOMATED COPY TRADING PLATFORM
-- =============================================================================

-- 7.1 Copy Trader Accounts
CREATE TABLE IF NOT EXISTS public.copy_traders (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,
    trader_name TEXT NOT NULL,
    email TEXT NOT NULL,
    mt5_account_number TEXT NOT NULL,
    broker_server TEXT NOT NULL,
    risk_multiplier NUMERIC(4, 2) DEFAULT 1.00,
    max_drawdown_limit_pct NUMERIC(5, 2) DEFAULT 15.00,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'suspended', 'disconnected')),
    total_trades_copied INT DEFAULT 0,
    total_profit_usd NUMERIC(12, 2) DEFAULT 0.00,
    last_synced_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_copy_trader_user_account UNIQUE (user_id, mt5_account_number, broker_server)
);

-- 7.2 Copy Trader Audit & Sync Logs
CREATE TABLE IF NOT EXISTS public.copy_trader_audit_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    copy_trader_id TEXT NOT NULL REFERENCES public.copy_traders(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    old_state JSONB,
    new_state JSONB,
    reason TEXT,
    executed_by TEXT DEFAULT 'system',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SECTION 8: DIDIT KYC / AML COMPLIANCE AUDITING
-- =============================================================================

-- 8.1 KYC Verifications
CREATE TABLE IF NOT EXISTS public.kyc_verifications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL UNIQUE,
    workflow_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Not Started',
    vendor_data JSONB,
    verification_url TEXT,
    decision TEXT,
    decline_reasons TEXT,
    review_notes TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 8.2 KYC Webhook Audit Logs
CREATE TABLE IF NOT EXISTS public.kyc_webhook_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    event_id TEXT UNIQUE,
    session_id TEXT,
    event_type TEXT,
    status TEXT,
    payload_hash TEXT,
    processed_at TIMESTAMPTZ DEFAULT NOW(),
    is_duplicate BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8.3 KYC Administrative Action Logs
CREATE TABLE IF NOT EXISTS public.kyc_audit_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id TEXT NOT NULL,
    admin_id TEXT,
    action TEXT NOT NULL,
    previous_status TEXT,
    new_status TEXT,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- SECTION 9: MARKET OVERVIEW, CMS & SIGNALS
-- =============================================================================

-- 9.1 Market Overview Master Highlights
CREATE TABLE IF NOT EXISTS public.market_overview (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    content TEXT,
    banner_url TEXT,
    button_label TEXT,
    button_url TEXT,
    priority INT DEFAULT 0,
    status TEXT DEFAULT 'published',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9.2 Articles & Market Intelligence
CREATE TABLE IF NOT EXISTS public.articles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE,
    category TEXT DEFAULT 'General',
    summary TEXT,
    content TEXT,
    cover_image TEXT,
    author_name TEXT DEFAULT 'BM Forex Hub Team',
    author_photo TEXT,
    read_time_minutes INT DEFAULT 5,
    status TEXT DEFAULT 'published',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9.3 Videos & Strategy Recordings
CREATE TABLE IF NOT EXISTS public.videos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    embed_url TEXT,
    thumbnail_url TEXT,
    duration TEXT DEFAULT '10:00',
    category TEXT DEFAULT 'Strategy',
    status TEXT DEFAULT 'published',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9.4 Promotions & Campaigns
CREATE TABLE IF NOT EXISTS public.promotions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    banner_url TEXT,
    button_text TEXT DEFAULT 'Claim Now',
    button_link TEXT,
    start_date DATE,
    end_date DATE,
    discount_percentage INT DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9.5 Featured Trading Signals Hub
CREATE TABLE IF NOT EXISTS public.featured_signals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    pair TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'BUY',
    direction TEXT DEFAULT 'buy',
    entry_price TEXT NOT NULL,
    stop_loss TEXT NOT NULL,
    take_profit_1 TEXT NOT NULL,
    take_profit_2 TEXT,
    risk TEXT DEFAULT '',
    confidence_level INT DEFAULT 90,
    notes TEXT,
    status TEXT DEFAULT 'published',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9.6 Platform Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    target_audience TEXT DEFAULT 'All Users',
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 9.7 Market Categories, Posts & Alerts
CREATE TABLE IF NOT EXISTS public.market_categories (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    display_order INT DEFAULT 0,
    icon TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.market_posts (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT REFERENCES public.market_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    summary TEXT,
    content TEXT,
    featured_image TEXT,
    tags TEXT,
    featured INT DEFAULT 0,
    publish_date TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'draft',
    author TEXT DEFAULT 'BM Forex Hub Research Team',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.market_alerts (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT DEFAULT 'normal',
    alert_time TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.trading_alerts (
    id BIGSERIAL PRIMARY KEY,
    currency_pair TEXT NOT NULL,
    direction TEXT,
    entry TEXT,
    take_profit TEXT,
    stop_loss TEXT,
    risk_level TEXT DEFAULT 'Normal',
    description TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.market_documents (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT REFERENCES public.market_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    file_path TEXT NOT NULL,
    description TEXT,
    thumbnail TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.market_links (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT REFERENCES public.market_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    description TEXT,
    button_label TEXT DEFAULT 'Visit',
    open_in_new_tab INT DEFAULT 1,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.market_videos (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT REFERENCES public.market_categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    youtube_url TEXT NOT NULL,
    thumbnail TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SECTION 10: EMAIL AUTOMATION, QUEUE & OTP
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.email_queue (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    campaign_id TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_name TEXT DEFAULT '',
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT DEFAULT 'queued',
    attempts INT DEFAULT 0,
    max_attempts INT DEFAULT 3,
    error_message TEXT,
    scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.email_history (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    admin_id TEXT DEFAULT 'admin',
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    recipient_group TEXT NOT NULL,
    selected_users JSONB,
    total_recipients INT DEFAULT 0,
    sent_count INT DEFAULT 0,
    failed_count INT DEFAULT 0,
    status TEXT DEFAULT 'queued',
    processing_time INT DEFAULT 0,
    scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.email_drafts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    admin_id TEXT DEFAULT 'admin',
    subject TEXT DEFAULT '',
    message TEXT DEFAULT '',
    recipient_group TEXT DEFAULT 'all',
    selected_users JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.email_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    campaign_id TEXT,
    recipient_email TEXT NOT NULL,
    event TEXT NOT NULL,
    status TEXT NOT NULL,
    provider TEXT DEFAULT 'resend',
    response TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.otp_records (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    email TEXT NOT NULL,
    otp_hash TEXT NOT NULL,
    type TEXT DEFAULT 'signup',
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INT DEFAULT 0,
    resend_count INT DEFAULT 1,
    last_sent_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.unsubscribe_tokens (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    email TEXT UNIQUE NOT NULL,
    token TEXT NOT NULL,
    unsubscribed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SECTION 11: AI TRADING ASSISTANT & KNOWLEDGE BASE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    session_id TEXT NOT NULL,
    user_id TEXT DEFAULT 'visitor',
    user_message TEXT NOT NULL,
    ai_response TEXT NOT NULL,
    escalated INT DEFAULT 0,
    ip_address TEXT DEFAULT '',
    user_agent TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_settings (
    setting_key TEXT PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_knowledge (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    category TEXT NOT NULL DEFAULT 'general',
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    keywords TEXT DEFAULT '',
    published INT DEFAULT 1,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SECTION 12: ADMINISTRATIVE AUDIT LOGS & TRADER LEADS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    admin_id TEXT,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id TEXT,
    details JSONB,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.contact_export_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    admin_id TEXT,
    export_format TEXT DEFAULT 'csv',
    records_count INT DEFAULT 0,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
