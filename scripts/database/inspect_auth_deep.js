const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  console.log('Connected to PostgreSQL.');

  // 1. Inspect RLS policies on public tables
  console.log('\n--- RLS POLICIES ON PUBLIC TABLES ---');
  const rlsRes = await client.query(`
    SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname IN ('public', 'auth')
    ORDER BY tablename, policyname;
  `);
  console.table(rlsRes.rows.map(r => ({
    table: `${r.schemaname}.${r.tablename}`,
    policy: r.policyname,
    cmd: r.cmd,
    roles: Array.isArray(r.roles) ? r.roles.join(',') : String(r.roles || ''),
    qual: (r.qual || '').substring(0, 50),
    with_check: (r.with_check || '').substring(0, 50)
  })));

  // 2. Inspect is_admin and get_email_by_username definitions
  console.log('\n--- FUNCTION DEFINITIONS ---');
  const funcRes = await client.query(`
    SELECT proname, prosrc, prosecdef, proconfig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('public', 'auth')
      AND p.proname IN ('is_admin', 'get_email_by_username', 'handle_new_auth_user', 'check_is_admin', 'custom_access_token_hook')
  `);
  for (const f of funcRes.rows) {
    console.log(`\nFunction: ${f.proname} (security_definer: ${f.prosecdef}, config: ${JSON.stringify(f.proconfig)})`);
    console.log(f.prosrc);
  }

  // 3. Check schema permissions for anon, authenticated, supabase_auth_admin, authenticator
  console.log('\n--- SCHEMA USAGE PERMISSIONS ---');
  const permRes = await client.query(`
    SELECT nspname, rolname, has_schema_privilege(rolname, nspname, 'USAGE') as has_usage,
           has_schema_privilege(rolname, nspname, 'CREATE') as has_create
    FROM pg_namespace n
    CROSS JOIN (
      SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'authenticator', 'supabase_auth_admin', 'service_role')
    ) r
    WHERE nspname IN ('public', 'auth', 'extensions')
    ORDER BY nspname, rolname;
  `);
  console.table(permRes.rows);

  await client.end();
}

main().catch(err => {
  console.error('Inspection failed:', err);
  process.exit(1);
});
