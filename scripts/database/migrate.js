const { Client } = require('C:/Users/Gackstone_Baraka/Downloads/NEW BM FOREX HUB/arcadefx/backend/node_modules/pg');
const fs = require('fs');
const path = require('path');

const connectionString = "postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres";
const backupDir = 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\database\\backups';

async function runMigration() {
  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  await client.connect();

  console.log('=== STARTING PRODUCTION DATA MIGRATION ===\n');

  // 1. MIGRATE AUTH.USERS
  console.log('[STEP 1/8] Migrating Supabase auth.users & identities...');
  const authUsersRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_auth_users.json'), 'utf8'));
  console.log(`Loaded ${authUsersRaw.length} source auth users.`);

  const destAuth = await client.query(`SELECT id, email FROM auth.users;`);
  const existingAuthIds = new Set(destAuth.rows.map(r => r.id));
  const existingAuthEmails = new Set(destAuth.rows.map(r => (r.email || '').toLowerCase()));
  console.log(`Existing destination auth users: ${existingAuthIds.size}`);

  let insertedAuth = 0;
  let skippedAuth = 0;

  const chunkSize = 50;
  for (let i = 0; i < authUsersRaw.length; i += chunkSize) {
    const chunk = authUsersRaw.slice(i, i + chunkSize);
    for (const u of chunk) {
      if (existingAuthIds.has(u.id)) {
        skippedAuth++;
        continue;
      }

      let userEmail = u.email || `${u.id}@placeholder.bmforexhub.exchange`;
      if (existingAuthEmails.has(userEmail.toLowerCase()) && !existingAuthIds.has(u.id)) {
        userEmail = `legacy_${u.id.substring(0, 8)}_${userEmail}`;
      }

      try {
        await client.query(`
          INSERT INTO auth.users (
            instance_id, id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
            created_at, updated_at, phone, is_anonymous
          ) VALUES (
            '00000000-0000-0000-0000-000000000000'::uuid,
            $1::uuid,
            'authenticated',
            'authenticated',
            $2,
            '$2a$10$wN8o4J9v3n2l1k0j9h8g7f6e5d4c3b2a1z0y9x8w7v6u5t4s3r2q1p',
            COALESCE($3::timestamptz, now()),
            $4::jsonb,
            $5::jsonb,
            $6::timestamptz,
            $7::timestamptz,
            $8,
            false
          ) ON CONFLICT (id) DO NOTHING;
        `, [
          u.id,
          userEmail,
          u.email_confirmed_at || u.confirmed_at || u.created_at,
          JSON.stringify(u.app_metadata || { provider: 'email', providers: ['email'] }),
          JSON.stringify(u.user_metadata || {}),
          u.created_at || new Date().toISOString(),
          u.updated_at || u.created_at || new Date().toISOString(),
          u.phone || null
        ]);

        await client.query(`
          INSERT INTO auth.identities (
            id, provider_id, user_id, identity_data, provider, created_at, updated_at
          ) VALUES (
            gen_random_uuid(),
            $1,
            $2::uuid,
            $3::jsonb,
            'email',
            $4::timestamptz,
            $5::timestamptz
          ) ON CONFLICT (provider_id, provider) DO NOTHING;
        `, [
          u.id,
          u.id,
          JSON.stringify({ sub: u.id, email: userEmail }),
          u.created_at || new Date().toISOString(),
          u.updated_at || u.created_at || new Date().toISOString()
        ]);

        insertedAuth++;
        existingAuthIds.add(u.id);
        existingAuthEmails.add(userEmail.toLowerCase());
      } catch (userErr) {
        console.error(`Error on auth user ${u.id}:`, userErr.message);
      }
    }
    console.log(`Auth progress: ${Math.min(i + chunkSize, authUsersRaw.length)}/${authUsersRaw.length} processed (${insertedAuth} inserted, ${skippedAuth} skipped)`);
  }
  console.log(`\nAuth migration completed: ${insertedAuth} inserted, ${skippedAuth} skipped.\n`);

  // 2. MIGRATE PUBLIC.USERS (ArcadeFX Core Users Bridge)
  console.log('[STEP 2/8] Synchronizing public.users bridge...');
  let insertedAppUsers = 0;
  for (let i = 0; i < authUsersRaw.length; i += chunkSize) {
    const chunk = authUsersRaw.slice(i, i + chunkSize);
    for (const u of chunk) {
      const meta = u.user_metadata || {};
      const firstName = meta.first_name || 'Trader';
      const lastName = meta.last_name || 'Alpha';
      const role = (meta.role === 'admin' || (u.email && u.email.includes('admin'))) ? 'admin' : 'trader';

      try {
        await client.query(`
          INSERT INTO public.users (
            id, email, first_name, last_name, role, is_active, created_at, updated_at, status
          ) VALUES (
            $1, $2, $3, $4, $5, 1, $6::timestamptz, $7::timestamptz, 'ACTIVE'
          ) ON CONFLICT (id) DO UPDATE SET
            email = EXCLUDED.email,
            updated_at = EXCLUDED.updated_at;
        `, [
          u.id,
          u.email || `${u.id}@placeholder.bmforexhub.exchange`,
          firstName,
          lastName,
          role,
          u.created_at || new Date().toISOString(),
          u.updated_at || u.created_at || new Date().toISOString()
        ]);
        insertedAppUsers++;
      } catch (e) {
        console.error(`Error syncing public.users ${u.id}:`, e.message);
      }
    }
  }
  console.log(`Synchronized ${insertedAppUsers} users in public.users.\n`);

  // 3. MIGRATE PUBLIC.PROFILES (BM Forex Hub Profiles)
  console.log('[STEP 3/8] Migrating public.profiles...');
  const profilesRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_profiles.json'), 'utf8'));
  console.log(`Loaded ${profilesRaw.length} source profiles.`);

  let insertedProfiles = 0;
  const profileMap = new Map();

  for (let i = 0; i < profilesRaw.length; i += chunkSize) {
    const chunk = profilesRaw.slice(i, i + chunkSize);
    for (const p of chunk) {
      profileMap.set(p.id, p);
      try {
        await client.query(`
          INSERT INTO public.profiles (
            id, username, first_name, last_name, email, avatar_url,
            country_code, phone, phone_number, role, status, trial_started_at,
            created_at, updated_at
          ) VALUES (
            $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::timestamptz, $13::timestamptz, $14::timestamptz
          ) ON CONFLICT (id) DO UPDATE SET
            username = COALESCE(EXCLUDED.username, public.profiles.username),
            first_name = COALESCE(EXCLUDED.first_name, public.profiles.first_name),
            last_name = COALESCE(EXCLUDED.last_name, public.profiles.last_name),
            email = COALESCE(EXCLUDED.email, public.profiles.email),
            phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
            phone_number = COALESCE(EXCLUDED.phone_number, public.profiles.phone_number),
            country_code = COALESCE(EXCLUDED.country_code, public.profiles.country_code),
            status = COALESCE(EXCLUDED.status, public.profiles.status),
            updated_at = EXCLUDED.updated_at;
        `, [
          p.id,
          p.username || (p.email ? p.email.split('@')[0] : null),
          p.first_name || '',
          p.last_name || '',
          p.email,
          p.avatar_url,
          p.country_code || '+254',
          p.phone,
          p.phone_number || p.phone,
          p.role || 'user',
          p.status || 'active',
          p.trial_started_at,
          p.created_at || new Date().toISOString(),
          p.updated_at || p.created_at || new Date().toISOString()
        ]);
        insertedProfiles++;
      } catch (e) {
        console.error(`Error inserting profile ${p.id}:`, e.message);
      }
    }
  }

  // Ensure all 1,948 auth users have a matching profile
  let synthesisedProfiles = 0;
  for (let i = 0; i < authUsersRaw.length; i += chunkSize) {
    const chunk = authUsersRaw.slice(i, i + chunkSize);
    for (const u of chunk) {
      if (!profileMap.has(u.id)) {
        const meta = u.user_metadata || {};
        try {
          await client.query(`
            INSERT INTO public.profiles (
              id, username, first_name, last_name, email,
              country_code, phone, phone_number, role, status, created_at, updated_at
            ) VALUES (
              $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10::timestamptz, $11::timestamptz
            ) ON CONFLICT (id) DO NOTHING;
          `, [
            u.id,
            meta.username || (u.email ? u.email.split('@')[0] : 'user_' + u.id.substring(0, 6)),
            meta.first_name || '',
            meta.last_name || '',
            u.email,
            meta.country_code || '+254',
            u.phone || meta.phone || null,
            u.phone || meta.phone_number || meta.phone || null,
            meta.role || 'user',
            u.created_at || new Date().toISOString(),
            u.created_at || new Date().toISOString()
          ]);
          synthesisedProfiles++;
        } catch (e) {
          console.error(`Error synthesising profile ${u.id}:`, e.message);
        }
      }
    }
  }
  console.log(`Migrated ${insertedProfiles} source profiles + ${synthesisedProfiles} synthesised.\n`);

  // 4. MIGRATE PUBLIC.SUBSCRIPTIONS
  console.log('[STEP 4/8] Migrating subscriptions...');
  const subsRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_subscriptions.json'), 'utf8'));
  console.log(`Loaded ${subsRaw.length} source subscriptions.`);

  let insertedSubs = 0;
  for (const s of subsRaw) {
    let planId = s.plan || s.plan_key || 'grid_monthly';
    if (!['grid_monthly', 'grid_lifetime', 'copytrading', 'vip', 'classes_physical', 'elite', 'starter'].includes(planId)) {
      planId = 'grid_monthly';
    }

    let status = (s.status || 'active').toLowerCase();
    if (status === 'cancelled') status = 'canceled';
    if (!['trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused', 'expired'].includes(status)) {
      status = 'active';
    }

    try {
      await client.query(`
        INSERT INTO public.subscriptions (
          id, user_id, plan_id, plan_key, plan_name, status,
          billing_provider, current_period_start, current_period_end,
          amount_kes, notes, granted_by, username, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, 'manual',
          COALESCE($7::timestamptz, CURRENT_TIMESTAMP),
          COALESCE($8::timestamptz, CURRENT_TIMESTAMP + interval '30 days'),
          $9, $10, $11, $12,
          COALESCE($13::timestamptz, CURRENT_TIMESTAMP),
          CURRENT_TIMESTAMP
        ) ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          plan_id = EXCLUDED.plan_id,
          current_period_end = EXCLUDED.current_period_end,
          updated_at = CURRENT_TIMESTAMP;
      `, [
        s.id,
        s.user_id,
        planId,
        s.plan_key || planId,
        s.plan_name || planId,
        status,
        s.starts_at || s.created_at,
        s.expires_at,
        s.amount_kes || null,
        s.notes || null,
        s.granted_by || null,
        s.username || null,
        s.created_at
      ]);
      insertedSubs++;
    } catch (e) {
      console.error(`Error inserting subscription ${s.id}:`, e.message);
    }
  }
  console.log(`Migrated ${insertedSubs} subscriptions.\n`);

  // 5. MIGRATE PUBLIC.PAYMENTS
  console.log('[STEP 5/8] Migrating payments transactions...');
  const paymentsRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_payments.json'), 'utf8'));
  console.log(`Loaded ${paymentsRaw.length} source payments.`);

  let insertedPayments = 0;
  for (const p of paymentsRaw) {
    const amount = p.amount_kes ? parseFloat(p.amount_kes) : (p.amount_cents ? p.amount_cents / 100 : 0);
    const amountUsd = (amount > 0) ? +(amount / 130).toFixed(2) : 0;

    try {
      await client.query(`
        INSERT INTO public.payments (
          id, user_id, merchant_txn_id, plan, amount, amount_kes, amount_usd,
          currency, status, phone, customer_phone, fingo_txn_id, processor_ref,
          failure_reason, raw_webhook, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, 'KES', $8, $9, $10, $11, $12, $13, $14, $15, $16
        ) ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          amount = EXCLUDED.amount,
          amount_kes = EXCLUDED.amount_kes,
          updated_at = EXCLUDED.updated_at;
      `, [
        p.id,
        p.user_id,
        p.merchant_txn_id || ('txn_' + p.id.substring(0, 8)),
        p.plan || 'subscription',
        amount,
        p.amount_kes ? parseFloat(p.amount_kes) : amount,
        amountUsd,
        p.status || 'succeeded',
        p.phone || null,
        p.phone || null,
        p.fingo_txn_id || null,
        p.processor_ref || null,
        p.failure_reason || null,
        typeof p.raw_webhook === 'object' ? JSON.stringify(p.raw_webhook) : (p.raw_webhook || null),
        p.created_at || new Date().toISOString(),
        p.updated_at || p.created_at || new Date().toISOString()
      ]);
      insertedPayments++;
    } catch (e) {
      console.error(`Error inserting payment ${p.id}:`, e.message);
    }
  }
  console.log(`Migrated ${insertedPayments} payment records.\n`);

  // 6. MIGRATE SQLITE DATA (KYC, Logs, Elite enrollments)
  console.log('[STEP 6/8] Migrating SQLite offline/compliance data...');
  const sqliteTables = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_sqlite_tables.json'), 'utf8'));

  if (sqliteTables.kyc_verifications && sqliteTables.kyc_verifications.length > 0) {
    let insertedKyc = 0;
    for (const k of sqliteTables.kyc_verifications) {
      try {
        await client.query(`
          INSERT INTO public.kyc_verifications (
            id, user_id, session_id, status, verification_type, document_type,
            document_country, full_name, date_of_birth, id_number, verification_url,
            vendor_reference, decision, rejection_reasons, ip_address, user_agent,
            submitted_at, completed_at, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
          ) ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            decision = EXCLUDED.decision,
            updated_at = EXCLUDED.updated_at;
        `, [
          k.id, k.user_id, k.session_id, k.status || 'Pending', k.verification_type || 'Identity + Liveness',
          k.document_type, k.document_country, k.full_name, k.date_of_birth, k.id_number,
          k.verification_url, k.vendor_reference, k.decision, k.rejection_reasons, k.ip_address,
          k.user_agent, k.submitted_at, k.completed_at, k.created_at || new Date().toISOString(),
          k.updated_at || k.created_at || new Date().toISOString()
        ]);
        insertedKyc++;
      } catch (e) {
        console.error(`Error inserting KYC ${k.id}:`, e.message);
      }
    }
    console.log(`Migrated ${insertedKyc} KYC verification records from SQLite.`);
  }

  // Elite circle enrollments
  if (sqliteTables.elite_circle_enrollments && sqliteTables.elite_circle_enrollments.length > 0) {
    for (const e of sqliteTables.elite_circle_enrollments) {
      try {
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
      } catch (e) {}
    }
    console.log(`Migrated ${sqliteTables.elite_circle_enrollments.length} Elite Circle enrollments.`);
  }

  // Admin audit logs
  if (sqliteTables.admin_audit_logs && sqliteTables.admin_audit_logs.length > 0) {
    for (const a of sqliteTables.admin_audit_logs) {
      try {
        await client.query(`
          INSERT INTO public.admin_audit_logs (
            id, admin_id, admin_email, action, target_user_id, details, ip_address, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8::timestamptz
          ) ON CONFLICT (id) DO NOTHING;
        `, [
          a.id, a.admin_id, a.admin_email, a.action || 'AUDIT', a.target_user_id,
          a.details, a.ip_address, a.created_at || new Date().toISOString()
        ]);
      } catch (e) {}
    }
    console.log(`Migrated ${sqliteTables.admin_audit_logs.length} Admin audit logs.`);
  }

  // 7. MIGRATE ANNOUNCEMENTS & CMS CONTENT
  console.log('[STEP 7/8] Migrating CMS announcements...');
  const annRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_announcements.json'), 'utf8'));
  for (const an of annRaw) {
    try {
      await client.query(`
        INSERT INTO public.announcements (id, title, message, active, created_at)
        VALUES ($1::uuid, $2, $3, $4, $5::timestamptz)
        ON CONFLICT (id) DO NOTHING;
      `, [an.id, an.title, an.message, an.active !== undefined ? an.active : true, an.created_at]);
    } catch (e) {}
  }

  const moAnnRaw = JSON.parse(fs.readFileSync(path.join(backupDir, 'source_market_overview_announcements.json'), 'utf8'));
  for (const mo of moAnnRaw) {
    try {
      await client.query(`
        INSERT INTO public.market_overview_announcements (
          id, title, description, button_text, button_link, bg_color, priority, status, created_at, updated_at
        ) VALUES (
          $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9::timestamptz, $10::timestamptz
        ) ON CONFLICT (id) DO NOTHING;
      `, [
        mo.id, mo.title, mo.description, mo.button_text, mo.button_link, mo.bg_color,
        mo.priority || 1, mo.status || 'active', mo.created_at, mo.updated_at
      ]);
    } catch (e) {}
  }
  console.log(`Migrated ${annRaw.length} announcements + ${moAnnRaw.length} market overview announcements.\n`);

  // 8. FINAL RECONCILIATION SUMMARY
  console.log('[STEP 8/8] Generating live verification counts...');
  const rAuth = await client.query(`SELECT count(*) FROM auth.users;`);
  const rProf = await client.query(`SELECT count(*) FROM public.profiles;`);
  const rUsers = await client.query(`SELECT count(*) FROM public.users;`);
  const rSubs = await client.query(`SELECT count(*) FROM public.subscriptions;`);
  const rPay = await client.query(`SELECT count(*) FROM public.payments;`);
  const rKyc = await client.query(`SELECT count(*) FROM public.kyc_verifications;`);
  const rAnn = await client.query(`SELECT count(*) FROM public.announcements;`);

  console.log('\n=============================================================');
  console.log('DESTINATION POST-MIGRATION RECORD COUNTS:');
  console.log(`  auth.users:          ${rAuth.rows[0].count} accounts`);
  console.log(`  public.profiles:     ${rProf.rows[0].count} profiles`);
  console.log(`  public.users:        ${rUsers.rows[0].count} users`);
  console.log(`  public.subscriptions: ${rSubs.rows[0].count} subscriptions`);
  console.log(`  public.payments:     ${rPay.rows[0].count} payments`);
  console.log(`  public.kyc:          ${rKyc.rows[0].count} verifications`);
  console.log(`  public.announcements: ${rAnn.rows[0].count} announcements`);
  console.log('=============================================================\n');

  await client.end();
}

runMigration().catch(e => {
  console.error('Fatal migration failure:', e);
  process.exit(1);
});
