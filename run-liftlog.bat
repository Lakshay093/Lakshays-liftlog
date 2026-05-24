@echo off
title Lakshay LiftLog Launcher
echo ===================================================
echo ⚡ Starting Lakshay LiftLog Local Server...
echo ===================================================
echo.

:: Change directory to where the batch file is located
cd /d "%~dp0"

:: Check if we are outside the project folder and step in
if exist lakshay-liftlog (
    cd lakshay-liftlog
)

:: Verify Node.js installation
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not found in your system PATH!
    echo Please download and install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b
)

echo [1/2] Launching browser to http://localhost:3000...
:: Wait 2 seconds and open the browser
timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"

echo [2/2] Running development server...
echo Press Ctrl+C in this window to stop the server at any time.
echo.
npm run dev

pause
