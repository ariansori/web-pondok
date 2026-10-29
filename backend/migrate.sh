#!/bin/sh
set -e

# Pindah ke direktori backend (tempat script ini berada)
cd "$(dirname "$0")" || exit 1

echo "=================================================="
echo "🚀 [Al-Fatich] Menjalankan Migrasi Database..."
echo "=================================================="

# 1. Cek jika berada di dalam container Docker
if [ -f /.dockerenv ] || [ -f "/app/scripts/migrate.js" ]; then
  if command -v bun >/dev/null 2>&1; then
    exec bun scripts/migrate.js "$@"
  else
    exec node scripts/migrate.js "$@"
  fi
fi

# 2. Cek apakah docker compose container backend sedang berjalan
if command -v docker >/dev/null 2>&1 && docker compose ps --services --filter "status=running" 2>/dev/null | grep -q "backend"; then
  echo "📡 Terdeteksi container alfatich_backend berjalan. Mengeksekusi via Docker..."
  exec docker compose exec backend bun scripts/migrate.js "$@"
fi

# 3. Fallback: Eksekusi langsung dari host (Node.js atau Bun)
if command -v node >/dev/null 2>&1; then
  echo "📡 Mengeksekusi langsung dari Host (Node.js)..."
  exec node scripts/migrate.js "$@"
elif command -v bun >/dev/null 2>&1; then
  echo "📡 Mengeksekusi langsung dari Host (Bun)..."
  exec bun scripts/migrate.js "$@"
elif command -v docker >/dev/null 2>&1; then
  echo "📡 Menjalankan one-off container via Docker Compose..."
  exec docker compose run --rm backend bun scripts/migrate.js "$@"
else
  echo "❌ Error: Node.js, Bun, atau Docker tidak ditemukan di sistem ini."
  exit 1
fi

