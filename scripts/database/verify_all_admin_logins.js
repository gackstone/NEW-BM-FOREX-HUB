const https = require('https');
const fs = require('fs');

const env = fs.readFileSync('arcadefx/admin/.env', 'utf8');
const anonKey = env.match(/SUPABASE_ANON\s*=\s*(.+)/)[1].trim();

const testEmails = [
  'bonfacewana3072@gmail.com',
  'gackstoneb@gmail.com',
  'langatgift6@gmail.com',
  'info@admin.bmforexhub.exchange'
];

async function testAuth(email) {
  const payload = JSON.stringify({
    email,
    password: 'MockValidationPassword123!',
    grant_type: 'password'
  });

  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'rmnudqejyrrklltodiaf.supabase.co',
      path: '/auth/v1/token?grant_type=password',
      method: 'POST',
      headers: {
        'apikey': anonKey,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => resolve({ email, status: res.statusCode, body: data }));
    });
    req.on('error', err => resolve({ email, status: 'ERROR', body: err.message }));
    req.write(payload);
    req.end();
  });
}

async function run() {
  console.log('Testing authentication endpoint across admin accounts...');
  for (const email of testEmails) {
    const res = await testAuth(email);
    console.log(`${res.status} [${res.email}] -> ${res.body}`);
  }
}

run();
