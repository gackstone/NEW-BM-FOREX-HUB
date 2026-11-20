-- =============================================================================
-- Migration 005: Subscriptions Schema and Constraint Modernization
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'trialing',
  billing_provider TEXT NOT NULL DEFAULT 'manual',
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (CURRENT_TIMESTAMP + '30 days'::interval),
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  canceled_at TIMESTAMPTZ,
  trial_start TIMESTAMPTZ,
  trial_end TIMESTAMPTZ,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  plan_key TEXT,
  plan_name TEXT,
  amount_usd REAL,
  amount_kes REAL,
  currency TEXT DEFAULT 'USD',
  payment_id TEXT,
  granted_by TEXT,
  notes TEXT,
  username TEXT,
  customer_email TEXT
);

-- Update check constraints to support all historical providers and statuses
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_status_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_status_check
  CHECK (status = ANY (ARRAY['trialing'::text, 'active'::text, 'past_due'::text, 'canceled'::text, 'cancelled'::text, 'unpaid'::text, 'paused'::text, 'expired'::text]));

ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_billing_provider_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_billing_provider_check
  CHECK (billing_provider = ANY (ARRAY['stripe'::text, 'manual'::text, 'mpesa'::text, 'paystack'::text, 'kora'::text, 'fingo'::text, 'crypto'::text]));

-- Ensure legacy user_subscriptions table exists as view/table if needed
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  user_id TEXT NOT NULL,
  plan_id TEXT,
  plan TEXT,
  status TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ
);
