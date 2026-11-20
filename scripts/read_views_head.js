const fs = require('fs');
['elite_subscriptions.php', 'copy_traders.php', 'kyc_verifications.php'].forEach(f => {
  const p = 'arcadefx/admin/views/' + f;
  const content = fs.readFileSync(p, 'utf8');
  console.log('=== ' + f + ' ===');
  console.log(content.split('\n').slice(0, 5).join('\n'));
});
