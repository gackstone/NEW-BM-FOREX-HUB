#!/usr/bin/env node
/**
 * BM Forex Hub — Auth & Email Health Check (`npm run check:auth-email`)
 *
 * Verifies without printing secrets (all keys masked to first6...last4):
 *   1. APP_URL / VITE_SITE_URL is valid, not vercel.app, and /reset-password returns HTTP 200.
 *   2. Supabase URL and anon/service_role key project refs match, and /auth/v1/settings is healthy.
 *   3. Resend email configuration (RESEND_API_KEY, MAIL_DRIVER, MAIL_FROM_ADDRESS) is set.
 */

import fs from 'fs';
import path from 'path';
import tls from 'tls';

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

console.log('=== BM Forex Hub Auth & Email Health Check ===');

// 1. APP_URL / Public Base URL Check
const appUrl = (
  process.env.APP_URL ||
  process.env.VITE_SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.FRONTEND_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

let parsedAppUrl = null;
if (!appUrl) {
  fail('APP_URL / VITE_SITE_URL is not set');
} else {
  try {
    parsedAppUrl = new URL(appUrl);
    const host = parsedAppUrl.hostname.toLowerCase();
    if (parsedAppUrl.protocol !== 'https:') {
      fail(`APP_URL must use https:// in production (got ${appUrl})`);
    } else if (host === 'vercel.app' || host.endsWith('.vercel.app')) {
      fail(`APP_URL must NOT point to a vercel.app domain (got ${appUrl})`);
    } else if (host === 'localhost' || host === '127.0.0.1') {
      fail(`APP_URL must NOT point to localhost (got ${appUrl})`);
    } else {
      pass(`APP_URL valid: ${parsedAppUrl.origin}`);
    }
  } catch {
    fail(`APP_URL is not a valid URL: ${appUrl}`);
  }
}

// 2. Supabase URL & Key Ref Match
const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

const urlMatch = supabaseUrl.match(/^https:\/\/([a-z0-9]{15,25})\.supabase\.co$/i);
const urlRef = urlMatch ? urlMatch[1] : null;
if (!urlRef) {
  fail(`Invalid or missing SUPABASE_URL: ${supabaseUrl || '(empty)'}`);
} else {
  pass(`SUPABASE_URL valid: ${supabaseUrl} (ref=${urlRef})`);
}

if (!anonKey) {
  fail('Missing SUPABASE_ANON_KEY / VITE_SUPABASE_ANON_KEY');
} else {
  const claims = decodeJwt(anonKey);
  if (claims && claims.role !== 'anon') {
    fail(`Anon key has unexpected role="${claims.role}" (${mask(anonKey)})`);
  } else if (claims && urlRef && claims.ref !== urlRef) {
    fail(`Anon key ref="${claims.ref}" does NOT match SUPABASE_URL ref="${urlRef}" (${mask(anonKey)})`);
  } else {
    pass(`Anon key matches project ref (${mask(anonKey)})`);
  }
}

if (serviceKey) {
  const sClaims = decodeJwt(serviceKey);
  if (sClaims && sClaims.role !== 'service_role') {
    fail(`SUPABASE_SERVICE_ROLE_KEY has unexpected role="${sClaims.role}" (${mask(serviceKey)})`);
  } else if (sClaims && urlRef && sClaims.ref !== urlRef) {
    fail(`SUPABASE_SERVICE_ROLE_KEY ref="${sClaims.ref}" does NOT match SUPABASE_URL ref="${urlRef}" (${mask(serviceKey)})`);
  } else {
    pass(`Service role key matches project ref (${mask(serviceKey)})`);
  }
} else {
  warn('SUPABASE_SERVICE_ROLE_KEY not set in local env');
}

// 3. Resend Email Configuration
const resendKey = (process.env.RESEND_API_KEY || '').trim();
const mailDriver = (process.env.MAIL_DRIVER || '').trim().toLowerCase();
const mailFrom = (process.env.MAIL_FROM_ADDRESS || '').trim();

if (!resendKey) {
  fail('RESEND_API_KEY is missing');
} else if (!resendKey.startsWith('re_')) {
  warn(`RESEND_API_KEY is set (${mask(resendKey)}) but does not start with expected "re_" prefix`);
} else {
  pass(`RESEND_API_KEY configured (${mask(resendKey)})`);
}

if (mailDriver && mailDriver !== 'resend') {
  warn(`MAIL_DRIVER is "${mailDriver}" (expected "resend")`);
} else {
  pass(`MAIL_DRIVER=${mailDriver || 'resend (default)'}`);
}

if (!mailFrom || !mailFrom.includes('@')) {
  fail(`MAIL_FROM_ADDRESS is missing or invalid: ${mailFrom || '(empty)'}`);
} else {
  pass(`MAIL_FROM_ADDRESS configured: ${mailFrom}`);
}

function verifyResendSmtpAuth(apiKey) {
  return new Promise(resolve => {
    const socket = tls.connect(465, 'smtp.resend.com', { servername: 'smtp.resend.com' });
    let step = 0;
    let buf = '';
    let settled = false;

    const finish = result => {
      if (settled) return;
      settled = true;
      try { socket.end(); } catch {}
      resolve(result);
    };

    socket.setTimeout(8000, () => finish({ ok: false, reason: 'SMTP connection timed out' }));
    socket.on('error', err => finish({ ok: false, reason: err.message }));
    socket.on('data', chunk => {
      buf += chunk.toString();
      if (!buf.endsWith('\r\n')) return;
      const lines = buf.trim().split('\r\n');
      const last = lines[lines.length - 1];
      buf = '';
      if (last[3] === '-') return;

      if (step === 0 && last.startsWith('220')) {
        step = 1;
        socket.write('EHLO bmforexhub.exchange\r\n');
      } else if (step === 1 && last.startsWith('250')) {
        step = 2;
        socket.write('AUTH LOGIN\r\n');
      } else if (step === 2 && last.startsWith('334')) {
        step = 3;
        socket.write(Buffer.from('resend').toString('base64') + '\r\n');
      } else if (step === 3 && last.startsWith('334')) {
        step = 4;
        socket.write(Buffer.from(apiKey).toString('base64') + '\r\n');
      } else if (step === 4) {
        const ok = last.startsWith('235');
        socket.write('QUIT\r\n');
        finish({ ok, reason: last });
      }
    });
  });
}

// 4. Live Network Checks
async function runNetworkChecks() {
  if (parsedAppUrl) {
    const resetUrl = `${parsedAppUrl.origin}/reset-password`;
    try {
      const initialRes = await fetch(resetUrl, { redirect: 'manual' });
      if (initialRes.status >= 300 && initialRes.status < 400) {
        const loc = initialRes.headers.get('location') || '';
        warn(`${resetUrl} redirects (${initialRes.status}) -> ${loc}. Ensure BOTH apex and www URLs are in Supabase Redirect URLs.`);
      }

      const finalRes = await fetch(resetUrl, { redirect: 'follow' });
      const contentType = finalRes.headers.get('content-type') || '';
      if (finalRes.status === 200 && contentType.includes('text/html')) {
        pass(`Reset landing route reachable: ${finalRes.url} -> HTTP 200 (${contentType})`);
      } else {
        fail(`Reset landing route ${resetUrl} returned HTTP ${finalRes.status} (${contentType})`);
      }
    } catch (err) {
      fail(`Network error checking ${resetUrl}: ${err.message}`);
    }

    const logoUrl = `${parsedAppUrl.origin}/BM-ForexHub-Logo-Circle.png`;
    try {
      const logoRes = await fetch(logoUrl, { redirect: 'follow' });
      const logoType = logoRes.headers.get('content-type') || '';
      if (logoRes.status === 200 && logoType.includes('image/')) {
        pass(`Email brand logo reachable: ${logoRes.url} -> HTTP 200 (${logoType})`);
      } else {
        fail(`Email brand logo ${logoUrl} returned HTTP ${logoRes.status} (${logoType})`);
      }
    } catch (err) {
      fail(`Network error checking logo ${logoUrl}: ${err.message}`);
    }
  }

  if (resendKey) {
    const smtp = await verifyResendSmtpAuth(resendKey);
    if (smtp.ok) {
      pass(`Resend SMTP auth verified live (smtp.resend.com:465 -> ${smtp.reason})`);
    } else {
      fail(`Resend SMTP auth failed (smtp.resend.com:465 -> ${smtp.reason})`);
    }
  }

  if (supabaseUrl && anonKey) {
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: anonKey },
      });
      if (!res.ok) {
        fail(`Supabase /auth/v1/settings returned HTTP ${res.status}`);
      } else {
        const settings = await res.json();
        if (settings?.external?.email !== true) {
          fail('Supabase Email Auth provider is disabled');
        } else {
          pass(`Supabase /auth/v1/settings healthy (email=enabled, disable_signup=${settings.disable_signup})`);
        }
      }
    } catch (err) {
      fail(`Network error reaching Supabase /auth/v1/settings: ${err.message}`);
    }
  }
}

await runNetworkChecks();

if (failed) {
  console.error('\nAuth & email health check FAILED.');
  process.exit(1);
}
console.log('\nAuth & email health check PASSED.');
