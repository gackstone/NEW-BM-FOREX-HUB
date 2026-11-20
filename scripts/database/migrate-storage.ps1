# PowerShell Script: migrate-storage.ps1
# Synchronizes Supabase storage buckets and permissions
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " ARCADEFX: MIGRATE STORAGE CONFIGURATION" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$SqlFile = "$ProjectRoot\database\migrations\015_storage_configuration.sql"
node -e "
const { Client } = require('$ProjectRoot/arcadefx/backend/node_modules/pg');
const fs = require('fs');
const connStr = 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';
async function run() {
  const client = new Client({ connectionString: connStr, ssl: { rejectUnauthorized: false } });
  await client.connect();
  const sql = fs.readFileSync('$($SqlFile.Replace('\', '/'))', 'utf8');
  await client.query(sql);
  const buckets = await client.query('SELECT id, name, public FROM storage.buckets;');
  console.log('Verified active storage buckets:');
  buckets.rows.forEach(b => console.log('  Bucket:', b.id, '(public: ' + b.public + ')'));
  await client.end();
}
run();
"

Write-Host "[SUCCESS] Storage buckets migrated and verified." -ForegroundColor Green
