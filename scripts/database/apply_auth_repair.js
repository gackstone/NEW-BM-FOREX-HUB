const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  console.log('Connected to PostgreSQL.');

  // 1. Repair NULL string/token columns in auth.users
  console.log('1. Repairing NULL string and token columns in auth.users...');
  const repairUsers = await client.query(`
    UPDATE auth.users
    SET 
      confirmation_token = COALESCE(confirmation_token, ''),
      recovery_token = COALESCE(recovery_token, ''),
      email_change_token_new = COALESCE(email_change_token_new, ''),
      email_change = COALESCE(email_change, ''),
      phone_change = COALESCE(phone_change, ''),
      phone_change_token = COALESCE(phone_change_token, ''),
      email_change_token_current = COALESCE(email_change_token_current, ''),
      reauthentication_token = COALESCE(reauthentication_token, ''),
      email_change_confirm_status = COALESCE(email_change_confirm_status, 0),
      is_sso_user = COALESCE(is_sso_user, false),
      is_anonymous = COALESCE(is_anonymous, false),
      is_super_admin = COALESCE(is_super_admin, false),
      aud = COALESCE(aud, 'authenticated'),
      role = COALESCE(role, 'authenticated'),
      raw_app_meta_data = COALESCE(raw_app_meta_data, '{"provider":"email","providers":["email"]}'::jsonb),
      raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb);
  `);
  console.log(`Updated ${repairUsers.rowCount} rows in auth.users.`);

  // 2. Optimize is_admin to prevent RLS recursion
  console.log('2. Updating is_admin function to prevent RLS recursion...');
  await client.query(`
    CREATE OR REPLACE FUNCTION public.is_admin()
    RETURNS boolean
    LANGUAGE plpgsql
    STABLE
    SECURITY DEFINER
    SET search_path = public, auth, pg_temp
    AS $$
    BEGIN
      -- 1. Fast check from JWT token claim without DB query
      IF (auth.jwt() -> 'user_metadata' ->> 'role') IN ('admin', 'superadmin') THEN
        RETURN true;
      END IF;

      -- 2. Fast check for permanent admin emails from JWT
      IF lower(COALESCE(auth.jwt() ->> 'email', '')) IN (
        'info@admin.bmforexhub.exchange',
        'gackstoneb@gmail.com',
        'bonfacewana3072@gmail.com',
        'langatgift6@gmail.com'
      ) THEN
        RETURN true;
      END IF;

      -- 3. Check directly on auth.users (RLS-free table, eliminates recursion on public.profiles)
      RETURN EXISTS (
        SELECT 1 FROM auth.users
        WHERE id = auth.uid() AND (
          raw_user_meta_data->>'role' IN ('admin', 'superadmin')
          OR lower(email) IN (
            'info@admin.bmforexhub.exchange',
            'gackstoneb@gmail.com',
            'bonfacewana3072@gmail.com',
            'langatgift6@gmail.com'
          )
        )
      );
    END;
    $$;

    GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
  `);
  console.log('is_admin function updated.');

  // 3. Ensure get_email_by_username permissions and schema usage
  console.log('3. Granting permissions on RPCs and public schema...');
  await client.query(`
    GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO anon, authenticated, service_role;
    GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics(integer, text) TO anon, authenticated, service_role;
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role, authenticator;
  `);
  console.log('Permissions granted.');

  // 4. Verify NULL counts in auth.users now
  const verifyRes = await client.query(`
    SELECT 
      COUNT(*) FILTER (WHERE confirmation_token IS NULL) as null_confirmation,
      COUNT(*) FILTER (WHERE recovery_token IS NULL) as null_recovery,
      COUNT(*) FILTER (WHERE email_change_token_new IS NULL) as null_email_new,
      COUNT(*) FILTER (WHERE email_change IS NULL) as null_email_change,
      COUNT(*) FILTER (WHERE is_super_admin IS NULL) as null_super_admin
    FROM auth.users;
  `);
  console.log('\n--- VERIFICATION OF NULL COUNTS IN auth.users ---');
  console.table(verifyRes.rows[0]);

  await client.end();
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
