-- =============================================================================
-- BM FOREX HUB -> ARCADEFX SUPABASE INFRASTRUCTURE TRANSFER
-- File 05: Database Triggers & Automation Hooks
-- Execution Order: 05
-- Dependencies: 04_functions_and_procedures.sql
-- Safety: IDEMPOTENT (DROP TRIGGER IF EXISTS followed by CREATE TRIGGER)
-- =============================================================================

-- =============================================================================
-- 1. Auth Registration Hook: auth.users -> public.profiles
-- =============================================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- 2. Automatic Timestamp Updates on Core Tables
-- =============================================================================

-- Profiles
DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Subscriptions
DROP TRIGGER IF EXISTS set_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER set_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Payments
DROP TRIGGER IF EXISTS set_payments_updated_at ON public.payments;
CREATE TRIGGER set_payments_updated_at
    BEFORE UPDATE ON public.payments
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Crypto Transactions
DROP TRIGGER IF EXISTS set_crypto_transactions_updated_at ON public.crypto_transactions;
CREATE TRIGGER set_crypto_transactions_updated_at
    BEFORE UPDATE ON public.crypto_transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Crypto Wallets
DROP TRIGGER IF EXISTS set_crypto_wallets_updated_at ON public.crypto_wallets;
CREATE TRIGGER set_crypto_wallets_updated_at
    BEFORE UPDATE ON public.crypto_wallets
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Live Classes
DROP TRIGGER IF EXISTS set_live_classes_updated_at ON public.live_classes;
CREATE TRIGGER set_live_classes_updated_at
    BEFORE UPDATE ON public.live_classes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Copy Traders
DROP TRIGGER IF EXISTS set_copy_traders_updated_at ON public.copy_traders;
CREATE TRIGGER set_copy_traders_updated_at
    BEFORE UPDATE ON public.copy_traders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Indicator Subscriptions
DROP TRIGGER IF EXISTS set_indicator_subscriptions_updated_at ON public.indicator_subscriptions;
CREATE TRIGGER set_indicator_subscriptions_updated_at
    BEFORE UPDATE ON public.indicator_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Elite Circle Enrollments
DROP TRIGGER IF EXISTS set_elite_circle_enrollments_updated_at ON public.elite_circle_enrollments;
CREATE TRIGGER set_elite_circle_enrollments_updated_at
    BEFORE UPDATE ON public.elite_circle_enrollments
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- KYC Verifications
DROP TRIGGER IF EXISTS set_kyc_verifications_updated_at ON public.kyc_verifications;
CREATE TRIGGER set_kyc_verifications_updated_at
    BEFORE UPDATE ON public.kyc_verifications
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Articles & CMS Content
DROP TRIGGER IF EXISTS set_articles_updated_at ON public.articles;
CREATE TRIGGER set_articles_updated_at
    BEFORE UPDATE ON public.articles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_market_posts_updated_at ON public.market_posts;
CREATE TRIGGER set_market_posts_updated_at
    BEFORE UPDATE ON public.market_posts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();
