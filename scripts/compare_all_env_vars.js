const fs = require('fs');

function parseEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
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

const arcEnv = parseEnv('C:\\Users\\Gackstone_Baraka\\Downloads\\arcadefx\\.env');
const newBmEnv = parseEnv('C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB\\arcadefx\\.env');
const legacyBmEnv = parseEnv('C:\\xampp\\htdocs\\BM Forex\\.env');

const allKeys = new Set([...Object.keys(arcEnv), ...Object.keys(newBmEnv), ...Object.keys(legacyBmEnv)]);

console.log('=== VARIABLE INVENTORY & PRESENCE ===\n');
for (const key of [...allKeys].sort()) {
  const inArc = key in arcEnv;
  const inNewBm = key in newBmEnv;
  const inLegacy = key in legacyBmEnv;
  console.log(`${key.padEnd(35)} inArcadeFX=${inArc ? 'YES' : 'no '} inNewBM=${inNewBm ? 'YES' : 'no '} inLegacyBM=${inLegacy ? 'YES' : 'no '}`);
}
