@echo off
setlocal
chcp 65001 >nul
title Stickman Battle - Launcher

set "SELF_BAT=%~f0"
set "TARGET_DIR=%LOCALAPPDATA%\StickmanBattle\launcher"
set "TARGET_BAT=%TARGET_DIR%\StickmanBattle.bat"
set "TARGET_PS1=%TARGET_DIR%\stickman-launcher.ps1"

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $m='::___STICKMAN'+'_PS1_BEGIN___'; if (-not (Test-Path $env:TARGET_DIR)) { New-Item -ItemType Directory -Path $env:TARGET_DIR -Force | Out-Null }; $raw=[System.IO.File]::ReadAllText($env:SELF_BAT,[System.Text.Encoding]::UTF8); $i=$raw.IndexOf($m); if ($i -lt 0) { throw 'Khong tim thay ma launcher nhung ben trong file .bat.' }; $ps=$raw.Substring($i+$m.Length).TrimStart([char]13,[char]10,[char]0xFEFF); [System.IO.File]::WriteAllText($env:TARGET_PS1,$ps,(New-Object System.Text.UTF8Encoding($true))); $s=[System.IO.Path]::GetFullPath($env:SELF_BAT); $d=[System.IO.Path]::GetFullPath($env:TARGET_BAT); if ($s -ine $d) { Copy-Item -Path $s -Destination $d -Force }; Unblock-File -Path $env:TARGET_PS1 -ErrorAction SilentlyContinue; Unblock-File -Path $env:TARGET_BAT -ErrorAction SilentlyContinue"
if errorlevel 1 (
  echo.
  echo [LOI] Khong the chuan bi bo cai dat Stickman Battle.
  pause
  exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%TARGET_PS1%"
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo [LOI] Khong the khoi dong Stickman Battle (ma loi: %EXIT_CODE%^).
  pause
)

exit /b %EXIT_CODE%
::___STICKMAN_PS1_BEGIN___
#requires -Version 5.1
# Stickman Battle - Zero-Install Windows Launcher (Portable Node 22 + Auto-Update + Offline 100%)
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = "SilentlyContinue"

# ─── Cấu hình phát hành ─────────────────────────────────────────────────────
$RepoSlug      = "DeliChese/Stickman-battle-"
$ReleaseTag    = "client-latest"
$ManifestUrl   = "https://github.com/$RepoSlug/releases/download/$ReleaseTag/release-manifest.json"
$NodeVersion   = "22.14.0"
$NodeZipUrl    = "https://nodejs.org/dist/v$NodeVersion/node-v$NodeVersion-win-x64.zip"

$Port = 47200
if ($env:STICKMAN_PORT -and ($env:STICKMAN_PORT -match '^\d+$')) {
    $parsedPort = [int]$env:STICKMAN_PORT
    if ($parsedPort -ge 1024 -and $parsedPort -le 65535) {
        $Port = $parsedPort
    }
}

$GameUrl       = "http://stickman.localhost:$Port"
$HealthUrl     = "http://127.0.0.1:$Port/api/health"
$InstallRoot   = Join-Path $env:LOCALAPPDATA "StickmanBattle"
$LauncherDir   = Join-Path $InstallRoot "launcher"
$RuntimeDir    = Join-Path $InstallRoot "runtime"
$NodeDir       = Join-Path $RuntimeDir "node"
$NodeExe       = Join-Path $NodeDir "node.exe"
$AppDir        = Join-Path $InstallRoot "app"
$VersionFile   = Join-Path $InstallRoot "version.json"
$TempDir       = Join-Path $InstallRoot "temp"
$LogFile       = Join-Path $InstallRoot "launcher.log"

$SkipShortcut        = ($env:STICKMAN_SKIP_SHORTCUT -eq "1")
$SkipBrowser         = ($env:STICKMAN_SKIP_BROWSER -eq "1")
$TestExitAfterHealth = ($env:STICKMAN_TEST_EXIT_AFTER_HEALTH -eq "1")

