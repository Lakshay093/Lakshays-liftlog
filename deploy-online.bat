@echo off
title Lakshays Liftlog - Cloud Deployer
echo ===================================================
echo ⚡ Lakshays Liftlog Cloud Deployment Assistant
echo ===================================================
echo.
echo This script will guide you through deploying your app online
echo using Vercel (for frontend/server) and Neon (for PostgreSQL).
echo.
echo IMPORTANT CHECKLIST before proceeding:
echo.
echo [ ] 1. Open prisma/schema.prisma and ensure you changed
echo        provider = "sqlite" to provider = "postgresql".
echo.
echo [ ] 2. Create a free account at Vercel.com and Neon.tech,
echo        and copy your Neon PostgreSQL connection string.
echo.
echo ===================================================
set /p confirm="Are you ready to deploy? (Y/N): "
if /i "%confirm%" neq "Y" (
    echo Deployment cancelled.
    exit /b
)

cd /d "%~dp0"
if exist lakshay-liftlog (
    cd lakshay-liftlog
)

echo.
echo ---------------------------------------------------
echo [Step 1/4] Logging into Vercel CLI...
echo ---------------------------------------------------
echo This will open a browser window to authenticate your CLI session.
call vercel login
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Vercel login failed!
    pause
    exit /b
)

echo.
echo ---------------------------------------------------
echo [Step 2/4] Linking and deploying project to Vercel...
echo ---------------------------------------------------
echo When asked, link your repository and choose default options.
echo.
echo NOTE: Vercel will ask you if you want to modify settings.
echo When asked to add environment variables, add:
echo Name: DATABASE_URL
echo Value: [Paste your Neon PostgreSQL URL here]
echo.
call vercel
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Vercel deployment failed!
    pause
    exit /b
)

echo.
echo ---------------------------------------------------
echo [Step 3/4] Migrating database structure...
echo ---------------------------------------------------
echo Syncing models to your Neon PostgreSQL cloud database...
echo (Make sure your local .env file has the Neon DATABASE_URL)
call npx prisma db push
if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Database migration failed. Ensure your local .env has
    echo your cloud DATABASE_URL connection string so Prisma can connect.
)

echo.
echo ---------------------------------------------------
echo [Step 4/4] Seeding default exercises to cloud...
echo ---------------------------------------------------
echo Adding the 44 pre-built exercises to the online database...
call npx ts-node -P tsconfig.seed.json prisma/seed.ts
if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Seeding failed. Ensure your cloud database is reachable.
)

echo.
echo ===================================================
echo 🎉 Deployment commands finished!
echo ===================================================
echo Check your Vercel dashboard to open your live link.
echo.
pause
