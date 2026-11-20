const fs = require('fs');
const path = require('path');

const OLD_REF = 'iwoytmcxmbhmmbrbpzvf';
const NEW_REF = 'rmnudqejyrrklltodiaf';

const excludeDirs = new Set(['node_modules', '.git', 'dist', '.next', '.cache', 'tmp', 'BM_FOREX_HUB_BACKUPS']);

const matches = [];

function searchDir(current) {
  try {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (excludeDirs.has(entry.name)) continue;
        searchDir(path.join(current, entry.name));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (['.js', '.ts', '.tsx', '.jsx', '.php', '.html', '.json', '.env', '.sql', '.md'].includes(ext) || entry.name.startsWith('.env')) {
          const filePath = path.join(current, entry.name);
          try {
            const content = fs.readFileSync(filePath, 'utf8');
            if (content.includes(OLD_REF)) {
              matches.push({ file: filePath, hasOld: true });
            }
          } catch(e) {}
        }
      }
    }
  } catch(e) {}
}

searchDir('.');
console.log(`Found ${matches.length} files referencing old Supabase project ref (${OLD_REF}):`);
matches.forEach(m => console.log('  ' + m.file));
