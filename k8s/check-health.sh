#!/usr/bin/env bash
# ============================================================
# SmartCharge Platform — Minikube Health Check (Bash)
# ============================================================
set -euo pipefail

echo -e "\033[0;36m\n⚡ SmartCharge: Minikube Deployment Health Status"
echo -e "================================================\033[0m"

echo -e "\033[1;33m\n>> Pod Status (Namespace: smartcharge):\033[0m"
kubectl get pods -n smartcharge -o wide

echo -e "\033[1;33m\n>> Services & NodePorts (Namespace: smartcharge):\033[0m"
kubectl get svc -n smartcharge

echo -e "\033[1;33m\n>> Persistent Volume Claims (Namespace: smartcharge):\033[0m"
kubectl get pvc -n smartcharge

MINIKUBE_IP=$(minikube ip 2>/dev/null || echo "")
if [ -n "$MINIKUBE_IP" ]; then
    echo -e "\033[0;32m\n>> Cluster Access URLs:\033[0m"
    echo -e "  • Frontend Web UI : http://${MINIKUBE_IP}:30000"
    echo -e "  • API Gateway     : http://${MINIKUBE_IP}:30080"
    echo -e "  • Eureka Registry : http://${MINIKUBE_IP}:30761"
fi
echo -e "\033[0;36m\n================================================\n\033[0m"
