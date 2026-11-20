const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- AUTH SCHEMA TABLES OWNER & ACL ---');
  const acl = await client.query(`
    SELECT c.relname, pg_get_userbyid(c.relowner) AS owner, c.relacl
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'auth'
    ORDER BY c.relname;
  `);
  console.table(acl.rows);

  console.log('--- ROLES & MEMBERSHIPS ---');
  const roles = await client.query(`
    SELECT r.rolname, r.rolsuper, r.rolinherit, r.rolcreaterole, r.rolcreatedb, r.rolcanlogin, r.rolbypassrls,
           ARRAY(SELECT b.rolname FROM pg_auth_members m JOIN pg_roles b ON (m.roleid = b.oid) WHERE m.member = r.oid) as memberof
    FROM pg_roles r
    WHERE r.rolname IN ('postgres', 'authenticator', 'anon', 'authenticated', 'service_role', 'supabase_auth_admin', 'supabase_admin')
    ORDER BY r.rolname;
  `);
  console.table(roles.rows);

  console.log('--- TEST SUPABASE_AUTH_ADMIN ACCESS ---');
  try {
    const testRes = await client.query(`
      SET ROLE supabase_auth_admin;
      SELECT count(*) FROM auth.users;
      RESET ROLE;
    `);
    console.log('supabase_auth_admin SELECT auth.users successful!');
  } catch (e) {
    console.error('supabase_auth_admin query FAILED:', e.message);
  }

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
