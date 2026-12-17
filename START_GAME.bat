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
echo Se tu mo trinh duyet tai: http://localhost:5173
echo Nhan Ctrl+C hoac dong cua so nay de tat server.
echo.

rem Cho server khoi dong ~3 giay roi mo trinh duyet mac dinh
start "" /min cmd /c "timeout /t 3 /nobreak >nul & explorer http://localhost:5173"

call npm run dev

endlocal
