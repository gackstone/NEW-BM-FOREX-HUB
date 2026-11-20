const fs = require('fs');
['elite_subscriptions.php', 'copy_traders.php', 'kyc_verifications.php'].forEach(f => {
  const p = 'arcadefx/admin/views/' + f;
  if (fs.existsSync(p)) {
    const content = fs.readFileSync(p, 'utf8');
    const firstLine = content.split('\n')[0];
    console.log(f + ' -> ' + firstLine);
  } else {
    console.log(f + ' -> NOT FOUND');
  }
});
