@echo off
chcp 437 >nul
title ZYANIX AI Mailer
color 0A
cls

echo.
echo  ==========================================
echo        ZYANIX - AI Email Outreach
echo           zyanix.shop
echo  ==========================================
echo.

:: ── Fix PATH so Node.js is found ─────────────────────────────────────────────
set "PATH=%PATH%;C:\Program Files\nodejs;%APPDATA%\npm;C:\Program Files (x86)\nodejs"

:: ── Check Node.js ─────────────────────────────────────────────────────────────
node --version >nul 2>&1
if %errorlevel% neq 0 (
    color 0C
    echo  [ERROR] Node.js not found.
    echo.
    echo  Please download and install from: https://nodejs.org
    echo  Choose the LTS version, install it, restart PC, run again.
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('node --version 2^>nul') do set NODE_VER=%%v
echo  [OK] Node.js %NODE_VER% detected
echo.

:: ── Kill old processes on ports 3001 and 5173 ────────────────────────────────
echo  [1/4] Clearing ports...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":3001 "') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":5173 "') do taskkill /f /pid %%a >nul 2>&1
echo  [OK] Ports 3001 and 5173 cleared
echo.

:: ── Install frontend packages if missing ─────────────────────────────────────
echo  [2/4] Checking frontend packages...
if not exist "%~dp0node_modules" (
    echo  Installing... (first time only, takes 1-2 min)
    cd /d "%~dp0"
    call npm install
    if %errorlevel% neq 0 (
        color 0C
        echo  [ERROR] Frontend install failed.
        pause
        exit /b 1
    )
    echo  [OK] Frontend packages installed
) else (
    echo  [OK] Ready
)
echo.

:: ── Install backend packages if missing ──────────────────────────────────────
echo  [3/4] Checking backend packages...
if not exist "%~dp0server\node_modules" (
    echo  Installing... (first time only, takes 1-2 min)
    cd /d "%~dp0server"
    call npm install
    cd /d "%~dp0"
    if %errorlevel% neq 0 (
        color 0C
        echo  [ERROR] Backend install failed.
        pause
        exit /b 1
    )
    echo  [OK] Backend packages installed
) else (
    echo  [OK] Ready
)
echo.

:: ── Start backend ─────────────────────────────────────────────────────────────
echo  [4/4] Starting ZYANIX...
start "ZYANIX Backend" cmd /k "chcp 437 >nul & set PATH=%PATH%;C:\Program Files\nodejs;%APPDATA%\npm & cd /d "%~dp0server" & node index.js"
timeout /t 2 /nobreak >nul

:: ── Start frontend ────────────────────────────────────────────────────────────
start "ZYANIX Frontend" cmd /k "chcp 437 >nul & set PATH=%PATH%;C:\Program Files\nodejs;%APPDATA%\npm & cd /d "%~dp0" & npm run dev"
timeout /t 4 /nobreak >nul

:: ── Open browser ──────────────────────────────────────────────────────────────
start "" "http://localhost:5173"

echo.
echo  ==========================================
echo.
echo   ZYANIX is LIVE!
echo.
echo   Open browser at: http://localhost:5173
echo.
echo   Backend  running on: port 3001
echo   Frontend running on: port 5173
echo.
echo   To stop: close the two black windows.
echo   To restart: run start.bat again.
echo.
echo  ==========================================
echo.
pause
