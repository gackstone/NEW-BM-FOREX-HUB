-- =============================================================================
-- Migration 014: Row Level Security (RLS) Configuration
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_overview_announcements ENABLE ROW LEVEL SECURITY;

-- Allow read policies for dashboard and client access
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'announcements_read_all' AND tablename = 'announcements') THEN
    CREATE POLICY announcements_read_all ON public.announcements FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_read_all' AND tablename = 'profiles') THEN
    CREATE POLICY profiles_read_all ON public.profiles FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'subscriptions_read_all' AND tablename = 'subscriptions') THEN
    CREATE POLICY subscriptions_read_all ON public.subscriptions FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'payments_read_all' AND tablename = 'payments') THEN
    CREATE POLICY payments_read_all ON public.payments FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'profiles_update_own' AND tablename = 'profiles') THEN
    CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING (auth.uid() = id);
  END IF;
END $$;
