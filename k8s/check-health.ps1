# ============================================================
# SmartCharge Platform — Minikube Health Check (PowerShell)
# ============================================================
$ErrorActionPreference = "Continue"

Write-Host "`n⚡ SmartCharge: Minikube Deployment Health Status" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

Write-Host "`n>> Pod Status (Namespace: smartcharge):" -ForegroundColor Yellow
& kubectl get pods -n smartcharge -o wide

Write-Host "`n>> Services & NodePorts (Namespace: smartcharge):" -ForegroundColor Yellow
& kubectl get svc -n smartcharge

Write-Host "`n>> Persistent Volume Claims (Namespace: smartcharge):" -ForegroundColor Yellow
& kubectl get pvc -n smartcharge

$minikubeIp = (& minikube ip 2>$null)
if ($minikubeIp) {
    $minikubeIp = $minikubeIp.Trim()
    Write-Host "`n>> Cluster Access URLs:" -ForegroundColor Green
    Write-Host "  • Frontend Web UI : http://${minikubeIp}:30000" -ForegroundColor White
    Write-Host "  • API Gateway     : http://${minikubeIp}:30080" -ForegroundColor White
    Write-Host "  • Eureka Registry : http://${minikubeIp}:30761" -ForegroundColor White
}
Write-Host "`n================================================`n" -ForegroundColor Cyan