function Write-LauncherLog {
    param([string]$Message)
    try {
        Ensure-Directory $InstallRoot
        $stamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        [System.IO.File]::AppendAllText($LogFile, "[$stamp] $Message`r`n", (New-Object System.Text.UTF8Encoding($false)))
    } catch {
        # Never fail launcher because of logging
    }
}

function Write-Banner {
    Write-Host "==================================================" -ForegroundColor DarkRed
    Write-Host "   STICKMAN BATTLE • KỶ NGUYÊN NHẬT THỰC" -ForegroundColor Yellow
    Write-Host "   Địa chỉ game: $GameUrl" -ForegroundColor Gray
    Write-Host "==================================================" -ForegroundColor DarkRed
    Write-Host ""
}

function Ensure-Directory {
    param([string]$Path)
    if (-not (Test-Path $Path)) {
        New-Item -ItemType Directory -Path $Path -Force | Out-Null
    }
}

function Unblock-PathSafe {
    param([string]$Path)
    try {
        if (Test-Path $Path) {
            Unblock-File -Path $Path -ErrorAction SilentlyContinue
        }
    } catch {
        # ignore
    }
}

function Download-FileWithProgress {
    param(
        [Parameter(Mandatory = $true)][string]$Url,
        [Parameter(Mandatory = $true)][string]$OutFile,
        [string]$Label = "Đang tải",
        [int]$TimeoutMs = 60000
    )

    $response = $null
    $inStream = $null
    $outStream = $null
    $lastUpdate = [DateTime]::UtcNow.AddSeconds(-1)
    try {
        $req = [System.Net.HttpWebRequest]::Create($Url)
        $req.Method = "GET"
        $req.AllowAutoRedirect = $true
        $req.MaximumAutomaticRedirections = 10
        $req.Timeout = $TimeoutMs
        $req.ReadWriteTimeout = $TimeoutMs
        $req.UserAgent = "StickmanBattleLauncher/1.0"

        $response = $req.GetResponse()
        $totalBytes = $response.ContentLength
        $inStream = $response.GetResponseStream()
        $outStream = [System.IO.File]::Open($OutFile, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)

        $buffer = New-Object byte[] 65536
        $downloaded = [long]0
        $interactive = $true
        try {
            $null = [Console]::IsOutputRedirected
            if ([Console]::IsOutputRedirected) { $interactive = $false }
        } catch {
            $interactive = $false
        }
        $lastLoggedPct = -25

        while (($read = $inStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
            $outStream.Write($buffer, 0, $read)
            $downloaded += $read
            $now = [DateTime]::UtcNow
            if (($now - $lastUpdate).TotalMilliseconds -ge 200) {
                $lastUpdate = $now
                $dlMb = [Math]::Round($downloaded / 1MB, 1)
                if ($totalBytes -gt 0) {
                    $totMb = [Math]::Round($totalBytes / 1MB, 1)
                    $pct = [Math]::Min(100, [Math]::Floor(($downloaded * 100.0) / $totalBytes))
                    if ($interactive) {
                        Write-Host -NoNewline ("`r      {0}: {1:N1} / {2:N1} MB ({3}%)   " -f $Label, $dlMb, $totMb, $pct)
                    } elseif ($pct -ge ($lastLoggedPct + 25)) {
                        $lastLoggedPct = $pct
                        Write-Host ("      {0}: {1:N1} / {2:N1} MB ({3}%)" -f $Label, $dlMb, $totMb, $pct)
                    }
                } else {
                    if ($interactive) {
                        Write-Host -NoNewline ("`r      {0}: {1:N1} MB   " -f $Label, $dlMb)
                    }
                }
            }
        }

        $finalMb = [Math]::Round($downloaded / 1MB, 1)
        if ($interactive) {
            if ($totalBytes -gt 0) {
                $totMb = [Math]::Round($totalBytes / 1MB, 1)
                Write-Host ("`r      {0}: {1:N1} / {2:N1} MB (100%)   " -f $Label, $finalMb, $totMb) -ForegroundColor Green
            } else {
                Write-Host ("`r      {0}: {1:N1} MB (xong)   " -f $Label, $finalMb) -ForegroundColor Green
            }
        } else {
            Write-Host ("      {0}: {1:N1} MB (100%)" -f $Label, $finalMb) -ForegroundColor Green
        }
    } finally {
        if ($outStream) { $outStream.Dispose() }
        if ($inStream) { $inStream.Dispose() }
        if ($response) { $response.Close() }
    }
}

function Test-GameServerRunning {
    try {
        $resp = Invoke-RestMethod -Uri $HealthUrl -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop
        return ($resp -and $resp.ok -eq $true -and $resp.app -eq "stickman-battle")
    } catch {
        return $false
    }
}

function Open-GameWindow {
    param([string]$Url)
    if ($SkipBrowser) { return }
    $candidates = @(
        (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
        (Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe"),
        (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
        (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"),
        (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe"),
        (Join-Path $env:ProgramFiles "BraveSoftware\Brave-Browser\Application\brave.exe"),
        (Join-Path $env:LOCALAPPDATA "BraveSoftware\Brave-Browser\Application\brave.exe")
    )
    $browser = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
    if ($browser) {
        Start-Process -FilePath $browser -ArgumentList "--app=$Url" | Out-Null
    } else {
        Start-Process $Url | Out-Null
    }
}

function Ensure-LauncherInstalled {
    $currentDir = Split-Path -Parent $PSCommandPath
    Ensure-Directory $LauncherDir
    $normCurrent = [System.IO.Path]::GetFullPath($currentDir).TrimEnd('\')
    $normTarget  = [System.IO.Path]::GetFullPath($LauncherDir).TrimEnd('\')
    if ($normCurrent -ne $normTarget) {
        foreach ($name in @("StickmanBattle.bat", "stickman-launcher.ps1", "HUONG_DAN_CHOI.txt")) {
            $src = Join-Path $currentDir $name
            if (Test-Path $src) {
                $dst = Join-Path $LauncherDir $name
                Copy-Item -Path $src -Destination $dst -Force
                Unblock-PathSafe $dst
            }
        }
    }
    Unblock-PathSafe (Join-Path $LauncherDir "StickmanBattle.bat")
    Unblock-PathSafe (Join-Path $LauncherDir "stickman-launcher.ps1")
}

function Test-NodeRuntimeReady {
    if (-not (Test-Path $NodeExe)) { return $false }
    try {
        # Start-Process prevents Node 22 ExperimentalWarning on stderr from triggering
        # a terminating NativeCommandError under PowerShell 5.1 $ErrorActionPreference = "Stop".
        $p = Start-Process -FilePath $NodeExe -ArgumentList "--no-warnings", "-e", "require('node:sqlite')" -NoNewWindow -Wait -PassThru
        return ($p.ExitCode -eq 0)
    } catch {
        Write-LauncherLog "Test-NodeRuntimeReady failed: $($_.Exception.Message)"
        return $false
    }
}

function Ensure-NodeRuntime {
    if (Test-NodeRuntimeReady) {
        Write-Host "[1/3] Node.js Portable đã sẵn sàng." -ForegroundColor Green
        return
    }

    Write-Host "[1/3] Lần đầu chạy: Đang tải Node.js $NodeVersion Portable (~33 MB)..." -ForegroundColor Cyan
    Write-Host "      (Không cần quyền Admin, chỉ cài riêng cho game)" -ForegroundColor DarkGray

    Ensure-Directory $RuntimeDir
    Ensure-Directory $TempDir
    $zipPath = Join-Path $TempDir "node-portable.zip"
    $extractPath = Join-Path $TempDir "node-extract"
    if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
    if (Test-Path $extractPath) { Remove-Item $extractPath -Recurse -Force }

    try {
        Download-FileWithProgress -Url $NodeZipUrl -OutFile $zipPath -Label "Đang tải Node.js" -TimeoutMs 180000
        Write-Host "      Đang giải nén Node.js Portable..." -ForegroundColor Cyan
        Expand-Archive -Path $zipPath -DestinationPath $extractPath -Force

        $innerDir = Get-ChildItem -Path $extractPath -Directory | Select-Object -First 1
        if (-not $innerDir -or -not (Test-Path (Join-Path $innerDir.FullName "node.exe"))) {
            throw "Gói Node.js tải về không hợp lệ (thiếu node.exe)."
        }

        if (Test-Path $NodeDir) { Remove-Item $NodeDir -Recurse -Force }
        Move-Item -Path $innerDir.FullName -Destination $NodeDir -Force
        Unblock-PathSafe $NodeExe
        if (-not (Test-NodeRuntimeReady)) {
            throw "Node.js Portable không hỗ trợ node:sqlite hoặc bị chặn chạy bởi antivirus."
        }
        Write-Host "      Hoàn tất cài Node.js Portable!" -ForegroundColor Green
    } catch {
        throw "Không thể tải hoặc cài Node.js Portable. Hãy kiểm tra kết nối mạng ở lần cài đầu tiên. Chi tiết: $($_.Exception.Message)"
    } finally {
        if (Test-Path $zipPath) { Remove-Item $zipPath -Force -ErrorAction SilentlyContinue }
        if (Test-Path $extractPath) { Remove-Item $extractPath -Recurse -Force -ErrorAction SilentlyContinue }
    }
}

function Test-AppInstalled {
    $hasIndex  = Test-Path (Join-Path $AppDir "dist\index.html")
    $hasServer = Test-Path (Join-Path $AppDir "server\standaloneServer.mjs")
    return ($hasIndex -and $hasServer)
}

function Update-GameIfAvailable {
    $installed = Test-AppInstalled
    $localMeta = $null
    if (Test-Path $VersionFile) {
        try {
            $localMeta = Get-Content -Path $VersionFile -Raw -Encoding UTF8 | ConvertFrom-Json
        } catch {
            $localMeta = $null
        }
    }

    Write-Host "[2/3] Đang kiểm tra bản cập nhật từ GitHub..." -ForegroundColor Cyan
    $manifestTimeout = if ($installed) { 6 } else { 20 }
    $remote = $null
    try {
        $rawRemote = Invoke-RestMethod -Uri $ManifestUrl -UseBasicParsing -TimeoutSec $manifestTimeout -ErrorAction Stop
        if ($rawRemote -is [string]) {
            $remote = $rawRemote | ConvertFrom-Json
        } else {
            $remote = $rawRemote
        }
    } catch {
        Write-LauncherLog "Manifest check failed (installed=$installed): $($_.Exception.Message)"
        if ($installed) {
            Write-Host "      Đang chạy chế độ Offline (giữ nguyên bản đã cài và tài khoản)." -ForegroundColor Yellow
            return
        }
        throw "Lần đầu mở game cần có mạng để tải dữ liệu từ GitHub. Hãy kết nối Internet và thử lại.`nChi tiết: $($_.Exception.Message)"
    }

    if (-not $remote -or -not $remote.bundleUrl -or -not $remote.sha256) {
        if ($installed) {
            Write-Host "      Không đọc được thông tin bản mới. Chạy bản hiện tại." -ForegroundColor Yellow
            return
        }
        throw "File release-manifest.json trên GitHub không hợp lệ."
    }

    $needsUpdate = (-not $installed)
    if (-not $needsUpdate) {
        $sameHash = ($localMeta -and $localMeta.sha256 -and ($localMeta.sha256.ToLowerInvariant() -eq $remote.sha256.ToLowerInvariant()))
        if (-not $sameHash) {
            $needsUpdate = $true
        }
    }

    if (-not $needsUpdate) {
        $label = if ($localMeta.commit) { $localMeta.commit.Substring(0, [Math]::Min(7, $localMeta.commit.Length)) } else { $localMeta.version }
        Write-Host "      Bạn đang ở bản mới nhất ($label)!" -ForegroundColor Green
        return
    }

    $actionText = if ($installed) { "Phát hiện bản cập nhật mới!" } else { "Đang tải game lần đầu..." }
    Write-Host "      $actionText" -ForegroundColor Cyan
    if ($remote.sizeBytes) {
        $mb = [Math]::Round($remote.sizeBytes / 1MB, 1)
        Write-Host "      Dung lượng gói: $mb MB (tài khoản và tiến trình được giữ nguyên)" -ForegroundColor DarkGray
    }

    Ensure-Directory $TempDir
    $bundleZip = Join-Path $TempDir "bundle.zip"
    $stageDir  = Join-Path $TempDir "app-new"
    $oldDir    = Join-Path $InstallRoot "app-old"
    if (Test-Path $bundleZip) { Remove-Item $bundleZip -Force }
    if (Test-Path $stageDir) { Remove-Item $stageDir -Recurse -Force }
    if (Test-Path $oldDir) { Remove-Item $oldDir -Recurse -Force }

    try {
        Download-FileWithProgress -Url $remote.bundleUrl -OutFile $bundleZip -Label "Đang tải game" -TimeoutMs 240000
        $actualHash = (Get-FileHash -Path $bundleZip -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actualHash -ne $remote.sha256.ToLowerInvariant()) {
            throw "Kiểm tra toàn vẹn SHA-256 thất bại (file tải về có thể bị lỗi mạng)."
        }

        Write-Host "      Đang giải nén và cài đặt bản mới..." -ForegroundColor Cyan
        Expand-Archive -Path $bundleZip -DestinationPath $stageDir -Force

        if (-not (Test-Path (Join-Path $stageDir "dist\index.html")) -or -not (Test-Path (Join-Path $stageDir "server\standaloneServer.mjs"))) {
            throw "Gói cập nhật thiếu file cần thiết (dist\index.html hoặc server\standaloneServer.mjs)."
        }

        # Hoán đổi an toàn (có rollback nếu lỗi)
        $movedOld = $false
        if (Test-Path $AppDir) {
            Move-Item -Path $AppDir -Destination $oldDir -Force
            $movedOld = $true
        }
        try {
            Move-Item -Path $stageDir -Destination $AppDir -Force
        } catch {
            if ($movedOld -and (Test-Path $oldDir) -and -not (Test-Path $AppDir)) {
                Move-Item -Path $oldDir -Destination $AppDir -Force
            }
            throw
        }

        $metaJson = [ordered]@{
            version   = $remote.version
            commit    = $remote.commit
            sha256    = $remote.sha256.ToLowerInvariant()
            updatedAt = (Get-Date).ToString("o")
        } | ConvertTo-Json -Depth 3
        [System.IO.File]::WriteAllText($VersionFile, $metaJson, (New-Object System.Text.UTF8Encoding($false)))

        if (Test-Path $oldDir) { Remove-Item $oldDir -Recurse -Force -ErrorAction SilentlyContinue }
        Write-Host "      Cập nhật thành công!" -ForegroundColor Green
    } catch {
        Write-LauncherLog "Update failed (installed=$installed): $($_.Exception.Message)"
        if ($installed) {
            Write-Host "      [Cảnh báo] Cập nhật thất bại: $($_.Exception.Message)" -ForegroundColor Yellow
            Write-Host "      Tiếp tục mở bản hiện tại để bạn vẫn chơi bình thường." -ForegroundColor Yellow
        } else {
            throw
        }
    } finally {
        if (Test-Path $bundleZip) { Remove-Item $bundleZip -Force -ErrorAction SilentlyContinue }
        if (Test-Path $stageDir) { Remove-Item $stageDir -Recurse -Force -ErrorAction SilentlyContinue }
    }
}

function Ensure-DesktopShortcut {
    if ($SkipShortcut) { return }
    try {
        $desktop = [Environment]::GetFolderPath("Desktop")
        $lnkPath = Join-Path $desktop "Stickman Battle.lnk"
        $batPath = Join-Path $LauncherDir "StickmanBattle.bat"
        $iconPath = Join-Path $AppDir "icon.ico"

        $shell = New-Object -ComObject WScript.Shell
        $shortcut = $shell.CreateShortcut($lnkPath)
        $shortcut.TargetPath = $batPath
        $shortcut.WorkingDirectory = $LauncherDir
        $shortcut.Description = "Stickman Battle • Kỷ Nguyên Nhật Thực"
        if (Test-Path $iconPath) {
            $shortcut.IconLocation = "$iconPath,0"
        }
        $shortcut.Save()
    } catch {
        Write-Host "      [Lưu ý] Chưa tạo được icon Desktop tự động: $($_.Exception.Message)" -ForegroundColor DarkGray
    }
}

# ─── Luồng chạy chính ────────────────────────────────────────────────────────
try {
    Write-Banner

    if (Test-GameServerRunning) {
        Write-Host "Game đang chạy sẵn tại $GameUrl — mở cửa sổ game ngay!" -ForegroundColor Green
        Open-GameWindow -Url $GameUrl
        if (-not $TestExitAfterHealth) {
            Start-Sleep -Seconds 1
        }
        exit 0
    }

    Ensure-LauncherInstalled
    Ensure-NodeRuntime
    Update-GameIfAvailable
    Ensure-DesktopShortcut

    Write-Host "[3/3] Đang khởi động Stickman Battle..." -ForegroundColor Cyan

    $env:STICKMAN_PORT            = "$Port"
    $env:STICKMAN_HOST            = "0.0.0.0"
    $env:STICKMAN_APP_DIR         = $AppDir
    $env:STICKMAN_MANAGED_INSTALL = "1"
    $env:STICKMAN_VERSION_FILE    = $VersionFile
    $env:STICKMAN_MANIFEST_URL    = $ManifestUrl

    $browserOpened = $false
    while ($true) {
        $serverScript = Join-Path $AppDir "server\standaloneServer.mjs"
        $serverProc = Start-Process -FilePath $NodeExe -ArgumentList "--no-warnings", "`"$serverScript`"" -WorkingDirectory $AppDir -NoNewWindow -PassThru

        $ready = $false
        for ($i = 0; $i -lt 60; $i++) {
            if ($serverProc.HasExited) {
                throw "Máy chủ game đã tắt bất ngờ (mã thoát: $($serverProc.ExitCode))."
            }
            if (Test-GameServerRunning) {
                $ready = $true
                break
            }
            Start-Sleep -Milliseconds 250
        }

        if (-not $ready) {
            Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
            throw "Hết thời gian chờ máy chủ game khởi động tại $GameUrl."
        }

        if ($TestExitAfterHealth) {
            Write-Host "      [TEST] Máy chủ đã phản hồi /api/health OK tại $GameUrl — dừng sạch." -ForegroundColor Green
            Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
            exit 0
        }

        if (-not $browserOpened) {
            Open-GameWindow -Url $GameUrl
            $browserOpened = $true
            Write-Host ""
            Write-Host "Sẵn sàng! Game đã mở tại: $GameUrl" -ForegroundColor Green
            Write-Host "Đóng cửa sổ này (hoặc nhấn Ctrl+C) khi chơi xong để tắt server." -ForegroundColor Gray
            Write-Host ""
        } else {
            Write-Host "Đã khởi động lại máy chủ với bản cập nhật mới!" -ForegroundColor Green
            Write-Host ""
        }

        try {
            Wait-Process -Id $serverProc.Id
        } finally {
            if (-not $serverProc.HasExited) {
                Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
            }
        }

        if ($serverProc.ExitCode -eq 42) {
            Write-Host ""
            Write-Host "==================================================" -ForegroundColor DarkCyan
            Write-Host "  Đang cập nhật theo yêu cầu từ trong game..." -ForegroundColor Cyan
            Write-Host "  (Tài khoản và tiến trình được giữ nguyên 100%)" -ForegroundColor DarkGray
            Write-Host "==================================================" -ForegroundColor DarkCyan
            Update-GameIfAvailable
            Ensure-DesktopShortcut
            Write-Host "Đang khởi động lại máy chủ Stickman Battle..." -ForegroundColor Cyan
            continue
        }

        break
    }
} catch {
    $errMsg = $_.Exception.Message
    Write-LauncherLog "FATAL: $errMsg"
    Write-Host ""
    Write-Host "[LỖI] $errMsg" -ForegroundColor Red
    Write-Host "Nhật ký lỗi đã lưu tại: $LogFile" -ForegroundColor DarkGray
    exit 1
}
