@echo off
setlocal
chcp 65001 >nul
title Stickman Battle - Launcher

set "SCRIPT=%~dp0stickman-launcher.ps1"
if not exist "%SCRIPT%" (
  echo [LOI] Khong tim thay file stickman-launcher.ps1 cung thu muc.
  echo Hay giai nen toan bo file trong goi StickmanBattle-Launcher.zip truoc khi chay.
  echo.
  pause
  exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%"
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo [LOI] Khong the khoi dong Stickman Battle (ma loi: %EXIT_CODE%).
  pause
)

exit /b %EXIT_CODE%
