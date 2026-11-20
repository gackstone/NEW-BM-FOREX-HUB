-- =============================================================================
-- Migration 010: Signals, Promotions & Indicators Schema
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.featured_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pair TEXT NOT NULL,
  type TEXT NOT NULL, -- BUY / SELL
  entry_price NUMERIC,
  take_profit NUMERIC,
  stop_loss NUMERIC,
  timeframe TEXT,
  status TEXT DEFAULT 'ACTIVE',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  code TEXT UNIQUE,
  discount_pct NUMERIC,
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.indicator_plans (
  id TEXT PRIMARY KEY,
  plan_key TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  plan_badge TEXT DEFAULT '',
  price_usd NUMERIC NOT NULL DEFAULT 0.00,
  price_kes NUMERIC NOT NULL DEFAULT 0.00,
  billing_period TEXT DEFAULT 'lifetime',
  description TEXT,
  features TEXT,
  is_popular BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.indicator_subscriptions (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  user_id TEXT,
  user_email TEXT,
  user_name TEXT,
  plan_key TEXT NOT NULL,
  plan_name TEXT,
  status TEXT DEFAULT 'pending',
  indicator_access INTEGER DEFAULT 0,
  signals_access INTEGER DEFAULT 0,
  ai_access INTEGER DEFAULT 0,
  premium_dashboard INTEGER DEFAULT 0,
  tradingview_username TEXT,
  tv_username_verified INTEGER DEFAULT 0,
  payment_reference TEXT,
  payment_provider TEXT DEFAULT 'kora',
  amount_paid_usd NUMERIC,
  amount_paid_kes NUMERIC,
  started_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  last_sync TIMESTAMPTZ,
  admin_notes TEXT,
  granted_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
