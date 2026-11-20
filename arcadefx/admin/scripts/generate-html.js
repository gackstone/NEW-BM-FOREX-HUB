const fs = require('fs');
const path = require('path');

const adminDir = path.resolve(__dirname, '..');
let phpContent = fs.readFileSync(path.join(adminDir, 'index.php'), 'utf8');

// 1. Remove initial php tag (first 5 lines)
phpContent = phpContent.replace(/<\?php[\s\S]*?\?>\s*/, '');

// 2. In-line the three view files
const eliteView = fs.readFileSync(path.join(adminDir, 'views', 'elite_subscriptions.php'), 'utf8');
const copyView = fs.readFileSync(path.join(adminDir, 'views', 'copy_traders.php'), 'utf8');
const kycView = fs.readFileSync(path.join(adminDir, 'views', 'kyc_verifications.php'), 'utf8');

phpContent = phpContent.replace(/<\?php\s+include\s+__DIR__\s*\.\s*'\/views\/elite_subscriptions\.php';\s*\?>/, eliteView);
phpContent = phpContent.replace(/<\?php\s+include\s+__DIR__\s*\.\s*'\/views\/copy_traders\.php';\s*\?>/, copyView);
phpContent = phpContent.replace(/<\?php\s+include\s+__DIR__\s*\.\s*'\/views\/kyc_verifications\.php';\s*\?>/, kycView);

// 3. Replace adminUser echoes with 'Admin'
phpContent = phpContent.replace(/<\?php\s+echo\s+htmlspecialchars\(\$adminUser\);\s*\?>/g, 'Admin');

// 4. Clean up any filemtime tags
phpContent = phpContent.replace(/<\?=\s*file_exists\([^)]+\)\s*\?\s*filemtime\([^)]+\)\s*:\s*1\s*\?>/g, '1');
phpContent = phpContent.replace(/<\?=\s*filemtime\([^)]+\)\s*\?>/g, '1');

// 5. Add auth check script to head
const authScript = '<script>if(!sessionStorage.getItem("bm_admin_auth") && !localStorage.getItem("bm_admin_session")){ window.location.href="login.html"; }</script>';
phpContent = phpContent.replace('</head>', authScript + '\n</head>');

// 6. Update logout link from logout.php to login.html
phpContent = phpContent.replace(/href="logout\.php"/g, 'href="login.html" onclick="sessionStorage.clear();localStorage.removeItem(\'bm_admin_session\');"');

fs.writeFileSync(path.join(adminDir, 'index.html'), phpContent, 'utf8');
console.log('Successfully generated arcadefx/admin/index.html');
