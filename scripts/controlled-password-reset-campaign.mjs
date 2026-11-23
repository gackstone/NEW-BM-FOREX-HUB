#!/usr/bin/env node
/**
 * Controlled, Rate-Limited, Batched Password-Reset Dispatch Script
 * Targets ONLY real customer accounts in auth.users whose encrypted_password
 * is the 61-character migration placeholder (length(encrypted_password) = 61).
 *
 * SAFETY:
 * - Runs in DRY-RUN mode by default (prints counts only, sends ZERO emails).
 * - Requires explicit `--execute` flag to dispatch recovery emails.
 * - Requires custom SMTP (Resend) to be configured in Supabase Auth first.
 * - Never prints secrets or passwords.
 *
 * Usage:
 *   node scripts/controlled-password-reset-campaign.mjs                    # dry-run
 *   node scripts/controlled-password-reset-campaign.mjs --execute --limit=50 --delay-ms=1500
 */

import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
require(path.resolve('arcadefx/backend/node_modules/dotenv')).config({ path: path.resolve('.env') });
const { Client } = require(path.resolve('arcadefx/backend/node_modules/pg'));

const args = process.argv.slice(2);
const execute = args.includes('--execute');
const limitArg = args.find(a => a.startsWith('--limit='));
const delayArg = args.find(a => a.startsWith('--delay-ms='));
const offsetArg = args.find(a => a.startsWith('--offset='));

const batchLimit = limitArg ? Math.max(1, parseInt(limitArg.split('=')[1], 10)) : 50;
const delayMs = delayArg ? Math.max(500, parseInt(delayArg.split('=')[1], 10)) : 1500;
const offset = offsetArg ? Math.max(0, parseInt(offsetArg.split('=')[1], 10)) : 0;

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
const redirectTo = 'https://bmforexhub.exchange/reset-password';

if (!supabaseUrl || !anonKey || !process.env.DATABASE_URL) {
  console.error('Missing SUPABASE_URL, SUPABASE_ANON_KEY, or DATABASE_URL in .env');
  process.exit(1);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  const totalRes = await client.query(`
    SELECT COUNT(*) AS cnt
    FROM auth.users
    WHERE length(encrypted_password) = 61
      AND email IS NOT NULL
      AND lower(email) NOT LIKE '%@alphacoach.%'
      AND lower(email) NOT LIKE '%@metacoach.%'
      AND lower(email) NOT LIKE '%@arcadefx.%'
      AND lower(email) NOT LIKE '%@placeholder.%';
  `);
  const totalAffected = Number(totalRes.rows[0].cnt);

  const batchRes = await client.query(`
    SELECT id, email
    FROM auth.users
    WHERE length(encrypted_password) = 61
      AND email IS NOT NULL
      AND lower(email) NOT LIKE '%@alphacoach.%'
      AND lower(email) NOT LIKE '%@metacoach.%'
      AND lower(email) NOT LIKE '%@arcadefx.%'
      AND lower(email) NOT LIKE '%@placeholder.%'
    ORDER BY created_at DESC
    LIMIT $1 OFFSET $2;
  `, [batchLimit, offset]);

  await client.end();

  console.log(`Mode: ${execute ? 'EXECUTE (LIVE EMAIL DISPATCH)' : 'DRY-RUN (NO EMAILS SENT)'}`);
  console.log(`Total affected real customer accounts: ${totalAffected}`);
  console.log(`Selected batch: ${batchRes.rows.length} accounts (offset=${offset}, limit=${batchLimit}, delay=${delayMs}ms)`);
  console.log(`Redirect URL: ${redirectTo}`);

  if (!execute) {
    console.log('\nDry-run complete. Re-run with --execute only after verifying custom SMTP (Resend) and Redirect URLs in Supabase Dashboard.');
    return;
  }

  let sent = 0;
  let failed = 0;
  for (const row of batchRes.rows) {
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/recover`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: row.email,
          redirect_to: redirectTo
        })
      });
      if (res.ok) {
        sent++;
      } else {
        failed++;
        const errBody = await res.json().catch(() => ({}));
        console.warn(`[WARN] Failed for user ${row.id.slice(0, 8)}...: HTTP ${res.status} (${errBody.error_code || errBody.msg || 'error'})`);
        if (res.status === 429) {
          console.error('[ABORT] Rate limit hit (HTTP 429). Stopping batch safely.');
          break;
        }
      }
    } catch (err) {
      failed++;
      console.warn(`[WARN] Network error for user ${row.id.slice(0, 8)}...: ${err.message}`);
    }
    await sleep(delayMs);
  }

  console.log(`\nBatch complete: sent=${sent}, failed=${failed}, next_offset=${offset + sent}`);
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
