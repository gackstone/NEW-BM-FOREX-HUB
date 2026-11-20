const fs = require('fs');
const content = fs.readFileSync('arcadefx/admin/index.php', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('<section class="section"') || l.includes('id="section')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
