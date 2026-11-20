const { Client } = require('../../arcadefx/backend/node_modules/pg');

const client = new Client({
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function inspectAuth() {
  await client.connect();
  console.log('--- Connected to Supabase ---');

  // 1. Triggers on auth schema
  const authTriggers = await client.query(`
    SELECT 
      tgname as trigger_name,
      relname as table_name,
      proname as function_name,
      nspname as schema_name,
      tgenabled as enabled
    FROM pg_trigger tg
    JOIN pg_class c ON c.oid = tg.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = tg.tgfoid
    WHERE n.nspname IN ('auth', 'public')
    ORDER BY nspname, relname, tgname;
  `);
  console.log('Triggers on auth & public:');
  console.table(authTriggers.rows);

  // 2. Check auth hooks or custom settings
  const authSettings = await client.query(`
    SELECT name, setting FROM pg_settings WHERE name LIKE '%auth%' OR name LIKE '%hook%';
  `);
  console.log('Auth-related settings:', authSettings.rows);

  // 3. Inspect definition of triggers on auth.users
  const userTriggersDef = await client.query(`
    SELECT 
      tg.tgname,
      p.proname,
      pg_get_functiondef(p.oid) as function_def
    FROM pg_trigger tg
    JOIN pg_class c ON c.oid = tg.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = tg.tgfoid
    WHERE n.nspname = 'auth' AND c.relname = 'users';
  `);
  for (const row of userTriggersDef.rows) {
    console.log(`\n=== Function for trigger ${row.tgname} (${row.proname}) ===`);
    console.log(row.function_def);
  }

  // 4. Check admin accounts in auth.users and profiles
  const adminUsers = await client.query(`
    SELECT u.id, u.email, u.raw_user_meta_data, u.last_sign_in_at, u.confirmed_at, p.role
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE u.email IN ('bonfacewana3072@gmail.com', 'langatgift6@gmail.com', 'gackstoneb@gmail.com', 'info@admin.bmforexhub.exchange')
       OR p.role = 'admin'
       OR (u.raw_user_meta_data->>'role') = 'admin';
  `);
  console.log('\nAdmin users in auth.users & profiles:');
  console.table(adminUsers.rows);

  await client.end();
}

inspectAuth().catch(console.error);
