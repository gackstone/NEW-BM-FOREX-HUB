const https = require('https');

async function testAuth(email, password) {
  const payload = JSON.stringify({
    email,
    password,
    grant_type: 'password'
  });

  const options = {
    hostname: 'rmnudqejyrrklltodiaf.supabase.co',
    port: 443,
    path: '/auth/v1/token?grant_type=password',
    method: 'POST',
    headers: {
      'apikey': process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDAwMjcyMzksImV4cCI6MjA1NTYwMzIzOX0.N9hL63eA3KszdIff1kYk5ZzV0f2Q8b2Sj1Q8x-x-xxx', // placeholder if not in env
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload)
    }
  };

  // Read .env for actual key
  const fs = require('fs');
  const envContent = fs.readFileSync('arcadefx/admin/.env', 'utf8');
  const anonKeyMatch = envContent.match(/SUPABASE_ANON\s*=\s*(.+)/);
  if (anonKeyMatch) {
    options.headers['apikey'] = anonKeyMatch[1].trim();
  }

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

async function run() {
  console.log('Testing bonfacewana3072@gmail.com...');
  const res1 = await testAuth('bonfacewana3072@gmail.com', 'SomePassword123!');
  console.log('bonfacewana status:', res1.statusCode, res1.data);

  console.log('\nTesting gackstoneb@gmail.com...');
  const res2 = await testAuth('gackstoneb@gmail.com', 'SomePassword123!');
  console.log('gackstoneb status:', res2.statusCode, res2.data);
}

run().catch(console.error);
