@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ==================================================
echo [Al-Fatich] Menjalankan Migrasi Database...
echo ==================================================

:: 1. Cek docker native di Windows
where docker >nul 2>nul
if !errorlevel! equ 0 (
    docker compose ps --services --filter "status=running" 2>nul | findstr /i "backend" >nul
    if !errorlevel! equ 0 (
        echo [Info] Mengeksekusi via Docker Compose native...
        docker compose exec backend bun scripts/migrate.js %*
        goto :end
    )
)

:: 2. Cek docker via WSL
where wsl >nul 2>nul
if !errorlevel! equ 0 (
    wsl docker compose ps --services --filter "status=running" 2>nul | findstr /i "backend" >nul
    if !errorlevel! equ 0 (
        echo [Info] Mengeksekusi via Docker Compose WSL...
        wsl docker compose exec backend bun scripts/migrate.js %*
        goto :end
    )
)

:: 3. Eksekusi langsung dari Windows Host via Node.js
where node >nul 2>nul
if !errorlevel! equ 0 (
    echo [Info] Mengeksekusi langsung dari Host Node.js...
    node scripts/migrate.js %*
    goto :end
)

:: 4. Eksekusi langsung dari Windows Host via Bun
where bun >nul 2>nul
if !errorlevel! equ 0 (
    echo [Info] Mengeksekusi langsung dari Host Bun...
    bun scripts/migrate.js %*
    goto :end
)

echo [Error] Node.js, Bun, atau Docker tidak ditemukan.
exit /b 1

:end
