const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- INSPECT auth.users COLUMNS & NULL COUNTS ---');
  // Get all columns of auth.users
  const colRes = await client.query(`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_schema = 'auth' AND table_name = 'users'
    ORDER BY ordinal_position;
  `);

  console.log(`Found ${colRes.rows.length} columns in auth.users.`);

  // Build null count query for text/varchar columns
  const nullChecks = colRes.rows
    .filter(c => ['character varying', 'text', 'character'].includes(c.data_type))
    .map(c => `COUNT(*) FILTER (WHERE ${c.column_name} IS NULL) as "${c.column_name}"`);

  const countQuery = `SELECT ${nullChecks.join(', ')} FROM auth.users;`;
  const countRes = await client.query(countQuery);
  console.log('\n--- NULL COUNTS FOR STRING COLUMNS IN auth.users ---');
  console.table(countRes.rows[0]);

  // Inspect the admin user specifically
  console.log('\n--- ADMIN USER ROW IN auth.users ---');
  const adminRes = await client.query(`
    SELECT id, email, confirmation_token, recovery_token, email_change_token_new, email_change,
           phone, phone_change, phone_change_token, email_change_token_current, reauthentication_token
    FROM auth.users
    WHERE email IN ('gackstoneb@gmail.com', 'info@admin.bmforexhub.exchange', 'bonfacewana3072@gmail.com')
  `);
  console.table(adminRes.rows);

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
