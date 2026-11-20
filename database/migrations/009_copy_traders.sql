-- =============================================================================
-- Migration 009: Copy Trading & Elite Circle Schema
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.copy_traders (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  trader_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  win_rate REAL DEFAULT 0,
  total_trades INTEGER DEFAULT 0,
  profit_share_pct REAL DEFAULT 20.0,
  max_drawdown_pct REAL DEFAULT 15.0,
  avatar_url TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.copy_trader_audit_logs (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  copy_trader_id TEXT,
  action TEXT,
  details TEXT,
  performed_by TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.elite_circle_enrollments (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  user_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  id_passport_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  country TEXT NOT NULL,
  investment_amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_reference TEXT,
  investment_start_date TEXT NOT NULL,
  expected_cycle_completion_date TEXT NOT NULL,
  terms_version TEXT NOT NULL DEFAULT '1.0',
  terms_content_hash TEXT,
  accepted INTEGER NOT NULL DEFAULT 1,
  accepted_at TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
