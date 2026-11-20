-- =============================================================================
-- Migration 007: KYC & Didit Verification Schema
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.kyc_verifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  verification_type TEXT NOT NULL DEFAULT 'Identity + Liveness',
  document_type TEXT,
  document_country TEXT,
  full_name TEXT,
  date_of_birth TEXT,
  id_number TEXT,
  verification_url TEXT,
  vendor_reference TEXT,
  decision TEXT,
  rejection_reasons TEXT,
  ip_address TEXT,
  user_agent TEXT,
  submitted_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.kyc_webhook_logs (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  event_type TEXT,
  session_id TEXT,
  user_id TEXT,
  payload TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.kyc_audit_logs (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  user_id TEXT,
  action TEXT,
  details TEXT,
  admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
