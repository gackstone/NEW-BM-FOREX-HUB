const fs = require('fs');
const content = fs.readFileSync('arcadefx/admin/index.php', 'utf8');
const lines = content.split('\n');
['elite', 'copy', 'kyc'].forEach(term => {
  console.log('=== SEARCH FOR:', term);
  lines.forEach((l, i) => {
    if (l.toLowerCase().includes(term)) {
      console.log(`  ${i+1}: ${l.trim().substring(0, 100)}`);
    }
  });
});
