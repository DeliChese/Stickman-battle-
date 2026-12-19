@echo off
setlocal
cd /d "%~dp0"

echo ==============================================
echo    STICKMAN BATTLE - Khoi dong web app
echo ==============================================
echo.

rem Kiem tra Node.js da duoc cai dat chua
where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua cai Node.js.
  echo Hay cai dat Node.js tu: https://nodejs.org
  echo.
  pause
  exit /b 1
)
node -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo [LOI] Can Node.js 22.13 tro len de luu tai khoan.
  pause
  exit /b 1
)

rem Cai dat thu vien neu thieu
if not exist "node_modules" goto :install
if not exist "node_modules\@esotericsoftware\spine-pixi-v8" goto :install
goto :run

:install
echo Dang cai dat thu vien (lan dau chay)...
call npm install
if errorlevel 1 (
  echo [LOI] Cai dat thu vien that bai.
  echo Kiem tra mang va thu lai.
  echo.
  pause
  exit /b 1
)

:run
echo Khoi dong Vite dev server...
echo Se tu mo trinh duyet khi server san sang.
echo Nhan Ctrl+C hoac dong cua so nay de tat server.
echo.

call npm run dev -- --open

endlocal
