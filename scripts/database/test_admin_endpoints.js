const https = require('https');
const fs = require('fs');

const env = fs.readFileSync('arcadefx/admin/.env', 'utf8');
const anonKey = env.match(/SUPABASE_ANON\s*=\s*(.+)/)[1].trim();

const testUrls = [
  '/rest/v1/profiles?select=id,created_at&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/payments?select=*&order=created_at.desc&limit=500',
  '/rest/v1/subscriptions?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/copy_traders?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/kyc_verifications?select=*&order=created_at.desc',
  '/rest/v1/articles?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/videos?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/promotions?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/featured_signals?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/announcements?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/live_classes?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/contacts?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/registered_contacts?select=*&order=created_at.desc&limit=1000&offset=0',
  '/rest/v1/ai_settings?limit=1',
  '/rest/v1/ai_conversations?select=*&order=created_at.desc&limit=1000',
  '/rest/v1/admin_audit_logs?select=*&order=created_at.desc&limit=50',
  '/rest/v1/market_overview?select=*&order=created_at.desc&limit=1000&offset=0'
];

async function checkUrl(path) {
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'rmnudqejyrrklltodiaf.supabase.co',
      path,
      method: 'GET',
      headers: {
        'apikey': anonKey,
        'Authorization': 'Bearer ' + anonKey
      }
    }, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        resolve({ path, status: res.statusCode, body: body.substring(0, 120) });
      });
    });
    req.on('error', err => resolve({ path, status: 'ERROR', body: err.message }));
    req.end();
  });
}

async function run() {
  console.log('Testing PostgREST endpoints...');
  for (const url of testUrls) {
    const res = await checkUrl(url);
    console.log(`${res.status} : ${res.path} -> ${res.body}`);
  }
}

run().catch(console.error);
