# ============================================================
# SmartCharge Platform — Local Native Startup Script (Windows)
# Runs all 10 services natively with isolated per-service H2 DBs
# ============================================================
[CmdletBinding()]
param(
    [switch]$KeepAlive = $false
)

$ErrorActionPreference = "Stop"

$RootDir = $PSScriptRoot
$LogDir  = Join-Path $RootDir ".local-logs"
$DataDir = Join-Path $RootDir ".local-data"
$PidFile = Join-Path $RootDir ".local-pids.json"

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
New-Item -ItemType Directory -Force -Path $DataDir | Out-Null

# Prefer JDK 21 if available (IntelliJ JBR), fallback to system java
$JavaExe = "java"
$JbrJava = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.1.1\jbr\bin\java.exe"
if (Test-Path $JbrJava) {
    $JavaExe = $JbrJava
}

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "  SmartCharge Platform — Starting All Services Locally" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Java Runtime : $JavaExe" -ForegroundColor Gray

$processes = @()

function Start-ManagedProcess {
    param(
        [string]$Name,
        [string]$FilePath,
        [string[]]$ArgumentList,
        [string]$WorkingDirectory,
        [int]$Port
    )
    $outLog = Join-Path $LogDir "$Name.out.log"
    $errLog = Join-Path $LogDir "$Name.err.log"

    $proc = Start-Process -FilePath $FilePath -ArgumentList $ArgumentList `
        -WorkingDirectory $WorkingDirectory `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog `
        -WindowStyle Hidden `
        -PassThru

    Write-Host ("  [STARTED] {0,-28} PID={1,-7} Port={2}" -f $Name, $proc.Id, $Port) -ForegroundColor Green
    return @{
        Name = $Name
        Pid  = $proc.Id
        Port = $Port
    }
}

function Wait-ForPort {
    param([string]$Name, [int]$Port, [int]$TimeoutSec = 60)
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    while ((Get-Date) -lt $deadline) {
        try {
            $tcp = New-Object System.Net.Sockets.TcpClient
            $async = $tcp.BeginConnect("127.0.0.1", $Port, $null, $null)
            if ($async.AsyncWaitHandle.WaitOne(500, $false)) {
                $tcp.EndConnect($async)
                $tcp.Close()
                Write-Host "  [READY]   $Name is listening on port $Port" -ForegroundColor Cyan
                return $true
            }
            $tcp.Close()
        } catch {}
        Start-Sleep -Seconds 1
    }
    Write-Host "  [WARN]    $Name did not open port $Port within ${TimeoutSec}s (check .local-logs/$Name.out.log)" -ForegroundColor Yellow
    return $false
}

# 1. Start Eureka Discovery Server first
Write-Host "`n>> Launching Discovery & Edge Infrastructure..." -ForegroundColor Yellow
$processes += Start-ManagedProcess -Name "eureka-server" -FilePath $JavaExe `
    -ArgumentList @("-Xmx384m", "-jar", "infrastructure/eureka-server/target/eureka-server-1.0.0.jar") `
    -WorkingDirectory $RootDir -Port 8761

Wait-ForPort -Name "eureka-server" -Port 8761 -TimeoutSec 60 | Out-Null

# 2. Start API Gateway
$processes += Start-ManagedProcess -Name "api-gateway" -FilePath $JavaExe `
    -ArgumentList @("-Xmx384m", "-jar", "infrastructure/api-gateway/target/api-gateway-1.0.0.jar", "--spring.profiles.active=local") `
    -WorkingDirectory $RootDir -Port 8080

# 3. Start Domain Microservices
Write-Host "`n>> Launching Domain Microservices..." -ForegroundColor Yellow
$javaServices = @(
    @{ Name = "user-service";             Jar = "services/user-service/target/user-service-1.0.0.jar";                             Port = 8081 },
    @{ Name = "station-service";          Jar = "services/station-service/target/station-service-1.0.0.jar";                       Port = 8082 },
    @{ Name = "booking-service";          Jar = "services/booking-service/target/booking-service-1.0.0.jar";                       Port = 8083 },
    @{ Name = "charging-session-service"; Jar = "services/charging-session-service/target/charging-session-service-1.0.0-SNAPSHOT.jar"; Port = 8084 },
    @{ Name = "payment-service";          Jar = "services/payment-service/target/payment-service-1.0.0.jar";                       Port = 8085 },
    @{ Name = "notification-service";     Jar = "services/notification-service/target/notification-service-1.0.0-SNAPSHOT.jar";    Port = 8086 }
)

foreach ($svc in $javaServices) {
    $processes += Start-ManagedProcess -Name $svc.Name -FilePath $JavaExe `
        -ArgumentList @("-Xmx384m", "-jar", $svc.Jar, "--spring.profiles.active=local") `
        -WorkingDirectory $RootDir -Port $svc.Port
}

# 4. Start Python Energy Optimization Service
Write-Host "`n>> Launching AI Energy Optimization Engine (FastAPI)..." -ForegroundColor Yellow
$processes += Start-ManagedProcess -Name "energy-optimization-service" -FilePath "python" `
    -ArgumentList @("-m", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8087") `
    -WorkingDirectory (Join-Path $RootDir "services\energy-optimization-service") -Port 8087

# 5. Start React Frontend (Vite Dev Server)
Write-Host "`n>> Launching React Frontend (Vite)..." -ForegroundColor Yellow
$processes += Start-ManagedProcess -Name "frontend" -FilePath "cmd.exe" `
    -ArgumentList @("/c", "npm run dev -- --host 0.0.0.0 --port 3000") `
    -WorkingDirectory (Join-Path $RootDir "frontend") -Port 3000

$processes | ConvertTo-Json | Set-Content -Path $PidFile

Write-Host "`n>> Waiting for services to initialize..." -ForegroundColor Yellow
foreach ($p in $processes) {
    if ($p.Name -ne "eureka-server") {
        Wait-ForPort -Name $p.Name -Port $p.Port -TimeoutSec 90 | Out-Null
    }
}

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "  SmartCharge Platform is UP & RUNNING!" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
Write-Host "  Web App (Frontend)  : http://localhost:3000" -ForegroundColor Cyan
Write-Host "  API Gateway         : http://localhost:8080" -ForegroundColor Cyan
Write-Host "  Eureka Registry     : http://localhost:8761" -ForegroundColor Cyan
Write-Host "  Energy AI Docs      : http://localhost:8087/docs" -ForegroundColor Cyan
Write-Host "  Logs Directory      : $LogDir" -ForegroundColor Gray
Write-Host "  Stop All Services   : .\stop-local.ps1" -ForegroundColor Yellow
Write-Host "========================================================`n" -ForegroundColor Green

if ($KeepAlive) {
    Write-Host "Running in KeepAlive mode (press Ctrl+C or run .\stop-local.ps1 to stop)..." -ForegroundColor Gray
    while ($true) {
        Start-Sleep -Seconds 30
    }
}
