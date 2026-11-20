const fs = require('fs');
const lines = fs.readFileSync('arcadefx/admin/index.php', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.includes('liveClassModal') || l.includes('articleModal') || l.includes('announceModal')) {
    console.log(`${i + 1}: ${l.trim()}`);
  }
});
