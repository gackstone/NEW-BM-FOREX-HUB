const { Client } = require('../../arcadefx/backend/node_modules/pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres', 
  ssl: { rejectUnauthorized: false } 
});

async function checkPass() {
  await client.connect();
  const res = await client.query(`
    SELECT id, email, encrypted_password IS NOT NULL as has_password, email_confirmed_at
    FROM auth.users
    WHERE email IN ('gackstoneb@gmail.com', 'bonfacewana3072@gmail.com', 'langatgift6@gmail.com');
  `);
  console.log(res.rows);
  await client.end();
}
checkPass().catch(console.error);
