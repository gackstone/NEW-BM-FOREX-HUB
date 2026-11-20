const { Client } = require('C:/Users/Gackstone_Baraka/Downloads/NEW BM FOREX HUB/arcadefx/backend/node_modules/pg');
const fs = require('fs');
const path = require('path');

const connectionString = "postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres";
const backupDir = 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\database\\backups';

async function migrateRemaining() {
  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  await client.connect();

  console.log('=== MIGRATING REMAINING DATA (KYC, SQLITE, CMS, PROFILES) ===\n');

  // Alter tables to support any extra fields if desired
  await client.query(`
    ALTER TABLE public.kyc_verifications 
      ADD COLUMN IF NOT EXISTS verification_url TEXT,
      ADD COLUMN IF NOT EXISTS completed_at TEXT;
  `);

  // 1. SUBSCRIPTIONS CHECK
  console.log('[1/5] Checking subscriptions & payments status...');
  const subsCount = await client.query('SELECT count(*) FROM public.subscriptions;');
  const payCount = await client.query('SELECT count(*) FROM public.payments;');
  console.log(`Current destination subscriptions: ${subsCount.rows[0].count}`);
  console.log(`Current destination payments: ${payCount.rows[0].count}`);

  // 2. KYC VERIFICATIONS & SQLITE LOGS
  console.log('\n[2/5] Migrating KYC and SQLite data...');
  const sqliteTables = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_sqlite_tables.json'), 'utf8'));

  if (sqliteTables.kyc_verifications && sqliteTables.kyc_verifications.length > 0) {
    let insertedKyc = 0;
    for (const k of sqliteTables.kyc_verifications) {
      const userExists = await client.query(`SELECT 1 FROM public.users WHERE id = $1;`, [k.user_id]);
      if (userExists.rows.length === 0) {
        await client.query(`
          INSERT INTO public.users (id, email, first_name, last_name, role)
          VALUES ($1, $2, 'Trader', 'Alpha', 'trader')
          ON CONFLICT (id) DO NOTHING;
        `, [k.user_id, `${k.user_id}@placeholder.bmforexhub.exchange`]);
      }

      await client.query(`
        INSERT INTO public.kyc_verifications (
          id, user_id, session_id, vendor_data, status, workflow_id, decision,
          failure_reason, raw_payload, verification_url, completed_at, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
        ) ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          decision = EXCLUDED.decision,
          updated_at = EXCLUDED.updated_at;
      `, [
        k.id,
        k.user_id,
        k.session_id,
        k.vendor_data || k.user_id,
        k.status || 'Pending',
        k.workflow_id || null,
        k.decision || null,
        k.decline_reasons || null,
        JSON.stringify(k),
        k.verification_url || null,
        k.completed_at || null,
        k.created_at || new Date().toISOString(),
        k.updated_at || k.created_at || new Date().toISOString()
      ]);
      insertedKyc++;
    }
    console.log(`Successfully migrated ${insertedKyc} KYC verification records.`);
  }

  // Elite Circle Enrollments
  if (sqliteTables.elite_circle_enrollments && sqliteTables.elite_circle_enrollments.length > 0) {
    let insertedElite = 0;
    for (const e of sqliteTables.elite_circle_enrollments) {
      const userExists = await client.query(`SELECT 1 FROM public.users WHERE id = $1;`, [e.user_id]);
      if (userExists.rows.length === 0) {
        await client.query(`
          INSERT INTO public.users (id, email, first_name, last_name, role)
          VALUES ($1, $2, 'Trader', 'Alpha', 'trader')
          ON CONFLICT (id) DO NOTHING;
        `, [e.user_id, `${e.user_id}@placeholder.bmforexhub.exchange`]);
      }

      await client.query(`
        INSERT INTO public.elite_circle_enrollments (
          id, user_id, member_name, id_passport_number, phone, email, country,
          investment_amount, currency, payment_reference, investment_start_date,
          expected_cycle_completion_date, terms_version, terms_content_hash,
          accepted, accepted_at, notes, status, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
        ) ON CONFLICT (id) DO NOTHING;
      `, [
        e.id, e.user_id, e.member_name, e.id_passport_number, e.phone, e.email, e.country,
        e.investment_amount, e.currency || 'USD', e.payment_reference, e.investment_start_date,
        e.expected_cycle_completion_date, e.terms_version || '1.0', e.terms_content_hash,
        e.accepted || 1, e.accepted_at, e.notes, e.status || 'ACTIVE',
        e.created_at || new Date().toISOString(), e.updated_at || e.created_at || new Date().toISOString()
      ]);
      insertedElite++;
    }
    console.log(`Successfully migrated ${insertedElite} Elite Circle enrollments.`);
  }

  // Admin Audit Logs
  if (sqliteTables.admin_audit_logs && sqliteTables.admin_audit_logs.length > 0) {
    let insertedAudit = 0;
    for (const a of sqliteTables.admin_audit_logs) {
      const detailsJson = JSON.stringify({
        admin_user: a.admin_user || null,
        details: a.details || null,
        granted_plan: a.granted_plan || null,
        old_status: a.old_status || null,
        new_status: a.new_status || null,
        result: a.result || null
      });

      await client.query(`
        INSERT INTO public.admin_audit_logs (
          id, admin_id, action, target_type, target_id, details, ip_address, created_at
        ) VALUES (
          $1, $2, $3, 'user', $4, $5::jsonb, $6, $7::timestamptz
        ) ON CONFLICT (id) DO NOTHING;
      `, [
        a.id,
        a.admin_id || 'admin',
        a.action || 'AUDIT',
        a.user_id || null,
        detailsJson,
        a.ip_address || '127.0.0.1',
        a.created_at || new Date().toISOString()
      ]);
      insertedAudit++;
    }
    console.log(`Successfully migrated ${insertedAudit} Admin audit logs.`);
  }

  // 3. ANNOUNCEMENTS & CMS
  console.log('\n[3/5] Migrating announcements...');
  const annRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_announcements.json'), 'utf8'));
  for (const an of annRaw) {
    await client.query(`
      INSERT INTO public.announcements (id, title, message, status, category, target_audience, created_at, updated_at)
      VALUES ($1::uuid, $2, $3, $4, 'general', 'all', $5::timestamptz, $5::timestamptz)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        message = EXCLUDED.message,
        status = EXCLUDED.status;
    `, [
      an.id,
      an.title,
      an.message,
      (an.active === false || an.active === 0) ? 'inactive' : 'active',
      an.created_at || new Date().toISOString()
    ]);
  }

  const moAnnRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_market_overview_announcements.json'), 'utf8'));
  for (const mo of moAnnRaw) {
    await client.query(`
      INSERT INTO public.market_overview_announcements (
        id, title, description, button_text, button_link, bg_color, priority, status, created_at, updated_at
      ) VALUES (
        $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9::timestamptz, $10::timestamptz
      ) ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        status = EXCLUDED.status;
    `, [
      mo.id, mo.title, mo.description, mo.button_text, mo.button_link, mo.bg_color,
      mo.priority || 1, mo.status || 'active', mo.created_at || new Date().toISOString(), mo.updated_at || new Date().toISOString()
    ]);
  }
  console.log(`Successfully migrated ${annRaw.length} announcements + ${moAnnRaw.length} market overview announcements.`);

  // 4. UPDATE PROFILES DETAILS FROM SOURCE PROFILES
  console.log('\n[4/5] Updating full profile details (phone, first_name, last_name, country_code)...');
  const profilesRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_profiles.json'), 'utf8'));
  
  // Batch updates in transactions of 100
  const batchSize = 100;
  for (let i = 0; i < profilesRaw.length; i += batchSize) {
    const batch = profilesRaw.slice(i, i + batchSize);
    await client.query('BEGIN');
    for (const p of batch) {
      await client.query(`
        UPDATE public.profiles SET
          username = COALESCE($2, username),
          first_name = COALESCE($3, first_name),
          last_name = COALESCE($4, last_name),
          email = COALESCE($5, email),
          phone = COALESCE($6, phone),
          phone_number = COALESCE($7, phone_number),
          country_code = COALESCE($8, country_code),
          role = COALESCE($9, role),
          status = COALESCE($10, status),
          updated_at = now()
        WHERE id = $1::uuid;
      `, [
        p.id,
        p.username,
        p.first_name,
        p.last_name,
        p.email,
        p.phone,
        p.phone_number || p.phone,
        p.country_code || '+254',
        p.role || 'user',
        p.status || 'active'
      ]);
    }
    await client.query('COMMIT');
    process.stdout.write(`Updated profiles ${Math.min(i + batchSize, profilesRaw.length)}/${profilesRaw.length}\r`);
  }
  console.log(`\nUpdated details on ${profilesRaw.length} profiles successfully.\n`);

  // 5. FINAL RECONCILIATION SUMMARY
  console.log('[5/5] Compiling final destination counts...');
  const rAuth = await client.query(`SELECT count(*) FROM auth.users;`);
  const rProf = await client.query(`SELECT count(*) FROM public.profiles;`);
  const rUsers = await client.query(`SELECT count(*) FROM public.users;`);
  const rSubs = await client.query(`SELECT count(*) FROM public.subscriptions;`);
  const rPay = await client.query(`SELECT count(*) FROM public.payments;`);
  const rKyc = await client.query(`SELECT count(*) FROM public.kyc_verifications;`);
  const rElite = await client.query(`SELECT count(*) FROM public.elite_circle_enrollments;`);
  const rAudit = await client.query(`SELECT count(*) FROM public.admin_audit_logs;`);
  const rAnn = await client.query(`SELECT count(*) FROM public.announcements;`);
  const rMo = await client.query(`SELECT count(*) FROM public.market_overview_announcements;`);

  console.log('\n=============================================================');
  console.log('FINAL DESTINATION RECONCILED COUNTS:');
  console.log(`  auth.users:                     ${rAuth.rows[0].count} accounts`);
  console.log(`  public.profiles:                ${rProf.rows[0].count} profiles`);
  console.log(`  public.users:                   ${rUsers.rows[0].count} users`);
  console.log(`  public.subscriptions:           ${rSubs.rows[0].count} subscriptions`);
  console.log(`  public.payments:                ${rPay.rows[0].count} payments`);
  console.log(`  public.kyc_verifications:       ${rKyc.rows[0].count} verifications`);
  console.log(`  public.elite_circle_enrollments:${rElite.rows[0].count} enrollments`);
  console.log(`  public.admin_audit_logs:        ${rAudit.rows[0].count} audit logs`);
  console.log(`  public.announcements:           ${rAnn.rows[0].count} announcements`);
  console.log(`  public.market_announcements:    ${rMo.rows[0].count} announcements`);
  console.log('=============================================================\n');

  await client.end();
}

migrateRemaining().catch(e => {
  console.error('Migration remaining failure:', e);
  process.exit(1);
});
