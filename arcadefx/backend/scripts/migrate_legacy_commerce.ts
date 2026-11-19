/**
 * BM Forex Hub -> ArcadeFX Legacy Commerce Migration Script
 * Migrates legacy subscribers, payments, and plan entitlements into ArcadeFX SQLite / PostgreSQL.
 */

import path from 'path';
import fs from 'fs';
import { getDb } from '../src/db/db';
import { ALL_PLANS, getPlanConfig } from '../src/config/plans.config';

interface MigrationStats {
  legacyUsersScanned: number;
  subscriptionsMigrated: number;
  paymentsMigrated: number;
  skipped: number;
  errors: number;
}

export async function runCommerceMigration(): Promise<MigrationStats> {
  console.log('====================================================');
  console.log('BM FOREX HUB -> ARCADEFX COMMERCE DATA MIGRATION');
  console.log('====================================================');

  const stats: MigrationStats = {
    legacyUsersScanned: 0,
    subscriptionsMigrated: 0,
    paymentsMigrated: 0,
    skipped: 0,
    errors: 0
  };

  const db = getDb();

  // 1. Check legacy SQLite database if available
  const legacyDbPath = path.resolve(__dirname, '../../../BM Forex/storage/database.sqlite');
  let legacyDb: any = null;

  if (fs.existsSync(legacyDbPath)) {
    console.log(`[INFO] Found legacy database at: ${legacyDbPath}`);
    try {
      const Database = require('better-sqlite3');
      legacyDb = new Database(legacyDbPath, { readonly: true });
    } catch (err: any) {
      console.warn(`[WARN] Could not open legacy SQLite database directly: ${err.message}`);
    }
  } else {
    console.log(`[INFO] No legacy database file at ${legacyDbPath}; checking active system users.`);
  }

  // 2. Scan legacy users if legacy DB is open
  if (legacyDb) {
    try {
      // Check if users table exists
      const tableCheck = legacyDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").get();
      if (tableCheck) {
        const users = legacyDb.prepare('SELECT * FROM users').all();
        console.log(`[INFO] Found ${users.length} users in legacy database.`);

        for (const u of users) {
          stats.legacyUsersScanned++;
          const email = (u.email || '').toLowerCase().trim();
          if (!email) continue;

          const planKey = (u.plan || u.subscription_tier || u.subscription_plan || 'starter').toLowerCase();
          const planConfig = getPlanConfig(planKey) || getPlanConfig('starter');
          const status = (u.subscription_status || u.status || 'active').toLowerCase();
          const expiresAt = u.subscription_expires_at || u.expires_at || null;

          // Check if subscription already exists
          const existingSub = db.prepare('SELECT id FROM subscriptions WHERE user_id = ? OR customer_email = ?').get(u.id || email, email);

          if (!existingSub && planConfig) {
            try {
              const now = new Date().toISOString();
              const periodEnd = expiresAt ? new Date(expiresAt).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

              db.prepare(`
                INSERT INTO subscriptions (
                  id, user_id, customer_email, plan_id, plan_key, plan_name,
                  status, current_period_start, current_period_end, amount_usd,
                  amount_kes, currency, granted_by, notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
                `sub_mig_${u.id || Math.random().toString(36).substring(2, 9)}`,
                u.id || email,
                email,
                planConfig.code,
                planConfig.code,
                planConfig.name,
                status === 'active' ? 'active' : 'expired',
                now,
                periodEnd,
                planConfig.priceMonthlyCents / 100,
                Math.round((planConfig.priceMonthlyCents / 100) * 129),
                'USD',
                'legacy_migration',
                'Imported from legacy BM Forex database',
                now,
                now
              );

              // Record a legacy payment record
              const ref = `LEGACY_${u.id || Math.random().toString(36).substring(2, 8).toUpperCase()}`;
              db.prepare(`
                INSERT INTO payments (
                  id, payment_reference, user_id, customer_email, plan_id,
                  plan_key, plan_name, provider, amount_usd, amount_kes,
                  currency, status, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
                `pay_mig_${Math.random().toString(36).substring(2, 9)}`,
                ref,
                u.id || email,
                email,
                planConfig.code,
                planConfig.code,
                planConfig.name,
                'kora',
                planConfig.priceMonthlyCents / 100,
                Math.round((planConfig.priceMonthlyCents / 100) * 129),
                'USD',
                'succeeded',
                now,
                now
              );

              stats.subscriptionsMigrated++;
              stats.paymentsMigrated++;
            } catch (insErr: any) {
              console.error(`[ERROR] Failed to migrate user ${email}:`, insErr.message);
              stats.errors++;
            }
          } else {
            stats.skipped++;
          }
        }
      }
    } catch (queryErr: any) {
      console.warn(`[WARN] Legacy database scan encountered an issue: ${queryErr.message}`);
    }
  }

  // 3. Scan existing ArcadeFX users who have not yet had a subscription recorded
  try {
    const existingUsers = db.prepare('SELECT id, email, username FROM users').all();
    console.log(`[INFO] Auditing ${existingUsers.length} existing ArcadeFX accounts.`);

    for (const u of existingUsers) {
      stats.legacyUsersScanned++;
      const email = (u.email || '').toLowerCase().trim();
      const existingSub = db.prepare('SELECT id FROM subscriptions WHERE user_id = ? OR customer_email = ?').get(u.id, email);

      if (!existingSub) {
        // Create baseline community / starter subscription entry if desired
        const planConfig = getPlanConfig('starter')!;
        const now = new Date().toISOString();
        const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

        db.prepare(`
          INSERT INTO subscriptions (
            id, user_id, customer_email, plan_id, plan_key, plan_name,
            status, current_period_start, current_period_end, amount_usd,
            amount_kes, currency, granted_by, notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          `sub_init_${u.id}`,
          u.id,
          email,
          planConfig.code,
          planConfig.code,
          planConfig.name,
          'active',
          now,
          periodEnd,
          0,
          0,
          'USD',
          'system_provision',
          'Initial platform subscriber sync',
          now,
          now
        );
        stats.subscriptionsMigrated++;
      } else {
        stats.skipped++;
      }
    }
  } catch (err: any) {
    console.error('[ERROR] Local user audit failed:', err.message);
    stats.errors++;
  }

  console.log('----------------------------------------------------');
  console.log(`Migration Completed:`);
  console.log(`- Accounts Scanned:         ${stats.legacyUsersScanned}`);
  console.log(`- Subscriptions Migrated:   ${stats.subscriptionsMigrated}`);
  console.log(`- Historical Payments:      ${stats.paymentsMigrated}`);
  console.log(`- Skipped (Already Exist):  ${stats.skipped}`);
  console.log(`- Errors:                   ${stats.errors}`);
  console.log('====================================================');

  return stats;
}

if (require.main === module) {
  runCommerceMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal migration failure:', err);
      process.exit(1);
    });
}
