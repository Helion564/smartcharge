#!/usr/bin/env bash
# ============================================================
# SmartCharge Platform — Minikube Deployment Script (Bash)
# ============================================================
set -euo pipefail

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
GRAY='\033[0;37m'
NC='\033[0m'

echo -e "${CYAN}\n========================================================"
echo -e "  ⚡ SmartCharge EV Platform — Minikube Deployment"
echo -e "========================================================${NC}"

# 1. Check prerequisites
echo -e "${CYAN}>> Checking prerequisites (minikube, kubectl, docker)...${NC}"
command -v minikube >/dev/null 2>&1 || { echo "Minikube is required but not installed."; exit 1; }
command -v kubectl >/dev/null 2>&1 || { echo "kubectl is required but not installed."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Docker is required but not installed."; exit 1; }
echo -e "${GREEN}[OK] Prerequisites verified.${NC}"

# 2. Check Minikube status
echo -e "${CYAN}>> Verifying Minikube status...${NC}"
if ! minikube status | grep -q "Running"; then
    echo -e "${YELLOW}[WARN] Minikube is not running. Starting Minikube...${NC}"
    minikube start --cpus=4 --memory=8192 --driver=docker
else
    echo -e "${GREEN}[OK] Minikube is already running.${NC}"
fi

# 3. Configure Docker environment for Minikube
echo -e "${CYAN}>> Connecting to Minikube's Docker daemon...${NC}"
eval $(minikube -p minikube docker-env)
echo -e "${GREEN}[OK] Docker CLI pointed to Minikube daemon.${NC}"

# 4. Build Docker images
SKIP_BUILD="${1:-}"
if [ "$SKIP_BUILD" != "--skip-build" ]; then
    echo -e "${CYAN}>> Building Microservice Docker images directly in Minikube...${NC}"
    
    services=(
        "smartcharge-eureka:./infrastructure/eureka-server"
        "smartcharge-api-gateway:./infrastructure/api-gateway"
        "smartcharge-user-service:./services/user-service"
        "smartcharge-station-service:./services/station-service"
        "smartcharge-booking-service:./services/booking-service"
        "smartcharge-session-service:./services/charging-session-service"
        "smartcharge-payment-service:./services/payment-service"
        "smartcharge-notification-service:./services/notification-service"
        "smartcharge-energy-service:./services/energy-optimization-service"
        "smartcharge-frontend:./frontend"
    )

    for entry in "${services[@]}"; do
        name="${entry%%:*}"
        path="${entry##*:}"
        echo -e "${YELLOW}  -> Building ${name}:latest from ${path}...${NC}"
        docker build -q -t "${name}:latest" "${path}"
        echo -e "${GREEN}[OK] ${name}:latest built successfully.${NC}"
    done
fi

# 5. Apply Kubernetes Manifests
echo -e "${CYAN}>> Deploying Kubernetes resources to namespace 'smartcharge'...${NC}"

echo -e "${GRAY}  -> Applying namespace, config, secret, and PVCs...${NC}"
kubectl apply -f ./k8s/00-namespace.yaml
kubectl apply -f ./k8s/01-configmap.yaml
kubectl apply -f ./k8s/02-secret.yaml
kubectl apply -f ./k8s/03-pv-pvc.yaml

echo -e "${GRAY}  -> Deploying Databases and Middleware...${NC}"
kubectl apply -f ./k8s/databases/
kubectl apply -f ./k8s/middleware/

echo -e "${GRAY}  -> Waiting for databases to initialize...${NC}"
sleep 10

echo -e "${GRAY}  -> Deploying Infrastructure (Eureka Server & API Gateway)...${NC}"
kubectl apply -f ./k8s/infrastructure/

echo -e "${GRAY}  -> Deploying Domain Microservices...${NC}"
kubectl apply -f ./k8s/services/

echo -e "${GRAY}  -> Deploying Frontend...${NC}"
kubectl apply -f ./k8s/frontend/

# 6. Retrieve Access Information
echo -e "${CYAN}>> Retrieving Minikube Cluster Access Information...${NC}"
MINIKUBE_IP=$(minikube ip)

echo -e "${GREEN}\n========================================================"
echo -e "  🎉 SmartCharge Platform Deployed Successfully!"
echo -e "========================================================"
echo -e "  Minikube IP      : ${MINIKUBE_IP}"
echo -e "  Web Application  : http://${MINIKUBE_IP}:30000"
echo -e "  API Gateway      : http://${MINIKUBE_IP}:30080"
echo -e "  Eureka Dashboard : http://${MINIKUBE_IP}:30761"
echo -e "\nUseful commands:"
echo -e "  kubectl get pods -n smartcharge"
echo -e "  kubectl get svc -n smartcharge"
echo -e "  minikube dashboard"
echo -e "========================================================\n${NC}"
