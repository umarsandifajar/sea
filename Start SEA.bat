@echo off
cd /d "%~dp0"
title SEA — Cloud Ocean Gateway

where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
  echo Error: Node.js is not installed. Please install Node.js LTS from https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies ^(first run^)...
  call npm install
)

if not exist ".next" (
  echo Building SEA for first launch...
  call npm run build
)

echo Starting SEA on http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
call npm run start
