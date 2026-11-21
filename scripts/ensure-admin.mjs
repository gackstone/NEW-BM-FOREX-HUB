/**
 * BM Forex Hub — Idempotent Administrator Provisioning Script
 *
 * Usage:
 *   export SUPABASE_URL="https://rmnudqejyrrklltodiaf.supabase.co"
 *   export SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"
 *   node scripts/ensure-admin.mjs
 *
 * Optional environment overrides:
 *   ADMIN_EMAIL    (default: 'bonfacewana3072@gmail.com')
 *   ADMIN_PASSWORD (default: 'Muyuka@254')
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadCreateClient() {
  const candidates = [
    '@supabase/supabase-js',
    path.resolve(__dirname, '../arcadefx/node_modules/@supabase/supabase-js'),
    path.resolve(__dirname, '../arcadefx/backend/node_modules/@supabase/supabase-js')
  ];
  for (const candidate of candidates) {
    try {
      const mod = require(candidate);
      if (mod && typeof mod.createClient === 'function') {
        return mod.createClient;
      }
    } catch {
      // Try next candidate
    }
  }
  throw new Error('Could not resolve @supabase/supabase-js. Run npm install in arcadefx.');
}

function loadFallbackEnvFile(relPath) {
  const fullPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(fullPath)) return {};
  const content = fs.readFileSync(fullPath, 'utf8');
  const vars = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

const fileEnv = {
  ...loadFallbackEnvFile('.env'),
  ...loadFallbackEnvFile('arcadefx/.env')
};

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  fileEnv.SUPABASE_URL ||
  fileEnv.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const SUPABASE_SERVICE_ROLE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  fileEnv.SUPABASE_SERVICE_ROLE_KEY ||
  fileEnv.SUPABASE_SECRET_KEY ||
  ''
).trim();

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'bonfacewana3072@gmail.com').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Muyuka@254';
const DEFAULT_USERNAME = ADMIN_EMAIL === 'bonfacewana3072@gmail.com'
  ? 'bmforex'
  : ADMIN_EMAIL.split('@')[0];

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[ERROR] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  console.error('Export SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your terminal before running this script.');
  process.exit(1);
}

const createClient = loadCreateClient();
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function findAuthUserByEmail(email) {
  const target = email.trim().toLowerCase();
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`auth.admin.listUsers failed: ${error.message}`);
    }
    const users = (data && Array.isArray(data.users)) ? data.users : [];
    const match = users.find(u => (u.email || '').trim().toLowerCase() === target);
    if (match) return match;
    if (users.length < perPage) break;
    page += 1;
  }
  return null;
}

async function ensureAdmin() {
  console.log('====================================================');
  console.log('  BM FOREX HUB — ENSURE ADMINISTRATOR ACCOUNT');
  console.log('====================================================');
  console.log(`Supabase Project : ${SUPABASE_URL}`);
  console.log(`Target Admin     : ${ADMIN_EMAIL}`);

  // 1. Lookup or provision in auth.users
  const existingUser = await findAuthUserByEmail(ADMIN_EMAIL);
  let userId = '';
  let authAction = '';

  const userMetadata = {
    ...(existingUser?.user_metadata || {}),
    email: ADMIN_EMAIL,
    username: existingUser?.user_metadata?.username || DEFAULT_USERNAME,
    first_name: existingUser?.user_metadata?.first_name || 'BONFACE',
    last_name: existingUser?.user_metadata?.last_name || 'MASETE',
    role: 'admin',
    super_admin: true,
    status: 'active',
    email_verified: true
  };

  const appMetadata = {
    ...(existingUser?.app_metadata || {}),
    provider: 'email',
    providers: ['email'],
    role: 'admin',
    roles: ['admin', 'super_admin']
  };

  if (!existingUser) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: userMetadata,
      app_metadata: appMetadata
    });
    if (createErr || !created?.user?.id) {
      throw new Error(`Failed to create auth user: ${createErr?.message || 'Unknown error'}`);
    }
    userId = created.user.id;
    authAction = 'created';
  } else {
    userId = existingUser.id;
    const { error: updateErr } = await supabase.auth.admin.updateUserById(userId, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: userMetadata,
      app_metadata: appMetadata
    });
    if (updateErr) {
      throw new Error(`Failed to update auth user: ${updateErr.message}`);
    }
    authAction = 'updated';
  }

  console.log(`[AUTH] User ${authAction} in auth.users (user_id: ${userId}, email_confirmed: true)`);

  // 2. Ensure matching public.profiles row exists with role='admin' and no duplicate email rows
  const { data: existingProfiles, error: fetchProfErr } = await supabase
    .from('profiles')
    .select('id, email, username, first_name, last_name, role, status')
    .or(`id.eq.${userId},email.ilike.${ADMIN_EMAIL}`);

  if (fetchProfErr) {
    throw new Error(`Failed to query public.profiles: ${fetchProfErr.message}`);
  }

  const rows = Array.isArray(existingProfiles) ? existingProfiles : [];
  const rowById = rows.find(r => r.id === userId);
  const duplicateEmailRows = rows.filter(r => r.id !== userId && (r.email || '').trim().toLowerCase() === ADMIN_EMAIL);

  // Remove any stale duplicate profile rows that have a different UUID for the same email
  for (const dup of duplicateEmailRows) {
    const { error: delDupErr } = await supabase
      .from('profiles')
      .delete()
      .eq('id', dup.id);
    if (!delDupErr) {
      console.log(`[PROFILES] Removed stale duplicate profile row (old_id: ${dup.id})`);
    }
  }

  const preservedRow = rowById || duplicateEmailRows[0] || null;
  const nowIso = new Date().toISOString();
  const profilePayload = {
    id: userId,
    email: ADMIN_EMAIL,
    username: preservedRow?.username || DEFAULT_USERNAME,
    first_name: preservedRow?.first_name || 'BONFACE',
    last_name: preservedRow?.last_name || 'MASETE',
    role: 'admin',
    status: 'active',
    updated_at: nowIso
  };

  let profileAction = '';
  if (rowById) {
    const { error: updProfErr } = await supabase
      .from('profiles')
      .update(profilePayload)
      .eq('id', userId);
    if (updProfErr) {
      throw new Error(`Failed to update public.profiles: ${updProfErr.message}`);
    }
    profileAction = 'updated';
  } else {
    const { error: insProfErr } = await supabase
      .from('profiles')
      .insert({
        ...profilePayload,
        created_at: nowIso
      });
    if (insProfErr) {
      throw new Error(`Failed to insert public.profiles: ${insProfErr.message}`);
    }
    profileAction = 'created';
  }

  console.log(`[PROFILES] Profile ${profileAction} in public.profiles (user_id: ${userId}, role: admin, status: active)`);
  console.log('====================================================');
  console.log('[SUCCESS] Admin account provisioning complete.');
}

ensureAdmin().catch(err => {
  console.error('[FATAL]', err.message || err);
  process.exit(1);
});
