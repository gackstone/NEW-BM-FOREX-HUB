const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  const cols = await client.query(`
    SELECT column_name, data_type, column_default, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'auth' AND table_name = 'users'
    ORDER BY ordinal_position;
  `);
  console.table(cols.rows);

  // Check sample row of freshly created user vs migrated user
  const sample = await client.query(`
    SELECT * FROM auth.users LIMIT 2;
  `);
  console.log('Sample column keys in user row:', Object.keys(sample.rows[0]));

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
