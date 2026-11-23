#!/usr/bin/env node
/**
 * BM Forex Hub — Environment Variable Security & Hygiene Audit (`npm run check:env`)
 *
 * Verifies without printing secrets (all secrets masked to first6...last4):
 *   1. Frontend source code never references backend-only secrets.
 *   2. No VITE_* env var holds a service_role / sb_secret_ key.
 *   3. Canonical production URLs (APP_URL, FRONTEND_URL) are https:// and not vercel.app.
 *   4. Supabase URL and public/service keys match the same project ref.
 *   5. Resend email config is present and consistent.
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
    return JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
    );
  } catch {
    return null;
  }
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

loadEnvFile(path.resolve('.env'));
loadEnvFile(path.resolve('arcadefx/.env'));
loadEnvFile(path.resolve('arcadefx/frontend/.env'));

let failed = false;
const pass = msg => console.log(`[PASS] ${msg}`);
const warn = msg => console.warn(`[WARN] ${msg}`);
const fail = msg => {
  console.error(`[FAIL] ${msg}`);
  failed = true;
};

console.log('=== BM Forex Hub Environment Security & Hygiene Audit ===');

// 1. Static frontend source scan: ensure backend-only secrets are never referenced in frontend/src
const forbiddenInFrontend = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_SECRET_KEY',
  'RESEND_API_KEY',
  'JWT_SECRET',
  'DATABASE_URL',
  'KORA_SECRET_KEY',
  'DIDIT_API_KEY',
  'DIDIT_WEBHOOK_SECRET',
  'UNSUBSCRIBE_SECRET_KEY',
];

const frontendDir = path.resolve('arcadefx/frontend/src');
const leaks = [];
for (const file of walkFiles(frontendDir)) {
  const content = fs.readFileSync(file, 'utf8');
  for (const secretName of forbiddenInFrontend) {
    if (content.includes(secretName)) {
      leaks.push(`${path.relative(process.cwd(), file)} references ${secretName}`);
    }
  }
}

if (leaks.length > 0) {
  fail(`Frontend references backend-only secrets: ${leaks.join('; ')}`);
} else {
  pass('Frontend source scan clean: 0 references to backend-only secrets');
}

// 2. Verify VITE_* browser keys are not service_role / secret keys
for (const keyName of ['VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY']) {
  const val = (process.env[keyName] || '').trim();
  if (!val) {
    warn(`${keyName} is unset in local env`);
    continue;
  }
  if (val.startsWith('sb_secret_')) {
    fail(`${keyName} contains a Supabase secret key (${mask(val)})`);
  } else {
    const claims = decodeJwt(val);
    if (claims?.role === 'service_role') {
      fail(`${keyName} contains a service_role JWT (${mask(val)})`);
    } else {
      pass(`${keyName} is a safe public key (${mask(val)})`);
    }
  }
}

// 3. Canonical URL checks
for (const urlVar of ['APP_URL', 'FRONTEND_URL']) {
  const v = (process.env[urlVar] || '').trim();
  if (!v) {
    fail(`${urlVar} is missing`);
  } else if (!v.startsWith('https://') || /vercel\.app|localhost/i.test(v)) {
    fail(`${urlVar} has non-production value: ${v}`);
  } else {
    pass(`${urlVar} valid: ${v}`);
  }
}

const viteApiUrl = (process.env.VITE_API_URL || '').trim();
if (viteApiUrl && /localhost|127\.0\.0\.1/i.test(viteApiUrl)) {
  fail(`VITE_API_URL points to localhost (${viteApiUrl}); expected /api/v1`);
} else {
  pass(`VITE_API_URL safe: ${viteApiUrl || '/api/v1 (default)'}`);
}

// 4. Supabase project ref consistency
const sbUrl = (process.env.SUPABASE_URL || '').trim();
const urlRef = sbUrl.match(/^https:\/\/([a-z0-9]{15,25})\.supabase\.co$/i)?.[1] || null;
if (!urlRef) {
  fail(`SUPABASE_URL invalid or missing: ${sbUrl || '(empty)'}`);
} else {
  pass(`SUPABASE_URL valid (ref=${urlRef})`);
  for (const [label, expectedRole] of [
    ['SUPABASE_ANON_KEY', 'anon'],
    ['SUPABASE_SERVICE_ROLE_KEY', 'service_role'],
  ]) {
    const tok = (process.env[label] || '').trim();
    if (!tok) {
      fail(`${label} is missing`);
      continue;
    }
    const claims = decodeJwt(tok);
    if (!claims) {
      warn(`${label} is opaque (${mask(tok)})`);
    } else if (claims.role !== expectedRole || claims.ref !== urlRef) {
      fail(`${label} mismatch: role=${claims.role} (expected ${expectedRole}), ref=${claims.ref} (expected ${urlRef})`);
    } else {
      pass(`${label} matches ref=${urlRef} (${mask(tok)})`);
    }
  }
}

// 5. Resend email configuration
const resendKey = (process.env.RESEND_API_KEY || '').trim();
const mailFrom = (process.env.MAIL_FROM_ADDRESS || '').trim();
if (!resendKey) {
  fail('RESEND_API_KEY is missing');
} else {
  pass(`RESEND_API_KEY configured (${mask(resendKey)})`);
}
if (!mailFrom || !mailFrom.includes('@')) {
  fail(`MAIL_FROM_ADDRESS invalid: ${mailFrom || '(empty)'}`);
} else {
  pass(`MAIL_FROM_ADDRESS valid: ${mailFrom}`);
}

if (failed) {
  console.error('\nEnvironment audit FAILED.');
  process.exit(1);
}
console.log('\nEnvironment audit PASSED.');
