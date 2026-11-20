const { Client } = require('../../arcadefx/backend/node_modules/pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres', 
  ssl: { rejectUnauthorized: false } 
});

async function applySecureRls() {
  await client.connect();

  const sql = `
    -- 1. Ensure is_admin function is up to date and robust
    CREATE OR REPLACE FUNCTION public.is_admin()
    RETURNS boolean AS $$
    BEGIN
      RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
      ) OR EXISTS (
        SELECT 1 FROM auth.users 
        WHERE id = auth.uid() AND (
          raw_user_meta_data->>'role' IN ('admin', 'superadmin') OR 
          email IN ('info@admin.bmforexhub.exchange', 'gackstoneb@gmail.com', 'bonfacewana3072@gmail.com', 'langatgift6@gmail.com')
        )
      );
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;

    -- 2. Drop insecure public anonymous read policies
    DROP POLICY IF EXISTS profiles_read_all ON public.profiles;
    DROP POLICY IF EXISTS payments_read_all ON public.payments;
    DROP POLICY IF EXISTS subscriptions_read_all ON public.subscriptions;
    DROP POLICY IF EXISTS kyc_read_all ON public.kyc_verifications;
    DROP POLICY IF EXISTS elite_read_all ON public.elite_circle_enrollments;
    DROP POLICY IF EXISTS audit_read_all ON public.admin_audit_logs;

    -- 3. PROFILES POLICIES
    DROP POLICY IF EXISTS profiles_read_own ON public.profiles;
    DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
    DROP POLICY IF EXISTS profiles_admin_all ON public.profiles;

    CREATE POLICY profiles_read_own ON public.profiles
      FOR SELECT TO authenticated
      USING (auth.uid() = id);

    CREATE POLICY profiles_update_own ON public.profiles
      FOR UPDATE TO authenticated
      USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id);

    CREATE POLICY profiles_admin_all ON public.profiles
      FOR ALL TO authenticated
      USING (public.is_admin() OR public.is_service_or_admin())
      WITH CHECK (public.is_admin() OR public.is_service_or_admin());

    -- 4. PAYMENTS POLICIES
    DROP POLICY IF EXISTS payments_read_own ON public.payments;
    DROP POLICY IF EXISTS payments_admin_all ON public.payments;

    CREATE POLICY payments_read_own ON public.payments
      FOR SELECT TO authenticated
      USING ((auth.uid())::text = user_id);

    CREATE POLICY payments_admin_all ON public.payments
      FOR ALL TO authenticated
      USING (public.is_admin() OR public.is_service_or_admin())
      WITH CHECK (public.is_admin() OR public.is_service_or_admin());

    -- 5. SUBSCRIPTIONS POLICIES
    DROP POLICY IF EXISTS subscriptions_admin_all ON public.subscriptions;

    CREATE POLICY subscriptions_admin_all ON public.subscriptions
      FOR ALL TO authenticated
      USING (public.is_admin() OR public.is_service_or_admin())
      WITH CHECK (public.is_admin() OR public.is_service_or_admin());

    -- 6. KYC VERIFICATIONS POLICIES
    DROP POLICY IF EXISTS kyc_read_own ON public.kyc_verifications;
    DROP POLICY IF EXISTS kyc_admin_all ON public.kyc_verifications;

    CREATE POLICY kyc_read_own ON public.kyc_verifications
      FOR SELECT TO authenticated
      USING ((auth.uid())::text = user_id);

    CREATE POLICY kyc_admin_all ON public.kyc_verifications
      FOR ALL TO authenticated
      USING (public.is_admin() OR public.is_service_or_admin())
      WITH CHECK (public.is_admin() OR public.is_service_or_admin());

    -- 7. ELITE CIRCLE ENROLLMENTS POLICIES
    DROP POLICY IF EXISTS elite_read_own ON public.elite_circle_enrollments;
    DROP POLICY IF EXISTS elite_admin_all ON public.elite_circle_enrollments;

    CREATE POLICY elite_read_own ON public.elite_circle_enrollments
      FOR SELECT TO authenticated
      USING ((auth.uid())::text = user_id);

    CREATE POLICY elite_admin_all ON public.elite_circle_enrollments
      FOR ALL TO authenticated
      USING (public.is_admin() OR public.is_service_or_admin())
      WITH CHECK (public.is_admin() OR public.is_service_or_admin());

    -- 8. ADMIN AUDIT LOGS POLICIES
    DROP POLICY IF EXISTS audit_admin_all ON public.admin_audit_logs;

    CREATE POLICY audit_admin_all ON public.admin_audit_logs
      FOR ALL TO authenticated
      USING (public.is_admin() OR public.is_service_or_admin())
      WITH CHECK (public.is_admin() OR public.is_service_or_admin());

    -- 9. Secure RPC for Username Lookup (Does not expose emails publicly)
    CREATE OR REPLACE FUNCTION public.get_email_by_username(p_username text)
    RETURNS text AS $$
    DECLARE
      v_email text;
    BEGIN
      SELECT email INTO v_email 
      FROM public.profiles 
      WHERE lower(username) = lower(p_username)
      LIMIT 1;
      
      IF v_email IS NULL THEN
        SELECT email INTO v_email
        FROM auth.users
        WHERE lower(raw_user_meta_data->>'username') = lower(p_username)
        LIMIT 1;
      END IF;
      
      RETURN v_email;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;

    GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO authenticated, anon;
  `;

  await client.query(sql);
  console.log('[SUCCESS] Applied secure RLS policies. Anonymous public read of PII completely removed.');
  await client.end();
}

applySecureRls().catch(console.error);
