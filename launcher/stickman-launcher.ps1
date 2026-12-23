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
$Port          = 47200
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

function Write-Banner {
    Write-Host "==================================================" -ForegroundColor DarkRed
    Write-Host "   STICKMAN BATTLE • KỶ NGUYÊN NHẬT THỰC" -ForegroundColor Yellow
    Write-Host "   Địa chỉ game: $GameUrl" -ForegroundColor Gray
    Write-Host "==================================================" -ForegroundColor DarkRed
    Write-Host ""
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

function Ensure-Directory {
    param([string]$Path)
    if (-not (Test-Path $Path)) {
        New-Item -ItemType Directory -Path $Path -Force | Out-Null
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
                Copy-Item -Path $src -Destination (Join-Path $LauncherDir $name) -Force
            }
        }
    }
}

function Test-NodeRuntimeReady {
    if (-not (Test-Path $NodeExe)) { return $false }
    try {
        & $NodeExe -e "require('node:sqlite')" *> $null
        return ($LASTEXITCODE -eq 0)
    } catch {
        return $false
    }
}

function Ensure-NodeRuntime {
    if (Test-NodeRuntimeReady) { return }

    Write-Host "[1/3] Lần đầu chạy: Đang tải Node.js $NodeVersion Portable (~30MB)..." -ForegroundColor Cyan
    Write-Host "      (Không cần quyền Admin, chỉ cài riêng cho game)" -ForegroundColor DarkGray

    Ensure-Directory $RuntimeDir
    Ensure-Directory $TempDir
    $zipPath = Join-Path $TempDir "node-portable.zip"
    $extractPath = Join-Path $TempDir "node-extract"
    if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
    if (Test-Path $extractPath) { Remove-Item $extractPath -Recurse -Force }

    try {
        Invoke-WebRequest -Uri $NodeZipUrl -OutFile $zipPath -UseBasicParsing -TimeoutSec 180
        Write-Host "      Đang giải nén Node.js Portable..." -ForegroundColor Cyan
        Expand-Archive -Path $zipPath -DestinationPath $extractPath -Force

        $innerDir = Get-ChildItem -Path $extractPath -Directory | Select-Object -First 1
        if (-not $innerDir -or -not (Test-Path (Join-Path $innerDir.FullName "node.exe"))) {
            throw "Gói Node.js tải về không hợp lệ (thiếu node.exe)."
        }

        if (Test-Path $NodeDir) { Remove-Item $NodeDir -Recurse -Force }
        Move-Item -Path $innerDir.FullName -Destination $NodeDir -Force
        if (-not (Test-NodeRuntimeReady)) {
            throw "Node.js Portable không hỗ trợ node:sqlite."
        }
        Write-Host "      Hoàn tất cài Node.js Portable!" -ForegroundColor Green
    } catch {
        throw "Không thể tải Node.js Portable. Hãy kiểm tra kết nối mạng ở lần cài đầu tiên. Chi tiết: $($_.Exception.Message)"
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
    $remote = $null
    try {
        $remote = Invoke-RestMethod -Uri $ManifestUrl -UseBasicParsing -TimeoutSec 4 -ErrorAction Stop
    } catch {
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
        Invoke-WebRequest -Uri $remote.bundleUrl -OutFile $bundleZip -UseBasicParsing -TimeoutSec 240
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
Write-Banner

if (Test-GameServerRunning) {
    Write-Host "Game đang chạy sẵn tại $GameUrl — mở cửa sổ game ngay!" -ForegroundColor Green
    Open-GameWindow -Url $GameUrl
    Start-Sleep -Seconds 1
    exit 0
}

Ensure-LauncherInstalled
Ensure-NodeRuntime
Update-GameIfAvailable
Ensure-DesktopShortcut

Write-Host "[3/3] Đang khởi động Stickman Battle..." -ForegroundColor Cyan

$env:STICKMAN_PORT    = "$Port"
$env:STICKMAN_HOST    = "0.0.0.0"
$env:STICKMAN_APP_DIR = $AppDir

$serverScript = Join-Path $AppDir "server\standaloneServer.mjs"
$serverProc = Start-Process -FilePath $NodeExe -ArgumentList "`"$serverScript`"" -WorkingDirectory $AppDir -NoNewWindow -PassThru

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

Open-GameWindow -Url $GameUrl
Write-Host ""
Write-Host "Sẵn sàng! Game đã mở tại: $GameUrl" -ForegroundColor Green
Write-Host "Đóng cửa sổ này (hoặc nhấn Ctrl+C) khi chơi xong để tắt server." -ForegroundColor Gray
Write-Host ""

try {
    Wait-Process -Id $serverProc.Id
} finally {
    if (-not $serverProc.HasExited) {
        Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
    }
}
