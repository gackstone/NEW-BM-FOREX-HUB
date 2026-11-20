const fs = require('fs');
const path = require('path');

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupRootDir = path.join('C:', 'Users', 'Gackstone_Baraka', 'Downloads', 'BM_FOREX_HUB_BACKUPS', `backup_${timestamp}`);

console.log('Creating backup directory:', backupRootDir);
fs.mkdirSync(backupRootDir, { recursive: true });

const excludeDirs = new Set(['node_modules', '.git', '.next', 'dist', '.cache', 'tmp', '.vite']);

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn('Source does not exist, skipping:', src);
    return 0;
  }
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      if (excludeDirs.has(entry.name)) continue;
      count += copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      try {
        fs.copyFileSync(srcPath, destPath);
        count++;
      } catch (err) {
        console.error(`Failed to copy ${srcPath} -> ${destPath}: ${err.message}`);
      }
    }
  }
  return count;
}

const targets = [
  { name: 'NEW_BM_FOREX_HUB', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\NEW BM FOREX HUB' },
  { name: 'arcadefx', path: 'C:\\Users\\Gackstone_Baraka\\Downloads\\arcadefx' },
  { name: 'BM_Forex', path: 'C:\\xampp\\htdocs\\BM Forex' }
];

const results = {};
for (const target of targets) {
  console.log(`Backing up ${target.name} from ${target.path}...`);
  const dest = path.join(backupRootDir, target.name);
  const fileCount = copyDirRecursive(target.path, dest);
  results[target.name] = { dest, fileCount };
  console.log(`Backed up ${fileCount} files to ${dest}`);
}

// Verification step
console.log('\n--- VERIFYING BACKUPS ---');
for (const [name, info] of Object.entries(results)) {
  const exists = fs.existsSync(info.dest);
  const sampleEntries = exists ? fs.readdirSync(info.dest) : [];
  console.log(`${name}: exists=${exists}, files=${info.fileCount}, sampleEntries=${sampleEntries.slice(0, 5).join(', ')}`);
}

fs.writeFileSync(path.join(backupRootDir, 'backup_manifest.json'), JSON.stringify({
  timestamp,
  results
}, null, 2), 'utf8');

console.log('\nBackup manifest written to:', path.join(backupRootDir, 'backup_manifest.json'));
