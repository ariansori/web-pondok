"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runStartupMigrations = runStartupMigrations;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const promise_1 = __importDefault(require("mysql2/promise"));
const MIGRATION_LOCK_NAME = 'alfatich_db_migrations';
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * Normalisasi SQL agar kompatibel penuh dengan Shared MySQL (seperti Hostinger)
 * yang memakai nama database ber-prefix dan tanpa hak CREATE DATABASE / USE alfatich_db.
 */
function normalizeSqlForTargetDb(rawSql) {
    return rawSql
        .replace(/^\s*CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS\s+`?alfatich_db`?[^;]*;\s*/gim, '')
        .replace(/^\s*USE\s+`?alfatich_db`?\s*;\s*/gim, '');
}
function resolveMigrationsDir() {
    const candidates = [
        path_1.default.resolve(__dirname, 'migrations'),
        path_1.default.resolve(__dirname, '../../src/db/migrations'),
        path_1.default.resolve(process.cwd(), 'dist/db/migrations'),
        path_1.default.resolve(process.cwd(), 'src/db/migrations'),
    ];
    for (const dir of candidates) {
        if (fs_1.default.existsSync(dir))
            return dir;
    }
    return null;
}
async function createMigrationConnection() {
    const host = process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1';
    const port = Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306;
    const user = process.env.DB_USER || process.env.MYSQLUSER || 'alfatich';
    const envPassword = process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD;
    if (process.env.NODE_ENV === 'production' && envPassword === undefined) {
        throw new Error('DB_PASSWORD wajib diset di environment production');
    }
    const password = envPassword ?? 'alfatich123';
    const database = process.env.DB_NAME || process.env.MYSQLDATABASE || 'alfatich_db';
    const maxAttempts = 5;
    const delayMs = 2000;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const conn = await promise_1.default.createConnection({
                host,
                port,
                user,
                password,
                database,
                multipleStatements: true,
            });
            return { conn, database };
        }
        catch (err) {
            if (err?.code === 'ER_BAD_DB_ERROR' && process.env.NODE_ENV !== 'production') {
                const rootConn = await promise_1.default.createConnection({
                    host,
                    port,
                    user,
                    password,
                    multipleStatements: true,
                });
                await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
                await rootConn.changeUser({ database });
                return { conn: rootConn, database };
            }
            if (attempt === maxAttempts) {
                throw err;
            }
            console.log(`⏳ [Auto-Migrate] Menunggu MySQL siap (percobaan ${attempt}/${maxAttempts})...`);
            await sleep(delayMs);
        }
    }
    throw new Error('Gagal terhubung ke MySQL untuk migrasi');
}
/**
 * Menjalankan migrasi SQL yang belum tercatat di tabel `_migrations` saat server start.
 * Menggunakan MySQL advisory lock (GET_LOCK) agar aman terhadap multi-worker startup.
 * Dapat dimatikan kapan saja dengan env `AUTO_MIGRATE=false`.
 */
async function runStartupMigrations() {
    if (process.env.AUTO_MIGRATE === 'false') {
        console.log('ℹ️ [Auto-Migrate] Dinonaktifkan (AUTO_MIGRATE=false).');
        return;
    }
    const migrationsDir = resolveMigrationsDir();
    if (!migrationsDir) {
        console.warn('⚠️ [Auto-Migrate] Direktori migrations tidak ditemukan, melewati migrasi.');
        return;
    }
    const { conn, database } = await createMigrationConnection();
    let lockAcquired = false;
    try {
        const [lockRows] = await conn.query('SELECT GET_LOCK(?, 30) AS acquired', [MIGRATION_LOCK_NAME]);
        lockAcquired = Number(lockRows[0]?.acquired) === 1;
        if (!lockAcquired) {
            console.warn('⚠️ [Auto-Migrate] Gagal memperoleh lock migrasi dalam 30 detik, melewati.');
            return;
        }
        await conn.query(`
      CREATE TABLE IF NOT EXISTS \`_migrations\` (
        \`id\` INT PRIMARY KEY AUTO_INCREMENT,
        \`filename\` VARCHAR(255) NOT NULL UNIQUE,
        \`batch\` INT NOT NULL DEFAULT 1,
        \`executed_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);
        const [executedRows] = await conn.query('SELECT filename FROM `_migrations`');
        const executedFiles = new Set(executedRows.map((r) => String(r.filename)));
        const [batchRows] = await conn.query('SELECT MAX(batch) AS max_batch FROM `_migrations`');
        const currentBatch = (Number(batchRows[0]?.max_batch) || 0) + 1;
        const allFiles = fs_1.default
            .readdirSync(migrationsDir)
            .filter((file) => file.endsWith('.sql'))
            .sort();
        const pendingFiles = allFiles.filter((file) => !executedFiles.has(file));
        if (pendingFiles.length === 0) {
            console.log(`✨ [Auto-Migrate] Database "${database}" sudah up-to-date (${allFiles.length} migrasi).`);
            return;
        }
        console.log(`📦 [Auto-Migrate] Menjalankan ${pendingFiles.length} migrasi baru pada "${database}"...`);
        for (const file of pendingFiles) {
            const filePath = path_1.default.join(migrationsDir, file);
            const rawSql = fs_1.default.readFileSync(filePath, 'utf-8');
            const sql = normalizeSqlForTargetDb(rawSql);
            await conn.query(sql);
            await conn.query('INSERT INTO `_migrations` (filename, batch) VALUES (?, ?)', [
                file,
                currentBatch,
            ]);
            console.log(`   ✅ [Auto-Migrate] ${file} SUKSES`);
        }
        console.log('🎉 [Auto-Migrate] Semua migrasi berhasil dieksekusi!');
    }
    finally {
        if (lockAcquired) {
            try {
                await conn.query('SELECT RELEASE_LOCK(?)', [MIGRATION_LOCK_NAME]);
            }
            catch {
                // Abaikan error saat melepas lock
            }
        }
        await conn.end();
    }
}
//# sourceMappingURL=migrate.js.map