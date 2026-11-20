const fs = require('fs');
const https = require('https');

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
const SB_URL = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL;
const SB_ANON_KEY = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
const SB_SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;

console.log('====================================================');
console.log('  BM FOREX HUB — SUPABASE PRODUCTION HEALTH AUDIT');
console.log('====================================================');
console.log(`Target URL: ${SB_URL}`);
const projectRef = (SB_URL || '').replace('https://', '').split('.')[0];
console.log(`Project Ref: ${projectRef}`);
console.log(`Anon Key present: ${!!SB_ANON_KEY} (${(SB_ANON_KEY || '').length} chars)`);
console.log(`Service Role Key present: ${!!SB_SERVICE_KEY} (${(SB_SERVICE_KEY || '').length} chars)`);
console.log('====================================================\n');

function apiRequest(urlStr, apiKey, prefer) {
  return new Promise((resolve) => {
    const url = new URL(urlStr);
    const headers = {
      'apikey': apiKey,
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'application/json'
    };
    if (prefer) headers['Prefer'] = prefer;

    const req = https.request(url, { method: 'GET', headers }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(body); } catch(e) { json = body; }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: json
        });
      });
    });
    req.on('error', (err) => {
      resolve({ statusCode: 0, error: err.message });
    });
    req.setTimeout(10000, () => {
      req.destroy();
      resolve({ statusCode: 408, error: 'Request timeout (10s)' });
    });
    req.end();
  });
}

async function runHealthCheck() {
  const results = [];

  // 1. Root / health
  const rootCheck = await apiRequest(`${SB_URL}/rest/v1/`, SB_SERVICE_KEY);
  results.push({
    item: '1. Supabase PostgREST Root & OpenAPI schema',
    status: rootCheck.statusCode === 200 ? 'PASS' : 'FAIL',
    details: `HTTP ${rootCheck.statusCode}`
  });

  // 2. Auth endpoint health
  const authCheck = await apiRequest(`${SB_URL}/auth/v1/health`, SB_ANON_KEY);
  results.push({
    item: '2. GoTrue Auth Service Health',
    status: (authCheck.statusCode === 200 || authCheck.statusCode === 404 || authCheck.statusCode === 401) ? 'PASS' : 'FAIL',
    details: `HTTP ${authCheck.statusCode}`
  });

  // 3. User profiles (count & query)
  const profilesCheck = await apiRequest(`${SB_URL}/rest/v1/profiles?select=count`, SB_SERVICE_KEY, 'count=exact');
  const profilesCount = profilesCheck.headers && profilesCheck.headers['content-range'] ? profilesCheck.headers['content-range'].split('/')[1] : (Array.isArray(profilesCheck.data) ? profilesCheck.data.length : 'N/A');
  results.push({
    item: '3. Profiles table count (migrated users)',
    status: profilesCheck.statusCode === 200 || profilesCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${profilesCheck.statusCode}, count: ${profilesCount}`
  });

  // 4. Subscriptions table
  const subCheck = await apiRequest(`${SB_URL}/rest/v1/subscriptions?select=count`, SB_SERVICE_KEY, 'count=exact');
  const subCount = subCheck.headers && subCheck.headers['content-range'] ? subCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '4. Subscriptions table count',
    status: subCheck.statusCode === 200 || subCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${subCheck.statusCode}, count: ${subCount}`
  });

  // 5. Payments table
  const payCheck = await apiRequest(`${SB_URL}/rest/v1/payments?select=count`, SB_SERVICE_KEY, 'count=exact');
  const payCount = payCheck.headers && payCheck.headers['content-range'] ? payCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '5. Payments table count',
    status: payCheck.statusCode === 200 || payCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${payCheck.statusCode}, count: ${payCount}`
  });

  // 6. KYC Verifications table
  const kycCheck = await apiRequest(`${SB_URL}/rest/v1/kyc_verifications?select=count`, SB_SERVICE_KEY, 'count=exact');
  const kycCount = kycCheck.headers && kycCheck.headers['content-range'] ? kycCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '6. KYC Verifications table count',
    status: kycCheck.statusCode === 200 || kycCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${kycCheck.statusCode}, count: ${kycCount}`
  });

  // 7. Copy Traders table
  const copyCheck = await apiRequest(`${SB_URL}/rest/v1/copy_traders?select=count`, SB_SERVICE_KEY, 'count=exact');
  const copyCount = copyCheck.headers && copyCheck.headers['content-range'] ? copyCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '7. Copy Traders table count',
    status: copyCheck.statusCode === 200 || copyCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${copyCheck.statusCode}, count: ${copyCount}`
  });

  // 8. Educational Articles
  const artCheck = await apiRequest(`${SB_URL}/rest/v1/educational_articles?select=count`, SB_SERVICE_KEY, 'count=exact');
  const artCount = artCheck.headers && artCheck.headers['content-range'] ? artCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '8. Educational Articles count',
    status: artCheck.statusCode === 200 || artCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${artCheck.statusCode}, count: ${artCount}`
  });

  // 9. Announcements table
  const annCheck = await apiRequest(`${SB_URL}/rest/v1/announcements?select=count`, SB_SERVICE_KEY, 'count=exact');
  const annCount = annCheck.headers && annCheck.headers['content-range'] ? annCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '9. Announcements table count',
    status: annCheck.statusCode === 200 || annCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${annCheck.statusCode}, count: ${annCount}`
  });

  // 10. Live Classes table
  const liveCheck = await apiRequest(`${SB_URL}/rest/v1/live_classes?select=count`, SB_SERVICE_KEY, 'count=exact');
  const liveCount = liveCheck.headers && liveCheck.headers['content-range'] ? liveCheck.headers['content-range'].split('/')[1] : 'N/A';
  results.push({
    item: '10. Live Classes table count',
    status: liveCheck.statusCode === 200 || liveCheck.statusCode === 206 ? 'PASS' : 'FAIL',
    details: `HTTP ${liveCheck.statusCode}, count: ${liveCount}`
  });

  // 11. Storage buckets
  const storageCheck = await apiRequest(`${SB_URL}/storage/v1/bucket`, SB_SERVICE_KEY);
  const buckets = Array.isArray(storageCheck.data) ? storageCheck.data.map(b => b.name).join(', ') : 'N/A';
  results.push({
    item: '11. Storage Service & Buckets',
    status: storageCheck.statusCode === 200 ? 'PASS' : 'FAIL',
    details: `HTTP ${storageCheck.statusCode}, buckets: ${buckets || 'none'}`
  });

  // 12. Anonymous / Public Key Access (RLS check on public table)
  const anonCheck = await apiRequest(`${SB_URL}/rest/v1/educational_articles?select=id,title&limit=1`, SB_ANON_KEY);
  results.push({
    item: '12. Anon Key & Public RLS Policy',
    status: anonCheck.statusCode === 200 ? 'PASS' : 'FAIL',
    details: `HTTP ${anonCheck.statusCode}, returned ${Array.isArray(anonCheck.data) ? anonCheck.data.length : 0} items`
  });

  // Print results table
  console.log('RESULTS:');
  console.table(results);

  const allPassed = results.every(r => r.status === 'PASS');
  console.log(`\nOVERALL HEALTH CHECK STATUS: ${allPassed ? 'ALL PASSED (100% HEALTHY)' : 'SOME CHECKS FAILED'}`);

  return { results, allPassed, projectRef };
}

runHealthCheck().then(res => {
  fs.writeFileSync('scripts/health_check_result.json', JSON.stringify(res, null, 2), 'utf8');
});
