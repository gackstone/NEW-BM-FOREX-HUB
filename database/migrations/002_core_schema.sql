-- =============================================================================
-- Migration 002: Core Plans and Reference Schema
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.plans (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  price_monthly_cents INTEGER NOT NULL DEFAULT 0,
  price_annual_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  max_instances INTEGER NOT NULL DEFAULT 1,
  max_accounts INTEGER NOT NULL DEFAULT 1,
  features_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed all historical and modern plans so FKs never fail
INSERT INTO public.plans (id, code, name, description, price_monthly_cents, price_annual_cents, currency, is_active)
VALUES 
  ('grid_monthly', 'grid_monthly', 'Grid Bot Monthly', 'Automated grid trading bot monthly subscription', 3500, 35000, 'USD', 1),
  ('grid_lifetime', 'grid_lifetime', 'Grid Bot Lifetime', 'Lifetime license for grid trading platform', 0, 29900, 'USD', 1),
  ('copytrading', 'copytrading', 'Copy Trading Pro', 'Master trader portfolio copy trading stream', 5000, 50000, 'USD', 1),
  ('vip', 'vip', 'VIP Signals & Mentorship', 'Private signals channel, analysis and live support', 4500, 45000, 'USD', 1),
  ('classes_physical', 'classes_physical', 'Physical Masterclass', 'In-person forex trading masterclass intensive', 0, 50000, 'USD', 1),
  ('elite', 'elite', 'ArcadeFX Elite Club', 'Institutional trading desk and algorithmic execution', 10000, 100000, 'USD', 1),
  ('starter', 'starter', 'Starter Package', 'Foundational tools and community access', 2000, 20000, 'USD', 1)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;
