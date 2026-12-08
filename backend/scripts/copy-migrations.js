const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, '../src/db/migrations');
const destDir = path.resolve(__dirname, '../dist/db/migrations');

if (!fs.existsSync(srcDir)) {
  console.warn('⚠️ Direktori migrations tidak ditemukan:', srcDir);
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(srcDir, destDir, { recursive: true });
console.log('✅ File migrasi SQL disalin ke dist/db/migrations');
