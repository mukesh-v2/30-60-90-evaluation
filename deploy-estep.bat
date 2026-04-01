@echo off
echo ========================================
echo  Deploying eSTEP
echo  Envirocare Structured Tracking and
echo  Evaluation Platform
echo ========================================

cd "D:\Application Files\30-60-90-evaluation"

echo.
echo [1/7] Checking Git status...
git status

echo.
echo [2/7] Pulling latest changes from GitHub...
git pull origin main

if %errorlevel% neq 0 (
    echo ERROR: Git pull failed!
    pause
    exit /b 1
)

echo.
echo [3/7] Installing dependencies...
call npm install

if %errorlevel% neq 0 (
    echo ERROR: npm install failed!
    pause
    exit /b 1
)

echo.
echo [4/7] Building application...
call npm run build

if %errorlevel% neq 0 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo [5/7] Restarting application with PM2...
pm2 restart estep

if %errorlevel% neq 0 (
    echo INFO: App not running yet. Starting fresh...
    pm2 start ecosystem.config.js
)

echo.
echo [6/7] Restarting scheduler with PM2...
pm2 restart estep-scheduler

if %errorlevel% neq 0 (
    echo INFO: Scheduler not running yet, it will be started by ecosystem config.
)

echo.
echo [7/7] Checking application status...
pm2 status
pm2 logs estep --lines 10 --nostream

echo.
echo ========================================
echo  Deployment completed successfully!
echo  App running at http://estep.envirocarelabs.com
echo ========================================
echo.
pause