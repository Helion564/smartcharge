#!/usr/bin/env bash
# ============================================================
# SmartCharge Platform — Minikube Teardown Script (Bash)
# ============================================================
set -euo pipefail

DELETE_PVC="${1:-}"

echo -e "\033[1;33m\n⚡ SmartCharge: Tearing Down Minikube Deployment...\033[0m"

echo ">> Deleting microservices, infrastructure, and frontend..."
kubectl delete -f ./k8s/frontend/ --ignore-not-found
kubectl delete -f ./k8s/services/ --ignore-not-found
kubectl delete -f ./k8s/infrastructure/ --ignore-not-found
kubectl delete -f ./k8s/middleware/ --ignore-not-found
kubectl delete -f ./k8s/databases/ --ignore-not-found

if [ "$DELETE_PVC" == "--delete-pvc" ]; then
    echo -e "\033[0;31m>> Deleting PersistentVolumeClaims and Secrets...\033[0m"
    kubectl delete -f ./k8s/03-pv-pvc.yaml --ignore-not-found
    kubectl delete -f ./k8s/02-secret.yaml --ignore-not-found
    kubectl delete -f ./k8s/01-configmap.yaml --ignore-not-found
    kubectl delete -f ./k8s/00-namespace.yaml --ignore-not-found
else
    echo -e "\033[0;36m>> Preserving PVCs and database data. (Pass --delete-pvc to purge storage).\033[0m"
fi

echo -e "\033[0;32m\n[OK] Minikube teardown complete.\n\033[0m"
