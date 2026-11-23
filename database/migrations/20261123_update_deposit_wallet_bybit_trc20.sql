-- ============================================================================
-- Migration: Update USDT (TRON TRC20) Deposit Wallet to Bybit Receiving Address
-- Date: 2026-11-23
-- ============================================================================
-- IMPORTANT:
--   1. Do NOT alter historical `crypto_payment_invoices` or `payments` rows.
--      Existing invoices retain the receiving_address and provider recorded at
--      the time they were created so accounting & TXID audits remain accurate.
--   2. Run the PRE-FLIGHT AUDIT queries first to inspect any active/pending
--      invoices still awaiting payment to the previous receiving wallet.
--   3. Apply the UP migration only when ready to switch the live DB config.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. PRE-FLIGHT AUDIT (READ-ONLY — run before applying migration)
-- ----------------------------------------------------------------------------
-- Check current stored wallet config:
SELECT key, value, updated_at
FROM crypto_payment_config
WHERE key IN ('receiving_wallet_address', 'network', 'token_contract', 'usdt_payments_enabled');

-- Flag any pending/open invoices referencing the previous receiving address
-- (wait for them to settle/expire or reconcile manually before retiring the old wallet):
SELECT id, user_id, plan_code, amount_usdt, receiving_address, status, expires_at, created_at
FROM crypto_payment_invoices
WHERE status IN ('CREATED', 'AWAITING_PAYMENT', 'PAYMENT_DETECTED', 'VERIFYING', 'MANUAL_REVIEW')
ORDER BY created_at DESC;

-- Count historical invoices and payments referencing legacy provider labels:
SELECT status, COUNT(*) AS invoice_count
FROM crypto_payment_invoices
GROUP BY status;

SELECT payment_provider, status, COUNT(*) AS payment_count
FROM payments
WHERE payment_method = 'crypto_usdt'
GROUP BY payment_provider, status;

-- ----------------------------------------------------------------------------
-- 1. UP MIGRATION (Switch active receiving wallet to Bybit TRON TRC20)
-- ----------------------------------------------------------------------------
-- Compatible with both PostgreSQL (Supabase) and SQLite:
INSERT INTO crypto_payment_config (key, value, updated_at)
VALUES ('receiving_wallet_address', 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3gt', CURRENT_TIMESTAMP)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO crypto_payment_config (key, value, updated_at)
VALUES ('network', 'TRON (TRC20)', CURRENT_TIMESTAMP)
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = CURRENT_TIMESTAMP;

-- ----------------------------------------------------------------------------
-- 2. ROLLBACK / DOWN MIGRATION (Restore previous receiving wallet if needed)
-- ----------------------------------------------------------------------------
-- Replace '<PREVIOUS_WALLET_ADDRESS>' with the value recorded from step 0:
--
-- INSERT INTO crypto_payment_config (key, value, updated_at)
-- VALUES ('receiving_wallet_address', '<PREVIOUS_WALLET_ADDRESS>', CURRENT_TIMESTAMP)
-- ON CONFLICT (key) DO UPDATE
-- SET value = EXCLUDED.value,
--     updated_at = CURRENT_TIMESTAMP;
