const fs = require('fs');
const crypto = require('crypto');

function getPngInfo(path) {
  if (!fs.existsSync(path)) return { error: 'Not found' };
  const buf = fs.readFileSync(path);
  const hash = crypto.createHash('sha256').update(buf).digest('hex').substring(0, 12);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { size: buf.length, width, height, hash };
}

const files = [
  'C:/xampp/htdocs/BM Forex/BM-ForexHub-Logo-Circle.png',
  'C:/xampp/htdocs/BM Forex/icons/icon-192x192.png',
  'C:/xampp/htdocs/BM Forex/icons/icon-512x512.png',
  'arcadefx/frontend/public/BM-ForexHub-Logo-Circle.png',
  'arcadefx/frontend/public/logo.png',
  'arcadefx/frontend/public/favicon.png',
  'arcadefx/frontend/public/icons/icon-192x192.png',
  'arcadefx/frontend/public/icons/icon-512x512.png',
  'arcadefx/frontend/public/pwa-192x192.png',
  'arcadefx/frontend/public/pwa-512x512.png',
  'arcadefx/frontend/public/apple-touch-icon.png',
  'arcadefx/frontend/public/brand/arcade-fx-mark.png',
  'arcadefx/frontend/public/brand/arcadefx-logo.png',
  'arcadefx/frontend/public/brand/bmforexhub-logo.png',
  'arcadefx/admin/BM-ForexHub-Logo-Circle.png',
  'arcadefx/admin/logo.png',
  'arcadefx/admin/icons/icon-192x192.png',
  'arcadefx/admin/icons/icon-512x512.png'
];

for (const f of files) {
  console.log(f, getPngInfo(f));
}
