const { Client } = require('../../arcadefx/backend/node_modules/pg');
const client = new Client({ 
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres', 
  ssl: { rejectUnauthorized: false } 
});

async function checkSpecific() {
  await client.connect();
  const res = await client.query(`
    SELECT tablename, policyname, roles, cmd, qual, with_check 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename IN ('profiles', 'subscriptions', 'payments', 'kyc_verifications', 'admin_audit_logs', 'elite_circle_enrollments')
    ORDER BY tablename, policyname;
  `);
  console.log(JSON.stringify(res.rows, null, 2));
  await client.end();
}
checkSpecific().catch(console.error);
