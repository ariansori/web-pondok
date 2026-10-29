#!/bin/sh
set -e

echo "=================================================="
echo "🔄 [Al-Fatich Docker] Memeriksa & Menjalankan Migrasi Database..."
bun scripts/migrate.js || echo "⚠️ Peringatan pada migrasi, melanjutkan start server..."
echo "=================================================="

echo "🚀 [Al-Fatich Docker] Memulai Server API..."
exec "$@"
