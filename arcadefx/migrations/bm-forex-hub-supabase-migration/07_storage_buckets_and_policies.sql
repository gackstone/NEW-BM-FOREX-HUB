-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 07: Storage Buckets & S3 Object Access Policies
-- Execution Order: 07
-- Dependencies: 01_extensions_and_types.sql
-- Safety: IDEMPOTENT (INSERT ... ON CONFLICT DO NOTHING & conditional storage policies)
-- Important: Storage buckets establish security and upload permissions. Existing
--            physical files in legacy storage must be transferred via the
--            Supabase Storage API / S3 sync as documented in migration-report.md.
-- =============================================================================

-- =============================================================================
-- 1. Create Required Storage Buckets in storage.buckets
-- =============================================================================

-- 1.1 User Avatars (Public Read, Authenticated Write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars',
    true,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1.2 Market Overview Documents & PDFs (Public Read, Admin Write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'market-documents',
    'market-documents',
    true,
    20971520, -- 20 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1.3 KYC Verification Documents (Private, Tenant Isolated)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'kyc-documents',
    'kyc-documents',
    false,
    15728640, -- 15 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1.4 Trade Screenshots (Public Read, Authenticated Write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'trade-screenshots',
    'trade-screenshots',
    true,
    10485760, -- 10 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1.5 Payment & Invoicing Receipts (Private, Tenant Isolated)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'receipts',
    'receipts',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- =============================================================================
-- 2. Storage RLS Policies (storage.objects)
-- =============================================================================

-- NOTE: In Supabase, storage.objects has RLS enabled by default under the
-- supabase_storage_admin role. We do NOT run ALTER TABLE storage.objects
-- ENABLE ROW LEVEL SECURITY, which would fail with permission error 42501.

-- 2.1 Avatars Policies
DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
CREATE POLICY "Public can view avatars"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'avatars' AND
        (auth.uid()::text = (storage.foldername(name))[1] OR name LIKE (auth.uid()::text || '%'))
    );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'avatars' AND
        (auth.uid()::text = (storage.foldername(name))[1] OR name LIKE (auth.uid()::text || '%'))
    );

-- 2.2 Market Documents Policies
DROP POLICY IF EXISTS "Public can view market documents" ON storage.objects;
CREATE POLICY "Public can view market documents"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'market-documents');

-- 2.3 KYC Documents Policies (Strict Tenant Isolation)
DROP POLICY IF EXISTS "Users can view own KYC documents" ON storage.objects;
CREATE POLICY "Users can view own KYC documents"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'kyc-documents' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

DROP POLICY IF EXISTS "Users can upload own KYC documents" ON storage.objects;
CREATE POLICY "Users can upload own KYC documents"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'kyc-documents' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- 2.4 Receipts Policies
DROP POLICY IF EXISTS "Users can view own receipts" ON storage.objects;
CREATE POLICY "Users can view own receipts"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'receipts' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- 2.5 Trade Screenshots Policies
DROP POLICY IF EXISTS "Public can view trade screenshots" ON storage.objects;
CREATE POLICY "Public can view trade screenshots"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'trade-screenshots');

DROP POLICY IF EXISTS "Users can upload trade screenshots" ON storage.objects;
CREATE POLICY "Users can upload trade screenshots"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'trade-screenshots' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- 2.6 Service Role Full Access Across All Buckets
DROP POLICY IF EXISTS "Service role full access on storage" ON storage.objects;
CREATE POLICY "Service role full access on storage"
    ON storage.objects FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
