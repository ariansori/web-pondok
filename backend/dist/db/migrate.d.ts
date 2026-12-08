/**
 * Menjalankan migrasi SQL yang belum tercatat di tabel `_migrations` saat server start.
 * Menggunakan MySQL advisory lock (GET_LOCK) agar aman terhadap multi-worker startup.
 * Dapat dimatikan kapan saja dengan env `AUTO_MIGRATE=false`.
 */
export declare function runStartupMigrations(): Promise<void>;
//# sourceMappingURL=migrate.d.ts.map