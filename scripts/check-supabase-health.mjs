#!/usr/bin/env node
/**
 * BM Forex Hub — Supabase Auth & Config Health Check (`npm run check:supabase`)
 * Verifies URL, key role/ref match, live /auth/v1/settings, and optional test account sign-in.
 * NEVER prints secrets (all keys masked to first6...last4).
 */

import fs from 'fs';
import path from 'path';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}

function mask(val) {
  if (!val || val.length <= 12) return '***';
  return `${val.slice(0, 6)}...${val.slice(-4)}`;
}

function decodeJwt(tok) {
  try {
    if (!tok || !tok.startsWith('eyJ')) return null;
    const parts = tok.split('.');
    if (parts.length !== 3) return null;
    return JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

loadEnvFile(path.resolve('.env'));
loadEnvFile(path.resolve('arcadefx/.env'));
loadEnvFile(path.resolve('arcadefx/frontend/.env'));

const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

let failed = false;
function pass(msg) { console.log(`[PASS] ${msg}`); }
function warn(msg) { console.warn(`[WARN] ${msg}`); }
function fail(msg) { console.error(`[FAIL] ${msg}`); failed = true; }

console.log('=== BM Forex Hub Supabase Health Check ===');

const urlMatch = url.match(/^https:\/\/([a-z0-9]{15,25})\.supabase\.co$/i);
if (!urlMatch) {
  fail(`Invalid or missing SUPABASE_URL: ${url || '(empty)'}`);
} else {
  pass(`SUPABASE_URL valid: ${url} (ref=${urlMatch[1]})`);
}
const urlRef = urlMatch ? urlMatch[1] : null;

if (!anonKey) {
  fail('Missing SUPABASE_ANON_KEY / VITE_SUPABASE_ANON_KEY');
} else {
  const claims = decodeJwt(anonKey);
  if (!claims) {
    pass(`Public key configured (opaque/publishable): ${mask(anonKey)}`);
  } else {
    if (claims.role !== 'anon') {
      fail(`Public key has unexpected JWT role="${claims.role}" (expected "anon"): ${mask(anonKey)}`);
    } else if (urlRef && claims.ref !== urlRef) {
      fail(`Public key ref="${claims.ref}" does NOT match URL ref="${urlRef}": ${mask(anonKey)}`);
    } else {
      pass(`Anon key valid: role=${claims.role}, ref=${claims.ref}, key=${mask(anonKey)}`);
    }
  }
}

if (serviceKey) {
  const sClaims = decodeJwt(serviceKey);
  if (sClaims && urlRef && sClaims.ref !== urlRef) {
    fail(`SUPABASE_SERVICE_ROLE_KEY ref="${sClaims.ref}" does NOT match URL ref="${urlRef}"`);
  } else if (sClaims && sClaims.role !== 'service_role') {
    fail(`SUPABASE_SERVICE_ROLE_KEY has unexpected role="${sClaims.role}"`);
  } else {
    pass(`Service role key configured & ref matches (${mask(serviceKey)})`);
  }
} else {
  warn('SUPABASE_SERVICE_ROLE_KEY not set in local env (required for backend admin operations)');
}

async function runNetworkChecks() {
  if (!url || !anonKey) return;

  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anonKey }
    });
    if (!res.ok) {
      fail(`GET /auth/v1/settings returned HTTP ${res.status}`);
    } else {
      const settings = await res.json();
      if (settings?.external?.email !== true) {
        fail('Email auth provider is DISABLED in Supabase Auth settings');
      } else {
        pass(`Live /auth/v1/settings OK (email=enabled, disable_signup=${settings.disable_signup}, mailer_autoconfirm=${settings.mailer_autoconfirm})`);
      }
    }
  } catch (err) {
    fail(`Network error reaching /auth/v1/settings: ${err.message}`);
  }

  const testEmail = (process.env.SUPABASE_HEALTH_TEST_EMAIL || '').trim();
  const testPassword = process.env.SUPABASE_HEALTH_TEST_PASSWORD || '';
  if (testEmail && testPassword) {
    try {
      const loginRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword })
      });
      const body = await loginRes.json().catch(() => ({}));
      if (!loginRes.ok || !body.access_token) {
        fail(`Test sign-in failed (HTTP ${loginRes.status}): ${body.error_description || body.msg || body.error || 'unknown'}`);
      } else {
        pass(`Test sign-in succeeded for configured test account (user_id=${body.user?.id?.slice(0, 8)}...)`);
        // Cleanly sign out the test session
        await fetch(`${url}/auth/v1/logout`, {
          method: 'POST',
          headers: { apikey: anonKey, Authorization: `Bearer ${body.access_token}` }
        }).catch(() => {});
      }
    } catch (err) {
      fail(`Test sign-in network error: ${err.message}`);
    }
  } else {
    console.log('[INFO] Set SUPABASE_HEALTH_TEST_EMAIL & SUPABASE_HEALTH_TEST_PASSWORD to also verify live sign-in.');
  }
}

await runNetworkChecks();

if (failed) {
  console.error('\nSupabase health check FAILED.');
  process.exit(1);
}
console.log('\nSupabase health check PASSED.');
