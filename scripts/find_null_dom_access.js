const fs = require('fs');

const code = fs.readFileSync('arcadefx/admin/js/admin.js', 'utf8');

// Match document.getElementById('...').property
const regex = /document\.getElementById\(['"]([^'"]+)['"]\)\.([a-zA-Z0-9_]+)/g;

let match;
const results = [];
while ((match = regex.exec(code)) !== null) {
  results.push({ id: match[1], prop: match[2], index: match.index });
}

console.log(`Found ${results.length} direct getElementById property accesses.`);

const html = fs.readFileSync('arcadefx/admin/index.html', 'utf8');

const missing = [];
for (const r of results) {
  if (!html.includes(`id="${r.id}"`) && !html.includes(`id='${r.id}'`)) {
    missing.push(r);
  }
}

console.log(`\nMISSING DOM ELEMENTS ACCESSED DIRECTLY (${missing.length}):`);
console.table(missing);
