-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 09: Reference Data, Catalogs & Seed Configurations
-- Execution Order: 09
-- Dependencies: 02_tables_and_sequences.sql, 08_permissions_and_grants.sql
-- Safety: IDEMPOTENT (INSERT ... ON CONFLICT DO NOTHING / UPDATE)
-- =============================================================================

-- =============================================================================
-- 1. Crypto Asset Configurations
-- =============================================================================
INSERT INTO public.crypto_asset_config (symbol, kind, name, coingecko_id, enabled, buy_enabled, sell_enabled, sort_order)
VALUES
    ('KES',  'FIAT',   'Kenyan Shilling', NULL,          true,  true,  true,  0),
    ('USDT', 'CRYPTO', 'Tether USD',       'tether',      true,  true,  true,  1),
    ('USDC', 'CRYPTO', 'USD Coin',         'usd-coin',    false, false, false, 2),
    ('BTC',  'CRYPTO', 'Bitcoin',          'bitcoin',     false, false, false, 3),
    ('ETH',  'CRYPTO', 'Ethereum',         'ethereum',    false, false, false, 4),
    ('SOL',  'CRYPTO', 'Solana',           'solana',      false, false, false, 5),
    ('XRP',  'CRYPTO', 'XRP',              'ripple',      false, false, false, 6),
    ('DOGE', 'CRYPTO', 'Dogecoin',         'dogecoin',    false, false, false, 7),
    ('TRX',  'CRYPTO', 'TRON',             'tron',        false, false, false, 8),
    ('LTC',  'CRYPTO', 'Litecoin',         'litecoin',    false, false, false, 9)
ON CONFLICT (symbol) DO UPDATE SET
    name = EXCLUDED.name,
    kind = EXCLUDED.kind,
    coingecko_id = EXCLUDED.coingecko_id,
    enabled = EXCLUDED.enabled,
    buy_enabled = EXCLUDED.buy_enabled,
    sell_enabled = EXCLUDED.sell_enabled,
    sort_order = EXCLUDED.sort_order;

-- =============================================================================
-- 2. Crypto Network Configurations
-- =============================================================================
INSERT INTO public.crypto_network_config (symbol, network, enabled, sort_order)
VALUES
    ('USDT', 'TRX', true,  0),
    ('USDT', 'ETH', false, 1),
    ('USDT', 'SOL', false, 2),
    ('USDT', 'CELO', false, 3)
ON CONFLICT (symbol, network) DO UPDATE SET
    enabled = EXCLUDED.enabled,
    sort_order = EXCLUDED.sort_order;

-- =============================================================================
-- 3. Indicator Plans Catalog (TradingView Suite)
-- =============================================================================
INSERT INTO public.indicator_plans (id, plan_key, plan_name, plan_badge, price_usd, price_kes, billing_period, description, features, is_popular, is_active, sort_order)
VALUES
    ('plan_ind_starter', 'indicator_silver', 'BM Quantum Edge — Silver Suite', 'Starter', 99.00, 12771.00, 'lifetime', 'Core TradingView algorithmic indicator suite with volatility breakouts.', 'BM Quantum Edge Volatility Candles,Trend Strength Meter,Private Discord Channel', false, true, 1),
    ('plan_ind_pro', 'indicator_gold', 'BM Quantum Edge — Gold Suite', 'Pro', 199.00, 25671.00, 'lifetime', 'Full algorithmic indicator suite with volume delta and automated order blocks.', 'All Silver Features,Volume Delta Flow Meter,Automated Liquidity Sweeps,Telegram Alerts', true, true, 2),
    ('plan_ind_vip', 'indicator_vip', 'BM Quantum Edge — VIP Master', 'VIP', 299.00, 38571.00, 'lifetime', 'Institutional Pine Script suite with private strategy webinars & 1-on-1 setup.', 'All Gold Features,Direct Pine Script Source Updates,Institutional Liquidity Engine,1-on-1 TradingView Setup', false, true, 3),
    ('plan_ind_master', 'indicator_quantum_edge', 'BM Quantum Edge — Complete Algorithmic Suite', 'Master', 299.00, 38571.00, 'lifetime', 'The authoritative BM Forex Hub indicator suite with full Pine Script access.', 'Complete Quantum Edge Script Access,Live Webhook Signal Automation,Priority TradingView Sync', true, true, 0)
ON CONFLICT (plan_key) DO UPDATE SET
    plan_name = EXCLUDED.plan_name,
    plan_badge = EXCLUDED.plan_badge,
    price_usd = EXCLUDED.price_usd,
    price_kes = EXCLUDED.price_kes,
    description = EXCLUDED.description,
    features = EXCLUDED.features,
    is_popular = EXCLUDED.is_popular,
    is_active = EXCLUDED.is_active;

-- =============================================================================
-- 4. Market Intelligence Categories
-- =============================================================================
INSERT INTO public.market_categories (name, slug, description, display_order, icon, status)
VALUES
    ('Forex Technical Analysis', 'forex-technical-analysis', 'Candlestick patterns, order block sweeps, and price action.', 1, 'LineChart', 'active'),
    ('Macroeconomic Fundamentals', 'macro-fundamentals', 'Central bank interest rate decisions, CPI data, and geopolitical impacts.', 2, 'Globe', 'active'),
    ('Algorithmic & MT5 Bot Trading', 'algo-mt5-trading', 'Automated EA performance, latency telemetry, and optimization.', 3, 'Cpu', 'active'),
    ('Trading Psychology & Mentorship', 'psychology-mentorship', 'Risk discipline, journal habits, and emotional management.', 4, 'Brain', 'active'),
    ('Crypto & Digital Assets', 'crypto-digital-assets', 'USDT stablecoin flows, on-chain liquidity, and macro crypto correlation.', 5, 'Wallet', 'active')
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order,
    icon = EXCLUDED.icon;

-- =============================================================================
-- 5. AI Assistant Default Parameters
-- =============================================================================
INSERT INTO public.ai_settings (setting_key, setting_value, updated_at)
VALUES
    ('system_prompt', 'You are BM Forex Hub AI, an expert quantitative forex trading coach. You guide traders through MT5 risk management, order blocks, and trade lifecycle math.', NOW()),
    ('model_name', 'gemini-1.5-flash', NOW()),
    ('max_tokens', '2048', NOW()),
    ('temperature', '0.4', NOW())
ON CONFLICT (setting_key) DO UPDATE SET
    setting_value = EXCLUDED.setting_value,
    updated_at = NOW();

-- Baseline AI Knowledge Entries
INSERT INTO public.ai_knowledge (id, category, question, answer, keywords, published, sort_order)
VALUES
    ('kn_01', 'risk', 'What is the recommended maximum daily risk ceiling?', 'BM Forex Hub recommends never risking more than 1% to 2% of total account equity per trade, and setting an automated daily kill switch ceiling at 5% maximum drawdown.', 'risk,drawdown,ceiling,limits,money management', 1, 1),
    ('kn_02', 'bot', 'How does the MT5 Bot sync with ArcadeFX?', 'The BM Forex Hub MT5 Bot communicates via an outbound HTTPS telemetry loop to ArcadeFX. It receives cryptographically signed commands and pushes trade execution deals in near real-time.', 'bot,mt5,bridge,sync,telemetry,commands', 1, 2),
    ('kn_03', 'indicator', 'How do I activate BM Quantum Edge on TradingView?', 'Enter your TradingView username under your Account Settings or the Indicators tab. Once your license is verified, access is granted directly within TradingView Invite-Only Scripts.', 'indicator,tradingview,pine script,quantum edge,invite-only', 1, 3)
ON CONFLICT (id) DO NOTHING;
