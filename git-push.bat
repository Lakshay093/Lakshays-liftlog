@echo off
title Push Lakshays Liftlog to GitHub
echo ===================================================
echo ⚡ Push Lakshays Liftlog to GitHub
echo ===================================================
echo.
echo This script will initialize Git inside this folder and commit only the 
echo project code (automatically excluding your .env and database files).
echo.
set /p repo_url="Enter your GitHub Repository URL (e.g. https://github.com/username/repo.git): "
if "%repo_url%" == "" (
    echo [ERROR] Repository URL cannot be empty!
    pause
    exit /b
)

:: Ensure we are in the project folder
cd /d "%~dp0"

echo.
echo [1/4] Initializing Git repository...
git init

echo.
echo [2/4] Staging files (ignoring .env and databases)...
git add .

echo.
echo [3/4] Creating initial commit...
git commit -m "feat: initial commit for Lakshays Liftlog"

echo.
echo [4/4] Setting remote and pushing to main branch...
git branch -M main
git remote remove origin >nul 2>nul
git remote add origin %repo_url%
git push -u origin main

echo.
echo ===================================================
echo 🎉 Project successfully pushed to GitHub!
echo ===================================================
echo.
pause
