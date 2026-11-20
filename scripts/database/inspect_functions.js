const { Client } = require('../../arcadefx/backend/node_modules/pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres', 
  ssl: { rejectUnauthorized: false } 
});

async function checkFunc() {
  await client.connect();
  const res = await client.query(`
    SELECT routine_name 
    FROM information_schema.routines 
    WHERE routine_schema = 'public'
    ORDER BY routine_name;
  `);
  console.log('Public functions:\n', res.rows.map(r => r.routine_name).join(', '));
  await client.end();
}
checkFunc().catch(console.error);
