@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

set "PORT=47200"
set "GAME_URL=http://stickman.localhost:%PORT%"
set "HEALTH_URL=http://127.0.0.1:%PORT%"

echo ==============================================
echo    STICKMAN BATTLE - Dev Server
echo    Dia chi: %GAME_URL%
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
echo Khoi dong Vite dev server tai %GAME_URL% ...
echo Se tu mo cua so ung dung khi server san sang.
echo Nhan Ctrl+C hoac dong cua so nay de tat server.
echo.

rem Cho server san sang o tien trinh phu roi mo cua so ung dung rieng
start "" /b powershell -NoProfile -WindowStyle Hidden -Command ^
  "$health='%HEALTH_URL%'; $url='%GAME_URL%'; " ^
  "for ($i=0; $i -lt 120; $i++) { " ^
  "  try { $null = Invoke-WebRequest -Uri $health -UseBasicParsing -TimeoutSec 1; break } catch { Start-Sleep -Milliseconds 250 } " ^
  "} " ^
  "$cands = @(" ^
  "  (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')," ^
  "  (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')," ^
  "  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe')," ^
  "  (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe')," ^
  "  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')" ^
  "); " ^
  "$browser = $cands | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1; " ^
  "if ($browser) { Start-Process -FilePath $browser -ArgumentList ('--app=' + $url) } else { Start-Process $url }"

call npm run dev

endlocal
