const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- FUNCTION OWNERS & DEFINITIONS ---');
  const funcs = await client.query(`
    SELECT p.proname, r.rolname as owner, p.prosecdef, p.prosrc
    FROM pg_proc p
    JOIN pg_roles r ON r.oid = p.proowner
    WHERE p.proname IN ('is_admin', 'is_service_or_admin', 'get_email_by_username', 'handle_new_auth_user')
  `);
  for (const f of funcs.rows) {
    console.log(`Function: ${f.proname}, Owner: ${f.owner}, SecDef: ${f.prosecdef}`);
    console.log(f.prosrc);
    console.log('-----------------------------------');
  }

  console.log('--- TABLE OWNERS & RLS STATUS ---');
  const tables = await client.query(`
    SELECT c.relname, r.rolname as owner, c.relrowsecurity, c.relforcerowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_roles r ON r.oid = c.relowner
    WHERE n.nspname = 'public' AND c.relname IN ('profiles', 'users', 'user_profiles')
  `);
  console.table(tables.rows);

  console.log('--- GRANTS ON AUTH SCHEMA TABLES ---');
  const authTableGrants = await client.query(`
    SELECT grantee, table_schema, table_name, privilege_type
    FROM information_schema.role_table_grants
    WHERE table_schema = 'auth' AND table_name IN ('users', 'identities', 'sessions', 'refresh_tokens')
    ORDER BY table_name, grantee;
  `);
  console.table(authTableGrants.rows);

  await client.end();
}

main().catch(err => {
  console.error('Inspection failed:', err);
  process.exit(1);
});
