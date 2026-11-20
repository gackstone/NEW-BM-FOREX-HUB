const fs = require('fs');
const path = require('path');

const jsFiles = [
  'arcadefx/admin/js/admin.js',
  'arcadefx/admin/js/admin-kyc.js',
  'arcadefx/admin/js/admin-email.js',
  'arcadefx/admin/js/admin-contacts.js',
  'arcadefx/admin/js/admin-ai.js',
  'arcadefx/admin/js/motion.js',
  'arcadefx/admin/js/pwa-install.js'
];

const html = fs.readFileSync('arcadefx/admin/index.html', 'utf8');

for (const file of jsFiles) {
  if (!fs.existsSync(file)) continue;
  const code = fs.readFileSync(file, 'utf8');
  const regex = /document\.getElementById\(['"]([^'"]+)['"]\)\.([a-zA-Z0-9_]+)/g;
  let match;
  const missing = [];
  while ((match = regex.exec(code)) !== null) {
    const id = match[1];
    const prop = match[2];
    if (!html.includes(`id="${id}"`) && !html.includes(`id='${id}'`)) {
      missing.push({ file: path.basename(file), id, prop, line: code.substring(0, match.index).split('\n').length });
    }
  }
  if (missing.length > 0) {
    console.log(`\nMissing IDs in ${file}:`);
    console.table(missing);
  } else {
    console.log(`[CLEAN] ${file}: 0 missing DOM element accesses.`);
  }
}
