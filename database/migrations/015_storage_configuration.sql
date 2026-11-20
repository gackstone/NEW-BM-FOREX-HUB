-- =============================================================================
-- Migration 015: Storage Buckets Configuration
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('avatars', 'avatars', true),
  ('kyc-documents', 'kyc-documents', false),
  ('signals-media', 'signals-media', true)
ON CONFLICT (id) DO NOTHING;
