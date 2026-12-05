#!/bin/sh
set -e

cd "$(dirname "$0")" || exit 1

echo "=================================================="
echo "[Al-Fatich] Menjalankan Migrasi Database (Node.js)"
echo "=================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js tidak ditemukan di sistem ini."
  exit 1
fi

exec node scripts/migrate.js "$@"
