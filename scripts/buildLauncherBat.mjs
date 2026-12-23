import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const launcherDir = path.join(rootDir, 'launcher');
const ps1Path = path.join(launcherDir, 'stickman-launcher.ps1');
const batPath = path.join(launcherDir, 'StickmanBattle.bat');

const MARKER = '::___STICKMAN_PS1_BEGIN___';

export function buildLauncherBat() {
  let ps1Content = readFileSync(ps1Path, 'utf8');
  // Strip any leading UTF-8 BOM inside the embedded payload; the extractor writes UTF-8 BOM cleanly.
  if (ps1Content.charCodeAt(0) === 0xfeff) {
    ps1Content = ps1Content.slice(1);
  }
  if (ps1Content.includes(MARKER)) {
    throw new Error(`stickman-launcher.ps1 must not contain marker ${MARKER}`);
  }
  // Normalize payload line endings to CRLF for Windows PowerShell consistency.
  const normalizedPs1 = ps1Content.replace(/\r?\n/g, '\r\n').trimEnd() + '\r\n';

  // Pure ASCII batch header (NO UTF-8 BOM) so cmd.exe executes every line cleanly.
  // Passes paths via environment variables to survive spaces and Vietnamese characters.
  const headerLines = [
    '@echo off',
    'setlocal',
    'chcp 65001 >nul',
    'title Stickman Battle - Launcher',
    '',
    'set "SELF_BAT=%~f0"',
    'set "TARGET_DIR=%LOCALAPPDATA%\\StickmanBattle\\launcher"',
    'set "TARGET_BAT=%TARGET_DIR%\\StickmanBattle.bat"',
    'set "TARGET_PS1=%TARGET_DIR%\\stickman-launcher.ps1"',
    '',
    'powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference=\'Stop\'; $m=\'::___STICKMAN\'+\'_PS1_BEGIN___\'; if (-not (Test-Path $env:TARGET_DIR)) { New-Item -ItemType Directory -Path $env:TARGET_DIR -Force | Out-Null }; $raw=[System.IO.File]::ReadAllText($env:SELF_BAT,[System.Text.Encoding]::UTF8); $i=$raw.IndexOf($m); if ($i -lt 0) { throw \'Khong tim thay ma launcher nhung ben trong file .bat.\' }; $ps=$raw.Substring($i+$m.Length).TrimStart([char]13,[char]10,[char]0xFEFF); [System.IO.File]::WriteAllText($env:TARGET_PS1,$ps,(New-Object System.Text.UTF8Encoding($true))); $s=[System.IO.Path]::GetFullPath($env:SELF_BAT); $d=[System.IO.Path]::GetFullPath($env:TARGET_BAT); if ($s -ine $d) { Copy-Item -Path $s -Destination $d -Force }; Unblock-File -Path $env:TARGET_PS1 -ErrorAction SilentlyContinue; Unblock-File -Path $env:TARGET_BAT -ErrorAction SilentlyContinue"',
    'if errorlevel 1 (',
    '  echo.',
    '  echo [LOI] Khong the chuan bi bo cai dat Stickman Battle.',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%TARGET_PS1%"',
    'set "EXIT_CODE=%ERRORLEVEL%"',
    '',
    'if not "%EXIT_CODE%"=="0" (',
    '  echo.',
    '  echo [LOI] Khong the khoi dong Stickman Battle (ma loi: %EXIT_CODE%^).',
    '  pause',
    ')',
    '',
    'exit /b %EXIT_CODE%',
    MARKER,
  ];

  const output = headerLines.join('\r\n') + '\r\n' + normalizedPs1;
  // Write UTF-8 WITHOUT BOM for cmd.exe compatibility.
  writeFileSync(batPath, output, 'utf8');
  return { batPath, bytes: Buffer.byteLength(output, 'utf8') };
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  return import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
}

if (isDirectExecution()) {
  const result = buildLauncherBat();
  console.log(`[launcher:build] Generated self-contained ${result.batPath} (${(result.bytes / 1024).toFixed(1)} KB)`);
}
