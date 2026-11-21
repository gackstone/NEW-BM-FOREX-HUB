/**
 * BM Forex Hub Admin Portal — Production Build & Pre-flight Verifier
 * Validates all required entry points, stylesheets, scripts, templates,
 * and backend service dependencies for independent Vercel and local deployments.
 */
const fs = require('fs');
const path = require('path');

const adminDir = __dirname;
console.log('====================================================');
console.log('  BM FOREX HUB ADMIN — BUILD & DEPLOYMENT VERIFICATION');
console.log('====================================================');
console.log('  Admin Root:     ', adminDir);
console.log('  Node Version:   ', process.version);
console.log('  Build Timestamp:', new Date().toISOString());
console.log('====================================================');

// Synchronize static HTML entry points
try {
  require('./scripts/generate-html.js');
} catch (e) {
  console.warn('[WARN] Could not run generate-html.js:', e.message);
}

const requiredFiles = [
  'index.html',
  'login.html',
  'index.php',
  'login.php',
  'logout.php',
  'config.php',
  'articles.php',
  'crypto.php',
  'indicator.php',
  'promotions.php',
  'videos.php',
  'BM-ForexHub-Logo-Circle.png',
  'manifest.json',
  'manifest.webmanifest',
  'sw.js',
  'offline.html',
  'css/admin.css',
  'css/theme-light.css',
  'css/motion.css',
  'css/admin-contacts.css',
  'css/admin-email.css',
  'css/admin-mobile.css',
  'js/admin.js',
  'js/theme.js',
  'js/motion.js',
  'js/admin-kyc.js',
  'js/admin-email.js',
  'js/admin-contacts.js',
  'js/admin-ai.js',
  'js/pwa-install.js',
  'icons/icon-192x192.png',
  'icons/icon-512x512.png',
  'engine_config.php',
  'didit-config.php',
  'api/indicator-management.php',
  'api/subscription-management.php',
  'api/kyc-management.php',
  'api/otp.php',
  'api/password-reset.php',
  'api/register-user.php',
  'api/user-management.php',
  'api/articles.php',
  'api/crypto.php',
  'api/promotions.php',
  'api/videos.php',
  'views/copy_traders.php',
  'views/elite_subscriptions.php',
  'views/kyc_verifications.php',
  'market_overview/index.php',
  'market_overview/manage.php'
];

let missing = 0;
for (const relPath of requiredFiles) {
  const fullPath = path.join(adminDir, relPath);
  if (fs.existsSync(fullPath)) {
    // Verified
  } else {
    console.error(`[ERROR] Missing required file: ${relPath}`);
    missing++;
  }
}

// Ensure required runtime storage directories exist
const storageDirs = [
  'storage',
  'storage/db',
  'storage/logs',
  'storage/otp'
];

for (const dir of storageDirs) {
  const fullDir = path.join(adminDir, dir);
  if (!fs.existsSync(fullDir)) {
    fs.mkdirSync(fullDir, { recursive: true });
    console.log(`[INIT] Created storage directory: ${dir}`);
  }
}

if (missing > 0) {
  console.error(`[FAIL] Admin build failed: ${missing} required file(s) missing.`);
  process.exit(1);
}

// Verify JavaScript syntax across all admin JS files using node --check
const { execFileSync } = require('child_process');
const jsFilesToCheck = [
  'sw.js',
  'build.js',
  'scripts/generate-html.js',
  'js/admin.js',
  'js/admin-kyc.js',
  'js/admin-ai.js',
  'js/admin-contacts.js',
  'js/admin-email.js',
  'js/motion.js',
  'js/pwa-install.js',
  'js/theme.js'
];

for (const jsRel of jsFilesToCheck) {
  const jsFull = path.join(adminDir, jsRel);
  try {
    execFileSync(process.execPath, ['--check', jsFull], { stdio: 'pipe' });
  } catch (err) {
    console.error(`[SYNTAX ERROR] Failed syntax check in ${jsRel}:`);
    console.error(err.stderr ? err.stderr.toString() : err.message);
    process.exit(1);
  }
}

console.log(`[SUCCESS] Syntax verified across all ${jsFilesToCheck.length} JavaScript files (0 errors).`);
console.log(`[SUCCESS] All ${requiredFiles.length} critical admin files and directories verified.`);
console.log('✓ BM Forex Hub Admin build verification passed successfully.');
process.exit(0);
