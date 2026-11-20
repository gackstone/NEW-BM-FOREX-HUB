const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- AUTH USERS VS IDENTITIES COUNT ---');
  const userCount = await client.query('SELECT count(*) FROM auth.users;');
  const identCount = await client.query('SELECT count(*) FROM auth.identities;');
  console.log(`auth.users count: ${userCount.rows[0].count}`);
  console.log(`auth.identities count: ${identCount.rows[0].count}`);

  // Check if admin user has identity
  const adminIdent = await client.query(`
    SELECT i.* 
    FROM auth.identities i
    JOIN auth.users u ON u.id = i.user_id
    WHERE u.email IN ('gackstoneb@gmail.com', 'info@admin.bmforexhub.exchange', 'bonfacewana3072@gmail.com')
  `);
  console.log('Admin identities:', adminIdent.rows);

  // Check users missing identities
  const missingIdent = await client.query(`
    SELECT count(*) 
    FROM auth.users u
    LEFT JOIN auth.identities i ON i.user_id = u.id
    WHERE i.id IS NULL;
  `);
  console.log(`Users missing identities in auth.identities: ${missingIdent.rows[0].count}`);

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
