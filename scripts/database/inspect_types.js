const { Client } = require('../../arcadefx/backend/node_modules/pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres', 
  ssl: { rejectUnauthorized: false } 
});

async function main() {
  await client.connect();
  const res = await client.query(`SELECT created_at FROM public.payments LIMIT 3;`);
  console.log('payments sample created_at:', res.rows);
  await client.end();
}
main().catch(console.error);
