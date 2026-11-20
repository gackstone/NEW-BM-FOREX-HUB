const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- CHECK get_admin_dashboard_analytics ---');
  const func = await client.query(`
    SELECT proname, prosecdef, prosrc
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE p.proname = 'get_admin_dashboard_analytics';
  `);
  if (func.rows.length === 0) {
    console.log('Function get_admin_dashboard_analytics DOES NOT EXIST!');
  } else {
    console.log('Function exists:', func.rows[0]);
  }

  // Check all RPC functions in public schema
  const rpcs = await client.query(`
    SELECT proname, prosecdef
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
    ORDER BY proname;
  `);
  console.log('\nAll public functions count:', rpcs.rows.length);
  console.table(rpcs.rows);

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
