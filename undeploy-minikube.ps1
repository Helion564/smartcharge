# ============================================================
# SmartCharge Platform — Minikube Teardown Script (PowerShell)
# ============================================================
[CmdletBinding()]
param(
    [switch]$DeletePVC = $false
)

Write-Host "`n⚡ SmartCharge: Tearing Down Minikube Deployment..." -ForegroundColor Yellow

Write-Host ">> Deleting microservices, infrastructure, and frontend..." -ForegroundColor Gray
& kubectl delete -f ./k8s/frontend/ --ignore-not-found
& kubectl delete -f ./k8s/services/ --ignore-not-found
& kubectl delete -f ./k8s/infrastructure/ --ignore-not-found
& kubectl delete -f ./k8s/middleware/ --ignore-not-found
& kubectl delete -f ./k8s/databases/ --ignore-not-found

if ($DeletePVC) {
    Write-Host ">> Deleting PersistentVolumeClaims and Secrets..." -ForegroundColor Red
    & kubectl delete -f ./k8s/03-pv-pvc.yaml --ignore-not-found
    & kubectl delete -f ./k8s/02-secret.yaml --ignore-not-found
    & kubectl delete -f ./k8s/01-configmap.yaml --ignore-not-found
    & kubectl delete -f ./k8s/00-namespace.yaml --ignore-not-found
} else {
    Write-Host ">> Preserving PVCs and database data. (Pass -DeletePVC to purge storage)." -ForegroundColor Cyan
}

Write-Host "`n[OK] Minikube teardown complete.`n" -ForegroundColor Green
