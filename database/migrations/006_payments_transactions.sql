-- =============================================================================
-- Migration 006: Payments & Transaction Records
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  merchant_txn_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  amount REAL NOT NULL,
  amount_usd REAL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_method TEXT NOT NULL DEFAULT 'manual',
  billing_provider TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'pending',
  provider_charge_id TEXT,
  provider_payment_intent_id TEXT,
  failure_reason TEXT,
  raw_webhook TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  amount_kes REAL,
  phone TEXT,
  fingo_txn_id TEXT,
  processor_ref TEXT
);

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS amount_kes REAL;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS fingo_txn_id TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS processor_ref TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS raw_webhook TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS failure_reason TEXT;
