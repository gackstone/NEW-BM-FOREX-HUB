const https = require('https');
const fs = require('fs');

async function testRpc() {
  const envContent = fs.readFileSync('arcadefx/admin/.env', 'utf8');
  const anonKeyMatch = envContent.match(/SUPABASE_ANON\s*=\s*(.+)/);
  const anonKey = anonKeyMatch[1].trim();

  const payload = JSON.stringify({ p_days: 30 });

  const options = {
    hostname: 'rmnudqejyrrklltodiaf.supabase.co',
    port: 443,
    path: '/rest/v1/rpc/get_admin_dashboard_analytics',
    method: 'POST',
    headers: {
      'apikey': anonKey,
      'Authorization': 'Bearer ' + anonKey,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload)
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, data });
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

testRpc().then(res => {
  console.log('RPC test response status:', res.statusCode);
  console.log('RPC test response data:', res.data.substring(0, 300));
}).catch(console.error);
