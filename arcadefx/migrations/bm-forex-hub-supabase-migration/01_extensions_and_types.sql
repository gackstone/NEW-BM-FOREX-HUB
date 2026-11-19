-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 01: PostgreSQL Extensions & Domain Types
-- Execution Order: 01
-- Dependencies: 00_pre_migration_checks.sql
-- Safety: IDEMPOTENT (CREATE EXTENSION IF NOT EXISTS & conditional enum blocks)
-- Objective: Ensure cryptographic extensions and domain enums required by
--            BM Forex Hub are available in ArcadeFX's Supabase project.
-- =============================================================================

-- 1. Enable Core Cryptographic Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Domain Types & Enums
-- Uses idempotent DO $$ BEGIN ... EXCEPTION blocks so they can be run repeatedly without error.

-- 2.1 Crypto Transaction Type ('BUY', 'SELL')
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'crypto_txn_type') THEN
        CREATE TYPE crypto_txn_type AS ENUM ('BUY', 'SELL');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 2.2 Crypto Transaction Status
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'crypto_txn_status') THEN
        CREATE TYPE crypto_txn_status AS ENUM (
            'PENDING_PAYMENT',
            'PAYMENT_PROCESSING',
            'PAYMENT_CONFIRMED',
            'SETTLEMENT_PENDING',
            'COMPLETED',
            'FAILED',
            'CANCELLED',
            'REFUNDED'
        );
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 2.3 Crypto Asset Kind ('CRYPTO', 'FIAT')
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'crypto_asset_kind') THEN
        CREATE TYPE crypto_asset_kind AS ENUM ('CRYPTO', 'FIAT');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 2.4 Crypto Wallet Status ('PENDING', 'ACTIVE', 'DISABLED')
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'crypto_wallet_status') THEN
        CREATE TYPE crypto_wallet_status AS ENUM ('PENDING', 'ACTIVE', 'DISABLED');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 2.5 Email Queue Processing Status
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'email_queue_status') THEN
        CREATE TYPE email_queue_status AS ENUM ('queued', 'processing', 'completed', 'failed', 'cancelled');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 2.6 Live Mentorship Class Status
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'class_live_status') THEN
        CREATE TYPE class_live_status AS ENUM ('scheduled', 'in_progress', 'ended', 'cancelled');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;
