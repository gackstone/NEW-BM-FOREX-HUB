const fs = require('fs');
const path = require('path');

function parseEnv(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const vars = {};
  for (const line of lines) {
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

function sanitizeVal(key, val) {
  if (!val) return '(empty)';
  if (key.includes('URL') || key.includes('DOMAIN') || key.includes('PORT') || key.includes('ENV') || key.includes('MODE') || key.includes('PROJECT')) {
    return val;
  }
  if (val.length <= 8) return '***';
  return val.slice(0, 4) + '...' + val.slice(-4) + ` (${val.length} chars)`;
}

const envFiles = [
  { name: 'arcadefx_root', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\arcadefx\\.env' },
  { name: 'arcadefx_local', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\arcadefx\\.env.local' },
  { name: 'new_bm_root', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\.env' },
  { name: 'new_bm_arcadefx_root', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\arcadefx\\.env' },
  { name: 'new_bm_arcadefx_local', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\arcadefx\\.env.local' },
  { name: 'new_bm_backend', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\arcadefx\\backend\\.env' },
  { name: 'new_bm_frontend', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\arcadefx\\frontend\\.env' },
  { name: 'legacy_bm_forex', path: 'C:\\xampp\\htdocs\\BM Forex\\.env' }
];

console.log('=== ENVIRONMENT FILES AUDIT ===\n');
const parsed = {};
for (const item of envFiles) {
  const vars = parseEnv(item.path);
  if (!vars) {
    console.log(`[FILE MISSING] ${item.name}: ${item.path}`);
  } else {
    parsed[item.name] = vars;
    console.log(`[FOUND] ${item.name}: ${item.path} (${Object.keys(vars).length} variables)`);
  }
}

console.log('\n=== SUPABASE CONFIGURATION COMPARISON ===\n');
for (const [name, vars] of Object.entries(parsed)) {
  console.log(`-- ${name} --`);
  for (const [k, v] of Object.entries(vars)) {
    if (k.toLowerCase().includes('supabase') || k.toLowerCase().includes('db') || k.toLowerCase().includes('postgres')) {
      console.log(`  ${k} = ${sanitizeVal(k, v)}`);
    }
  }
}
