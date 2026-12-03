# ============================================================
# SmartCharge Platform — Minikube Deployment Script (PowerShell)
# ============================================================
[CmdletBinding()]
param(
    [switch]$SkipBuild = $false,
    [int]$Cpus = 4,
    [int]$Memory = 8192
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host "`n>> $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "[OK] $Message" -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host "[WARN] $Message" -ForegroundColor Yellow
}

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "  SmartCharge EV Platform — Minikube Deployment" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

# 1. Check prerequisites
Write-Step "Checking prerequisites: minikube, kubectl, docker..."
if (-not (Get-Command minikube -ErrorAction SilentlyContinue)) {
    throw "Minikube is not installed or not in PATH. Please install Minikube first."
}
if (-not (Get-Command kubectl -ErrorAction SilentlyContinue)) {
    throw "kubectl is not installed or not in PATH. Please install kubectl first."
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw "Docker is not installed or not in PATH. Please install Docker first."
}
Write-Success "Prerequisites verified."

# 2. Check Minikube status
Write-Step "Verifying Minikube status..."
$minikubeStatus = & minikube status --format "{{.Host}}" 2>$null
if ($minikubeStatus -ne "Running") {
    Write-Warn "Minikube is not running. Starting Minikube (CPUs: $Cpus, Memory: ${Memory}MB)..."
    & minikube start --cpus=$Cpus --memory=$Memory --driver=docker
} else {
    Write-Success "Minikube is already running."
}

# 3. Configure Docker environment for Minikube
Write-Step "Connecting to Minikube Docker daemon..."
& minikube -p minikube docker-env --shell powershell | Invoke-Expression
Write-Success "Docker CLI pointed to Minikube daemon."

# 4. Build Docker images (if not skipped)
if (-not $SkipBuild) {
    Write-Step "Building Microservice Docker images directly in Minikube..."
    
    $services = @(
        @{ Name = "smartcharge-eureka"; Path = "./infrastructure/eureka-server" },
        @{ Name = "smartcharge-api-gateway"; Path = "./infrastructure/api-gateway" },
        @{ Name = "smartcharge-user-service"; Path = "./services/user-service" },
        @{ Name = "smartcharge-station-service"; Path = "./services/station-service" },
        @{ Name = "smartcharge-booking-service"; Path = "./services/booking-service" },
        @{ Name = "smartcharge-session-service"; Path = "./services/charging-session-service" },
        @{ Name = "smartcharge-payment-service"; Path = "./services/payment-service" },
        @{ Name = "smartcharge-notification-service"; Path = "./services/notification-service" },
        @{ Name = "smartcharge-energy-service"; Path = "./services/energy-optimization-service" },
        @{ Name = "smartcharge-frontend"; Path = "./frontend" }
    )

    foreach ($svc in $services) {
        Write-Host "  -> Building $($svc.Name):latest from $($svc.Path)..." -ForegroundColor Yellow
        & docker build -q -t "$($svc.Name):latest" $svc.Path
        Write-Success "$($svc.Name):latest built successfully."
    }
} else {
    Write-Warn "Skipping image build step as requested."
}

# 5. Apply Kubernetes Manifests
Write-Step "Deploying Kubernetes resources to namespace smartcharge..."

Write-Host "  -> Applying namespace, configuration, secrets, and PVCs..." -ForegroundColor Gray
& kubectl apply -f ./k8s/00-namespace.yaml
& kubectl apply -f ./k8s/01-configmap.yaml
& kubectl apply -f ./k8s/02-secret.yaml
& kubectl apply -f ./k8s/03-pv-pvc.yaml

Write-Host "  -> Deploying Databases and Middleware..." -ForegroundColor Gray
& kubectl apply -f ./k8s/databases/
& kubectl apply -f ./k8s/middleware/

Write-Host "  -> Waiting for databases to become ready..." -ForegroundColor Gray
Start-Sleep -Seconds 10

Write-Host "  -> Deploying Infrastructure: Eureka Server and API Gateway..." -ForegroundColor Gray
& kubectl apply -f ./k8s/infrastructure/

Write-Host "  -> Deploying Domain Microservices..." -ForegroundColor Gray
& kubectl apply -f ./k8s/services/

Write-Host "  -> Deploying Frontend..." -ForegroundColor Gray
& kubectl apply -f ./k8s/frontend/

# 6. Retrieve Cluster Access Info
Write-Step "Retrieving Minikube Cluster Access Information..."
$minikubeIp = (& minikube ip).Trim()

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "  SmartCharge Platform Deployed Successfully!" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
Write-Host "  Minikube IP      : $minikubeIp" -ForegroundColor White
Write-Host "  Web Application  : http://${minikubeIp}:30000" -ForegroundColor Cyan
Write-Host "  API Gateway      : http://${minikubeIp}:30080" -ForegroundColor Cyan
Write-Host "  Eureka Dashboard : http://${minikubeIp}:30761" -ForegroundColor Cyan
Write-Host "`nUseful commands:" -ForegroundColor Gray
Write-Host "  kubectl get pods -n smartcharge" -ForegroundColor Yellow
Write-Host "  kubectl get svc -n smartcharge" -ForegroundColor Yellow
Write-Host "  minikube dashboard" -ForegroundColor Yellow
Write-Host "========================================================`n" -ForegroundColor Green
