const fs = require('fs');
const path = require('path');

const adminDir = path.resolve(__dirname, '..');
const ASSET_VERSION = '5';

// Resolve public Supabase URL and Anon Key from environment (NEVER service_role key)
const DEFAULT_SB_URL = 'https://rmnudqejyrrklltodiaf.supabase.co';
const DEFAULT_SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8';

const sbUrl = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  DEFAULT_SB_URL
).trim();

const sbAnon = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  DEFAULT_SB_ANON
).trim();

const runtimeConfigScript = `<script>window.BM_ADMIN_CONFIG={SUPABASE_URL:${JSON.stringify(sbUrl)},SUPABASE_ANON_KEY:${JSON.stringify(sbAnon)}};</script>`;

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

// 4. Clean up any filemtime tags and bump version query strings to v=5
phpContent = phpContent.replace(/<\?=\s*file_exists\([^)]+\)\s*\?\s*filemtime\([^)]+\)\s*:\s*1\s*\?>/g, ASSET_VERSION);
phpContent = phpContent.replace(/<\?=\s*filemtime\([^)]+\)\s*\?>/g, ASSET_VERSION);
phpContent = phpContent.replace(/\.(css|js)\?v=1"/g, '.$1?v=' + ASSET_VERSION + '"');
phpContent = phpContent.replace(/src="js\/(theme|pwa-install|motion)\.js"/g, 'src="js/$1.js?v=' + ASSET_VERSION + '"');

// 5. Add runtime config + auth check & session restoration script to head
const authScript = runtimeConfigScript + `\n<script>(function(){try{var raw=localStorage.getItem("bm_admin_session");if(raw){var s=JSON.parse(raw);if(s&&s.token){sessionStorage.setItem("bm_admin_auth","true");sessionStorage.setItem("bm_admin_token",s.token);if(s.refresh_token)sessionStorage.setItem("bm_admin_refresh_token",s.refresh_token);if(s.user||s.email)sessionStorage.setItem("bm_admin_user",s.user||s.email);if(s.role)sessionStorage.setItem("bm_admin_role",s.role);}}if(!sessionStorage.getItem("bm_admin_auth")&&!localStorage.getItem("bm_admin_session")){window.location.replace("login.html");}}catch(e){if(!sessionStorage.getItem("bm_admin_auth")){window.location.replace("login.html");}}})();</script>`;
phpContent = phpContent.replace('</head>', authScript + '\n</head>');

// 6. Update logout link from logout.php to login.html?logout=1
phpContent = phpContent.replace(/href="logout\.php"/g, 'href="login.html?logout=1" data-admin-logout="true" onclick="if(window.BMAdminData&&window.BMAdminData.signOut){event.preventDefault();window.BMAdminData.signOut();}else{sessionStorage.clear();localStorage.removeItem(\'bm_admin_session\');}"');

fs.writeFileSync(path.join(adminDir, 'index.html'), phpContent, 'utf8');
console.log('Successfully generated arcadefx/admin/index.html (asset version v=' + ASSET_VERSION + ')');
