const fs = require('fs');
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
  const targetId = '5d6112a4-0d31-4969-a2a4-50efe5be87f6';
  const targetEmail = 'bonfacewana3072@gmail.com';
  console.log('Auditing target user:', targetId, targetEmail);

  // 1. Get from auth.users by ID
  const { data: userById, error: userErr } = await supabase.auth.admin.getUserById(targetId);
  if (userErr) {
    console.error('Auth user by ID error:', userErr);
  } else {
    console.log('Auth user by ID found:');
    console.log({
      id: userById.user.id,
      email: userById.user.email,
      email_confirmed_at: userById.user.email_confirmed_at,
      last_sign_in_at: userById.user.last_sign_in_at,
      banned_until: userById.user.banned_until,
      app_metadata: userById.user.app_metadata,
      user_metadata: userById.user.user_metadata,
      created_at: userById.user.created_at,
      updated_at: userById.user.updated_at
    });
  }

  // 2. Check public.profiles by ID
  const { data: profileById, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', targetId);
  console.log('Profile by ID:', profileById, 'Error:', profErr);

  // 3. Check public.profiles by Email
  const { data: profileByEmail, error: profEmailErr } = await supabase
    .from('profiles')
    .select('*')
    .ilike('email', '%bonfacewana%');
  console.log('Profiles matching bonfacewana:', profileByEmail, 'Error:', profEmailErr);

  // 4. Check audit_logs table
  const { data: auditCols, error: auditErr } = await supabase
    .from('audit_logs')
    .select('*')
    .limit(1);
  console.log('Audit logs sample columns:', auditCols && auditCols.length > 0 ? Object.keys(auditCols[0]) : 'None', 'Error:', auditErr);

  // 5. Check if any roles or permissions tables exist
  const tables = ['roles', 'user_roles', 'permissions', 'role_permissions', 'admin_users', 'users'];
  for (const t of tables) {
    const { data, error } = await supabase.from(t).select('*').limit(1);
    console.log('Table ' + t + ' check:', error ? error.message : 'EXISTS (count sample: ' + (data ? data.length : 0) + ')');
  }

  // 6. Check public.users table columns and row for bonfacewana
  const { data: usersSample, error: usersSampleErr } = await supabase
    .from('users')
    .select('*')
    .limit(1);
  if (usersSample && usersSample.length > 0) {
    console.log('public.users columns:', Object.keys(usersSample[0]));
  }
  const { data: usersBonface, error: usersBonfaceErr } = await supabase
    .from('users')
    .select('*')
    .eq('id', targetId);
  console.log('Bonface in public.users:', usersBonface, 'Error:', usersBonfaceErr);
}

check().catch(console.error);
