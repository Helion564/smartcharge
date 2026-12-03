# ============================================================
# SmartCharge Platform — Stop Local Services Script
# ============================================================
$PidFile = Join-Path $PSScriptRoot ".local-pids.json"

Write-Host "`n>> Stopping SmartCharge local services..." -ForegroundColor Yellow

if (Test-Path $PidFile) {
    $procs = Get-Content $PidFile | ConvertFrom-Json
    foreach ($p in $procs) {
        try {
            $proc = Get-Process -Id $p.Pid -ErrorAction SilentlyContinue
            if ($proc) {
                Stop-Process -Id $p.Pid -Force -ErrorAction SilentlyContinue
                Write-Host "  [STOPPED] $($p.Name) (PID=$($p.Pid))" -ForegroundColor Green
            }
        } catch {}
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

# Also clean up any child node/vite processes listening on port 3000
$port3000 = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
foreach ($conn in $port3000) {
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
}

Write-Host "[OK] All local services stopped.`n" -ForegroundColor Cyan
