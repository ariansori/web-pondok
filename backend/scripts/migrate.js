const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const fs = require('fs');

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectWithRetry() {
  const host = process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306;
  const user = process.env.DB_USER || process.env.MYSQLUSER || 'root';
  const password = process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '';
  const database = process.env.DB_NAME || process.env.MYSQLDATABASE || 'alfatich_db';

  console.log('--------------------------------------------------');
  console.log('🚀 Al-Fatich Database Migration Runner (Node.js)');
  console.log(`📡 Menghubungkan ke MySQL ${host}:${port} (${user} -> ${database})...`);
  console.log('--------------------------------------------------');

  const maxAttempts = 10;
  const delayMs = 2000;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      // Coba konek langsung ke DB target (kompatibel penuh dengan Shared MySQL Hostinger tanpa hak CREATE DATABASE)
      const conn = await mysql.createConnection({
        host,
        port,
        user,
        password,
        database,
        multipleStatements: true,
      });
      return { conn, database, createdNow: false };
    } catch (err) {
      // Jika database belum ada di lokal Windows, buat otomatis
      if (err.code === 'ER_BAD_DB_ERROR') {
        const rootConn = await mysql.createConnection({
          host,
          port,
          user,
          password,
          multipleStatements: true,
        });
        await rootConn.query(
          `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
        );
        await rootConn.changeUser({ database });
        return { conn: rootConn, database, createdNow: true };
      }

      if (attempt === maxAttempts) {
        console.error(`\n❌ Gagal terhubung ke MySQL setelah ${maxAttempts} percobaan:`, err.message);
        console.error('   Pastikan MySQL Windows (Laragon/XAMPP/Service) aktif dan DB_HOST/DB_PORT/DB_USER/DB_PASSWORD di backend/.env benar.');
        process.exit(1);
      }
      process.stdout.write(`⏳ Menunggu MySQL siap (percobaan ${attempt}/${maxAttempts})...\r`);
      await sleep(delayMs);
    }
  }
}

/**
 * Normalisasi SQL agar kompatibel dengan Shared MySQL Hostinger
 * (nama database ber-prefix seperti u123456_alfatich dan tanpa hak CREATE DATABASE / USE alfatich_db).
 */
function normalizeSqlForTargetDb(rawSql) {
  return rawSql
    .replace(/^\s*CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS\s+`?alfatich_db`?[^;]*;\s*/gim, '')
    .replace(/^\s*USE\s+`?alfatich_db`?\s*;\s*/gim, '');
}

async function runMigrations() {
  const { conn, database, createdNow } = await connectWithRetry();

  try {
    console.log(`\n✅ Terhubung ke database "${database}"${createdNow ? ' (baru dibuat)' : ''}.`);

    // 1. Buat tabel pelacak migrasi
    await conn.query(`
      CREATE TABLE IF NOT EXISTS \`_migrations\` (
        \`id\` INT PRIMARY KEY AUTO_INCREMENT,
        \`filename\` VARCHAR(255) NOT NULL UNIQUE,
        \`batch\` INT NOT NULL DEFAULT 1,
        \`executed_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 2. Ambil daftar file yang sudah dieksekusi
    const [rows] = await conn.query('SELECT filename FROM `_migrations`');
    const executedFiles = new Set(rows.map((r) => r.filename));

    const [batchRows] = await conn.query('SELECT MAX(batch) as max_batch FROM `_migrations`');
    const currentBatch = (batchRows[0]?.max_batch || 0) + 1;

    // 3. Cari folder migrations
    let migrationsDir = path.resolve(__dirname, '../src/db/migrations');
    if (!fs.existsSync(migrationsDir)) {
      migrationsDir = path.resolve(process.cwd(), 'src/db/migrations');
    }

    if (!fs.existsSync(migrationsDir)) {
      console.log('⚠️ Direktori migrations tidak ditemukan di:', migrationsDir);
      process.exit(0);
    }

    const allFiles = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    const pendingFiles = allFiles.filter((file) => !executedFiles.has(file));

    if (pendingFiles.length === 0) {
      console.log('✨ Database sudah up-to-date! Tidak ada migrasi baru.');
      console.log('--------------------------------------------------');
      await conn.end();
      process.exit(0);
    }

    console.log(`📦 Ditemukan ${pendingFiles.length} file migrasi baru untuk dieksekusi:\n`);

    // 4. Jalankan migrasi yang belum dieksekusi
    for (const file of pendingFiles) {
      const filePath = path.join(migrationsDir, file);
      const rawSql = fs.readFileSync(filePath, 'utf-8');
      const sql = normalizeSqlForTargetDb(rawSql);

      process.stdout.write(`⏳ Menjalankan [${file}]... `);

      try {
        await conn.query(sql);
        await conn.query('INSERT INTO `_migrations` (filename, batch) VALUES (?, ?)', [
          file,
          currentBatch,
        ]);
        console.log('✅ SUKSES');
      } catch (err) {
        console.log('❌ GAGAL');
        console.error(`\nTerjadi kesalahan saat mengeksekusi file "${file}":`);
        console.error(err.message);
        console.log('--------------------------------------------------');
        process.exit(1);
      }
    }

    console.log('\n🎉 Semua migrasi berhasil dieksekusi!');
    console.log('--------------------------------------------------');
  } finally {
    if (conn) await conn.end();
  }
}

runMigrations().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
