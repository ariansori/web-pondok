"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const promise_1 = __importDefault(require("mysql2/promise"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
async function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
async function connectWithRetry() {
    const host = process.env.DB_HOST || 'localhost';
    const port = Number(process.env.DB_PORT) || 3306;
    const user = process.env.DB_USER || 'alfatich';
    const password = process.env.DB_PASSWORD || 'alfatich123';
    const database = process.env.DB_NAME || 'alfatich_db';
    console.log('--------------------------------------------------');
    console.log('🚀 Al-Fatich Database Migration Runner');
    console.log(`📡 Menghubungkan ke MySQL ${host}:${port} (${user})...`);
    console.log('--------------------------------------------------');
    const maxAttempts = 20;
    const delayMs = 2000;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const conn = await promise_1.default.createConnection({
                host,
                port,
                user,
                password,
                multipleStatements: true,
            });
            return { conn, database };
        }
        catch (err) {
            if (attempt === maxAttempts) {
                console.error(`\n❌ Gagal terhubung ke MySQL setelah ${maxAttempts} percobaan:`, err.message);
                console.error('   Periksa konfigurasi DB_HOST, DB_USER, DB_PASSWORD di file .env');
                process.exit(1);
            }
            process.stdout.write(`⏳ Menunggu MySQL siap (percobaan ${attempt}/${maxAttempts})...\r`);
            await sleep(delayMs);
        }
    }
    throw new Error('Connection failed');
}
async function runMigrations() {
    const { conn, database } = await connectWithRetry();
    try {
        await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        await conn.changeUser({ database });
        console.log(`\n✅ Database "${database}" siap digunakan.`);
        await conn.query(`
      CREATE TABLE IF NOT EXISTS \`_migrations\` (
        \`id\` INT PRIMARY KEY AUTO_INCREMENT,
        \`filename\` VARCHAR(255) NOT NULL UNIQUE,
        \`batch\` INT NOT NULL DEFAULT 1,
        \`executed_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);
        const [rows] = await conn.query('SELECT filename FROM `_migrations`');
        const executedFiles = new Set(rows.map((r) => r.filename));
        const [batchRows] = await conn.query('SELECT MAX(batch) as max_batch FROM `_migrations`');
        const currentBatch = (batchRows[0]?.max_batch || 0) + 1;
        let migrationsDir = path_1.default.resolve(__dirname, 'migrations');
        if (!fs_1.default.existsSync(migrationsDir)) {
            migrationsDir = path_1.default.resolve(__dirname, '../src/db/migrations');
        }
        if (!fs_1.default.existsSync(migrationsDir)) {
            migrationsDir = path_1.default.resolve(process.cwd(), 'src/db/migrations');
        }
        if (!fs_1.default.existsSync(migrationsDir)) {
            console.log('⚠️ Direktori migrations tidak ditemukan di:', migrationsDir);
            process.exit(0);
        }
        const allFiles = fs_1.default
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
        for (const file of pendingFiles) {
            const filePath = path_1.default.join(migrationsDir, file);
            const sql = fs_1.default.readFileSync(filePath, 'utf-8');
            process.stdout.write(`⏳ Menjalankan [${file}]... `);
            try {
                await conn.query(sql);
                await conn.query('INSERT INTO `_migrations` (filename, batch) VALUES (?, ?)', [
                    file,
                    currentBatch,
                ]);
                console.log('✅ SUKSES');
            }
            catch (err) {
                console.log('❌ GAGAL');
                console.error(`\nTerjadi kesalahan saat mengeksekusi file "${file}":`);
                console.error(err.message);
                console.log('--------------------------------------------------');
                process.exit(1);
            }
        }
        console.log('\n🎉 Semua migrasi berhasil dieksekusi!');
        console.log('--------------------------------------------------');
    }
    finally {
        await conn.end();
    }
}
runMigrations().catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
});
//# sourceMappingURL=migrate.js.map