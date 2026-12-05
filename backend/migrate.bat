@echo off
setlocal
cd /d "%~dp0"

echo ==================================================
echo [Al-Fatich] Menjalankan Migrasi Database (Node.js)
echo ==================================================

where node >nul 2>nul
if errorlevel 1 (
    echo [Error] Node.js tidak ditemukan di PATH Windows.
    exit /b 1
)

node scripts/migrate.js %*
exit /b %errorlevel%
