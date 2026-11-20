const fs = require('fs');
const path = require('path');
const { createClient } = require('../arcadefx/backend/node_modules/@supabase/supabase-js');

function parseEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const content = fs.readFileSync(filePath, 'utf8');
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

const env = parseEnv('arcadefx/.env');
const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
  console.log('--- SUPABASE AUTH AUDIT ---');
  console.log('Target URL:', env.SUPABASE_URL);

  // Check if user exists by ID 6883ca0b-1a23-4a52-96bd-491f5b33bd71
  const { data: userById, error: userByIdErr } = await supabase.auth.admin.getUserById('6883ca0b-1a23-4a52-96bd-491f5b33bd71');
  console.log('User by ID 6883ca0b-1a23-4a52-96bd-491f5b33bd71:', userById, 'Error:', userByIdErr);

  // Search user across pages
  let page = 1;
  let foundUser = null;
  while (true) {
    const { data: pageData, error: pageErr } = await supabase.auth.admin.listUsers({ page, perPage: 100 });
    if (pageErr || !pageData.users || pageData.users.length === 0) break;
    const match = pageData.users.find(u => u.email && u.email.toLowerCase() === 'gackstoneb@gmail.com');
    if (match) {
      foundUser = match;
      break;
    }
    if (pageData.users.length < 100) break;
    page++;
  }
  console.log('Search across all auth.users found:', foundUser);

  // 2. Check public.profiles
  const { data: profileData, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .ilike('email', '%gackstoneb%');
  console.log('Profiles matching gackstoneb:', profileData, 'Error:', profileErr);

  // 3. Check public.profiles columns & sample row
  const { data: sampleProfile, error: sampleErr } = await supabase
    .from('profiles')
    .select('*')
    .limit(1);
  if (sampleProfile && sampleProfile.length > 0) {
    console.log('Sample profile columns:', Object.keys(sampleProfile[0]));
    console.log('Sample profile row:', sampleProfile[0]);
  }

  // 4. Check all distinct roles in public.profiles
  const { data: rolesData, error: rolesErr } = await supabase
    .from('profiles')
    .select('role')
    .limit(500);
  if (rolesData) {
    const rolesSet = new Set(rolesData.map(r => r.role));
    console.log('Distinct roles in profiles sample:', Array.from(rolesSet));
  }

  // 5. Check if any admin users already exist
  const { data: existingAdmins, error: adminErr } = await supabase
    .from('profiles')
    .select('id, email, role, full_name, is_admin')
    .or('role.eq.admin,role.eq.super_admin,is_admin.eq.true');
  console.log('Existing admins in profiles:', existingAdmins, 'Error:', adminErr);
}

check().catch(console.error);
