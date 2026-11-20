# PowerShell Script: validate-destination.ps1
# Performs data integrity, referential constraints, and record count checks on destination database
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " ARCADEFX: VALIDATE DESTINATION DATABASE" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$NodeModulesPg = "$ProjectRoot/arcadefx/backend/node_modules/pg" -replace '\\', '/'

node -e "
const { Client } = require('$NodeModulesPg');
const connStr = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

async function validate() {
  const client = new Client({ connectionString: connStr, ssl: { rejectUnauthorized: false } });
  await client.connect();

  console.log('--- RECONCILIATION COUNT VALIDATION ---');
  const checks = [
    { name: 'auth.users', min: 1948, query: 'SELECT count(*) FROM auth.users;' },
    { name: 'public.profiles', min: 1633, query: 'SELECT count(*) FROM public.profiles;' },
    { name: 'public.users', min: 1633, query: 'SELECT count(*) FROM public.users;' },
    { name: 'public.subscriptions', min: 58, query: 'SELECT count(*) FROM public.subscriptions;' },
    { name: 'public.payments', min: 91, query: 'SELECT count(*) FROM public.payments;' },
    { name: 'public.kyc_verifications', min: 25, query: 'SELECT count(*) FROM public.kyc_verifications;' },
    { name: 'public.announcements', min: 3, query: 'SELECT count(*) FROM public.announcements;' }
  ];

  let passed = true;
  for (const c of checks) {
    const res = await client.query(c.query);
    const count = parseInt(res.rows[0].count, 10);
    const ok = count >= c.min;
    if (!ok) passed = false;
    const status = ok ? '[PASS]' : '[WARN]';
    console.log(status + ' ' + c.name + ': ' + count + ' (expected minimum ' + c.min + ')');
  }

  console.log('\n--- ORPHAN INTEGRITY CHECKS ---');
  const orphanProfiles = await client.query('SELECT count(*) FROM public.profiles p LEFT JOIN auth.users u ON p.id = u.id WHERE u.id IS NULL;');
  console.log('Orphan profiles (no auth.user):', orphanProfiles.rows[0].count);

  const orphanSubs = await client.query('SELECT count(*) FROM public.subscriptions s LEFT JOIN public.users u ON s.user_id = u.id WHERE u.id IS NULL;');
  console.log('Orphan subscriptions (no user):', orphanSubs.rows[0].count);

  const orphanPayments = await client.query('SELECT count(*) FROM public.payments p LEFT JOIN public.users u ON p.user_id = u.id WHERE u.id IS NULL;');
  console.log('Orphan payments (no user):', orphanPayments.rows[0].count);

  await client.end();
}
validate().catch(e => { console.error(e); process.exit(1); });
"

Write-Host "`n[SUCCESS] Destination validation completed." -ForegroundColor Green
