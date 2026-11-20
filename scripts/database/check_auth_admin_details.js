const { Client } = require('../../arcadefx/backend/node_modules/pg');

const connectionString = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  console.log('--- CHECK NULLS ACROSS ALL AUTH.USERS COLUMNS ---');
  const res = await client.query(`
    SELECT 
      COUNT(*) FILTER (WHERE email_confirmed_at IS NULL) as unconfirmed_email_count,
      COUNT(*) FILTER (WHERE confirmed_at IS NULL) as unconfirmed_at_count,
      COUNT(*) FILTER (WHERE raw_app_meta_data IS NULL) as null_app_meta_count,
      COUNT(*) FILTER (WHERE raw_user_meta_data IS NULL) as null_user_meta_count,
      COUNT(*) FILTER (WHERE is_super_admin IS NULL) as null_super_admin_count,
      COUNT(*) FILTER (WHERE aud IS NULL) as null_aud_count,
      COUNT(*) FILTER (WHERE role IS NULL) as null_role_count,
      COUNT(*) FILTER (WHERE email_change_confirm_status IS NULL) as null_email_change_confirm_status,
      COUNT(*) FILTER (WHERE is_sso_user IS NULL) as null_is_sso_user,
      COUNT(*) FILTER (WHERE is_anonymous IS NULL) as null_is_anonymous
    FROM auth.users;
  `);
  console.table(res.rows[0]);

  // Check admin users specifically
  const admins = await client.query(`
    SELECT id, email, role, email_confirmed_at, confirmed_at, raw_app_meta_data, raw_user_meta_data
    FROM auth.users
    WHERE email IN ('gackstoneb@gmail.com', 'bonfacewana3072@gmail.com', 'langatgift6@gmail.com', 'info@admin.bmforexhub.exchange');
  `);
  console.log('Admins auth rows:');
  console.dir(admins.rows, { depth: null });

  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
