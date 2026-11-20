const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- INSPECT auth.identities NULLS ---');
  const cols = await client.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'auth' AND table_name = 'identities'
    ORDER BY ordinal_position;
  `);
  console.table(cols.rows);

  const nullChecks = cols.rows.map(c => `COUNT(*) FILTER (WHERE ${c.column_name} IS NULL) as "${c.column_name}"`);
  const countRes = await client.query(`SELECT ${nullChecks.join(', ')} FROM auth.identities;`);
  console.table(countRes.rows[0]);

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
