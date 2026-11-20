const { Client } = require('../../arcadefx/backend/node_modules/pg');

const client = new Client({
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function inspectTrigger() {
  await client.connect();

  const res = await client.query(`
    SELECT 
      tgname,
      tgtype,
      tgenabled,
      pg_get_triggerdef(oid) as def
    FROM pg_trigger
    WHERE tgname = 'on_auth_user_created';
  `);

  console.log(res.rows);

  // Also check all triggers on auth.users
  const allAuthTriggers = await client.query(`
    SELECT 
      tg.tgname,
      pg_get_triggerdef(tg.oid) as def
    FROM pg_trigger tg
    JOIN pg_class c ON c.oid = tg.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'auth' AND c.relname = 'users';
  `);
  console.log('\nAll triggers on auth.users:');
  console.log(allAuthTriggers.rows);

  await client.end();
}

inspectTrigger().catch(console.error);
