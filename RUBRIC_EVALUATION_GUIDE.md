# 🎓 SmartCharge: Master Lab Evaluation Guide & Rubric Runbook

This document is the official evaluation companion for the **SmartCharge EV Platform**. It provides a 1-to-1 mapping with the **Micro-services Lab Project Guidelines and Evaluation Rubric** (Total: **20 Marks**), including exact terminal commands, code citations, and viva defense answers.

---

## 📋 Evaluation Summary Matrix

| Criterion | Minimum Evidence Required | Marks | Status | Command / Evidence Location |
|---|---|:---:|:---:|---|
| **1. Deployment** | Deploy the services on Minikube | **5** | ✅ **Done** | `.\deploy-minikube.ps1` or `./deploy-minikube.sh`<br>K8s manifests in `k8s/` |
| **2. Database** | Each service should have its own database | **4** | ✅ **Done** | 6 independent PostgreSQL instances (`user_db`, `station_db`, `booking_db`, `session_db`, `payment_db`, `notification_db`) |
| **3. Cross-service Communication** | One synchronous call and one asynchronous event | **4** | ✅ **Done** | • **Sync**: `StationServiceClient.java` (WebClient HTTP GET)<br>• **Async**: Kafka topic `session-events` consumed by `booking` & `notification` |
| **4. Resilience** | A demo of one service going down while others still answer | **4** | ✅ **Done** | One-click demo: `.\demo-resilience.ps1`<br>Graceful fallback in `BookingService.java` |
| **5. Security** | Authentication checked at the gateway | **3** | ✅ **Done** | `JwtAuthenticationFilter.java` in `api-gateway`<br>Rejects unauthenticated requests with HTTP 401 |
| **Total** | | **20 / 20** | | |

---

## 🏛️ Criterion 1: Deployment on Minikube (5 Marks)

### Requirement:
*"Deploy the services on Minikube"*

### Architecture on Minikube:
The application is structured into the `smartcharge` Kubernetes namespace containing **22 resources**:
- **Ingress / Edge Access**:
  - `frontend`: NodePort `30000` (`http://<minikube-ip>:30000`)
  - `api-gateway`: NodePort `30080` (`http://<minikube-ip>:30080`)
  - `eureka-server`: NodePort `30761` (`http://<minikube-ip>:30761`)
- **Microservices**: 7 Deployments + ClusterIP Services with custom resource requests/limits and HTTP liveness/readiness probes.
- **Middleware**: Redis 7, Confluent Zookeeper 7.4, and Confluent Kafka 7.4.
- **Databases**: 6 Dedicated Deployments with PersistentVolumeClaims.

### How to Demonstrate to the Evaluator:
1. **Launch the platform on Minikube** (one command):
   ```powershell
   # Windows PowerShell:
   .\deploy-minikube.ps1

   # Linux / macOS / Git Bash:
   ./deploy-minikube.sh
   ```

2. **Show all running pods, services, and PVCs**:
   ```powershell
   .\k8s\check-health.ps1
   # Or directly via kubectl:
   kubectl get pods -n smartcharge -o wide
   kubectl get svc -n smartcharge
   kubectl get pvc -n smartcharge
   ```

3. **Open the live application in the browser**:
   ```bash
   # Retrieve Minikube IP
   minikube ip

   # Open Frontend Web UI: http://<minikube-ip>:30000
   # Open API Gateway      : http://<minikube-ip>:30080
   # Open Eureka Dashboard : http://<minikube-ip>:30761
   ```

---

## 🗄️ Criterion 2: Database-per-Service (4 Marks)

### Requirement:
*"Each service should have its own database"*

### Architecture:
SmartCharge implements a strict **Database-per-Service** pattern. Microservices never share database schemas or tables directly; cross-domain queries are prohibited.

```mermaid
flowchart LR
    US["User Service"] --> UDB[("user-db:5432\nDatabase: user_db")]
    SS["Station Service"] --> SDB[("station-db:5432\nDatabase: station_db\n(PostGIS)")]
    BS["Booking Service"] --> BDB[("booking-db:5432\nDatabase: booking_db")]
    CS["Charging Session"] --> CDB[("session-db:5432\nDatabase: session_db")]
    PS["Payment Service"] --> PDB[("payment-db:5432\nDatabase: payment_db")]
    NS["Notification Service"] --> NDB[("notification-db:5432\nDatabase: notification_db")]
```

### Database Inventory:
| Microservice | DB Container / Pod Name | Port | Database Name | Engine |
|---|---|---|---|---|
| **User Service** | `user-db` | `5433` (internal `5432`) | `user_db` | PostgreSQL 16 |
| **Station Service** | `station-db` | `5434` (internal `5432`) | `station_db` | PostGIS 16-3.4 (Geospatial) |
| **Booking Service** | `booking-db` | `5435` (internal `5432`) | `booking_db` | PostgreSQL 16 |
| **Session Service** | `session-db` | `5436` (internal `5432`) | `session_db` | PostgreSQL 16 |
| **Payment Service** | `payment-db` | `5437` (internal `5432`) | `payment_db` | PostgreSQL 16 |
| **Notification Service** | `notification-db` | `5438` (internal `5432`) | `notification_db` | PostgreSQL 16 |

### How to Demonstrate to the Evaluator:
Run queries against each isolated database to prove they hold independent tables:

**In Minikube:**
```bash
# 1. User DB
kubectl exec -it deployment/user-db -n smartcharge -- psql -U smartcharge -d user_db -c "\dt"

# 2. Station DB (Notice PostGIS spatial_ref_sys table)
kubectl exec -it deployment/station-db -n smartcharge -- psql -U smartcharge -d station_db -c "\dt"

# 3. Booking DB
kubectl exec -it deployment/booking-db -n smartcharge -- psql -U smartcharge -d booking_db -c "\dt"

# 4. Payment DB (Notice wallet and transactions)
kubectl exec -it deployment/payment-db -n smartcharge -- psql -U smartcharge -d payment_db -c "\dt"
```

**In Docker Compose:**
```bash
docker exec -it smartcharge-user-db psql -U smartcharge -d user_db -c "\dt"
docker exec -it smartcharge-station-db psql -U smartcharge -d station_db -c "\dt"
docker exec -it smartcharge-booking-db psql -U smartcharge -d booking_db -c "\dt"
docker exec -it smartcharge-payment-db psql -U smartcharge -d payment_db -c "\dt"
```

---

## 🔄 Criterion 3: Cross-Service Communication (4 Marks)

### Requirement:
*"One synchronous call and one asynchronous event"*

### Part A: Synchronous Communication (HTTP REST via WebClient)
* **Caller**: `booking-service`
* **Callee**: `station-service`
* **Protocol**: HTTP GET via Spring WebFlux `WebClient`
* **Code Location**: [StationServiceClient.java](file:///d:/Desktop/smartcharge/services/booking-service/src/main/java/com/smartcharge/booking/client/StationServiceClient.java#L39-L64)
* **What Happens**:
  When a user creates a slot reservation in `BookingService.java` (lines 61–65):
  ```java
  Optional<StationConnectorInfo> infoOpt = stationServiceClient.getConnectorInfo(
          request.getStationId(), request.getConnectorId());
  if (infoOpt.isPresent() && infoOpt.get().getPricePerKwh() > 0) {
      pricePerKwh = infoOpt.get().getPricePerKwh();
  }
  ```
  `booking-service` makes a synchronous HTTP request to `station-service`:
  `GET /api/v1/stations/{stationId}/connectors/{connectorId}` to check connector availability and fetch live tariff rates.

### Part B: Asynchronous Communication (Apache Kafka)
* **Topic**: `session-events`
* **Producer**: `charging-session-service` ([ChargingSessionService.java](file:///d:/Desktop/smartcharge/services/charging-session-service/src/main/java/com/smartcharge/session/service/ChargingSessionService.java#L135))
* **Consumers**: 
  1. `booking-service` ([SessionEventConsumer.java](file:///d:/Desktop/smartcharge/services/booking-service/src/main/java/com/smartcharge/booking/kafka/SessionEventConsumer.java#L21-L41))
  2. `notification-service` ([NotificationEventConsumer.java](file:///d:/Desktop/smartcharge/services/notification-service/src/main/java/com/smartcharge/notification/kafka/NotificationEventConsumer.java#L50-L80))
* **What Happens**:
  1. When a charging session ends, `charging-session-service` calculates total energy consumed and cost, then publishes a `SESSION_COMPLETED` JSON event to the Kafka topic `session-events`.
  2. `booking-service` consumes the event asynchronously to transition the associated slot reservation to `COMPLETED`.
  3. `notification-service` consumes the same event in parallel to generate an email invoice and in-app alert for the driver.

```mermaid
sequenceDiagram
    participant Driver as User / Mobile Client
    participant BS as Booking Service
    participant SS as Station Service
    participant CS as Charging Session Service
    participant KF as Kafka (session-events)
    participant NS as Notification Service

    Note over BS,SS: Synchronous HTTP Call
    Driver->>BS: POST /api/v1/bookings
    BS->>SS: GET /api/v1/stations/{id}/connectors/{id} (WebClient)
    SS-->>BS: Returns Connector Status & Price per kWh
    BS-->>Driver: 201 Created (Booking Confirmed)

    Note over CS,NS: Asynchronous Event Streaming
    CS->>CS: Stop Session (Calculate kWh & Cost)
    CS->>KF: Publish "SESSION_COMPLETED"
    par Async Consumer 1
        KF->>BS: Update Booking to COMPLETED
    and Async Consumer 2
        KF->>NS: Send Email & Push Alert to Driver
    end
```

### How to Demonstrate to the Evaluator:
1. Show the code for **Sync Call**: Open [StationServiceClient.java](file:///d:/Desktop/smartcharge/services/booking-service/src/main/java/com/smartcharge/booking/client/StationServiceClient.java).
2. Show the code for **Async Event**: Open [SessionEventConsumer.java](file:///d:/Desktop/smartcharge/services/booking-service/src/main/java/com/smartcharge/booking/kafka/SessionEventConsumer.java).
3. View live Kafka consumer logs:
   ```bash
   # In Docker:
   docker logs smartcharge-booking-service | grep "SessionEventConsumer"

   # In Minikube:
   kubectl logs -l app=booking-service -n smartcharge | grep "SessionEventConsumer"
   ```

---

## 🛡️ Criterion 4: Resilience & Fault Tolerance (4 Marks)

### Requirement:
*"A demo of one service going down while others still answer"*

### Mechanism:
In [StationServiceClient.java](file:///d:/Desktop/smartcharge/services/booking-service/src/main/java/com/smartcharge/booking/client/StationServiceClient.java#L48-L76), inter-service HTTP requests have:
1. **5-Second Timeout**: Prevents thread starvation.
2. **Graceful Fallback (`onErrorResume`)**: Catches `WebClientResponseException` and `ConnectException` when `station-service` crashes.
3. **Fail-Open Strategy**: `BookingService.java` catches the missing metadata and applies a safe fallback rate (`₹15.0/kWh`). The booking succeeds without throwing a `500 Internal Server Error`.
4. **Fault Domain Isolation**: `user-service`, `payment-service`, and `api-gateway` operate completely unaffected.

### How to Run the Live Resilience Demonstration:
Execute the automated demonstration script:

**On Windows (PowerShell):**
```powershell
.\demo-resilience.ps1
```

**On Linux / macOS / Git Bash:**
```bash
chmod +x demo-resilience.sh && ./demo-resilience.sh
```

### What the Evaluator Sees on Screen:
```
==============================================================================
  ⚡ SmartCharge: Microservice Resilience & Fault-Tolerance Live Demo
==============================================================================
>>> [STEP 1] Baseline Verification (All Services Running Healthy)
  [PASS] User authenticated successfully. JWT token acquired.
  [PASS] Station Service is ONLINE (Found 45 charging stations).
  [PASS] Payment Service is ONLINE (Wallet Balance: INR 1500.00).
  [PASS] Booking Service is ONLINE (Retrieved user bookings).

>>> [STEP 2] Fault Injection: Simulating Sudden Crash of 'station-service'
  💥 station-service is now completely DOWN / OFFLINE!

>>> [STEP 3] Testing Platform Resilience (Others Still Answer Gracefully)
  [EXPECTED DOWN] GET /api/v1/stations/nearby failed as expected (station-service is dead).
  [PASS] User Service & Gateway responded with HTTP 200 OK (Auth functioning independently!).
  [PASS] Payment Service responded with HTTP 200 OK (Wallet operational independently!).
  [PASS] Booking Service responded with HTTP 201 Created!
  [PASS] Graceful degradation confirmed: Price set to fallback INR 15.0/kWh (Total: INR 375.00).
  [PASS] No cascading 500 error occurred!

>>> [STEP 4] Self-Healing: Restoring 'station-service' to Service
  [PASS] station-service is back ONLINE and serving requests!
==============================================================================
  🎉 RESILIENCE DEMONSTRATION COMPLETE: 4/4 MARKS SECURED
==============================================================================
```

---

## 🔒 Criterion 5: Security at the Gateway (3 Marks)

### Requirement:
*"Authentication checked at the gateway"*

### Implementation:
Implemented in [JwtAuthenticationFilter.java](file:///d:/Desktop/smartcharge/infrastructure/api-gateway/src/main/java/com/smartcharge/gateway/filter/JwtAuthenticationFilter.java) as a reactive Spring Cloud Gateway `GlobalFilter`:
1. **Edge Protection**: Every inbound HTTP request is intercepted at the API Gateway before reaching downstream microservices.
2. **Cryptographic Validation**: The HMAC-SHA256 signature is verified against `${JWT_SECRET}`.
3. **Rejection**: If the token is missing, expired, or tampered with, the Gateway immediately terminates the request with **`401 UNAUTHORIZED`**.
4. **Header Enrichment**: For valid requests, claims (`userId`, `role`, `email`) are injected into downstream request headers (`X-User-Id`, `X-User-Role`), keeping internal services completely stateless.

### How to Demonstrate to the Evaluator:

#### 1. Prove Unauthenticated Requests Are Blocked (HTTP 401)
Try accessing a secured endpoint (e.g. Wallet) without an `Authorization` header:
```bash
curl -i http://localhost:8080/api/v1/payments/wallet
```
**Expected Response:**
```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": "Unauthorized", "message": "Missing or invalid Authorization header"}
```

#### 2. Obtain a Valid JWT Token via Login
```bash
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"driver@smartcharge.in","password":"SmartCharge@123"}'
```
**Expected Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkcml2ZXJAc21hcnRjaGFyZ2UuaW4iLCJ1c2VySWQiOiIxMjM...
}
```

#### 3. Prove Valid Token Passes Through (HTTP 200 OK)
Pass the token in the `Authorization: Bearer <token>` header:
```bash
curl -i -H "Authorization: Bearer <TOKEN_FROM_STEP_2>" \
  http://localhost:8080/api/v1/payments/wallet
```
**Expected Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "walletId": "...",
  "balance": 1500.0,
  "currency": "INR"
}
```

---

## 🎯 Viva Voce Defense & Frequently Asked Questions

### Q1: Why did you use Kafka instead of RabbitMQ?
> **Answer**: In our EV charging platform, telemetry data from charging sessions generates high-throughput, continuous time-series events (voltage, current, state of charge). Kafka is an append-only distributed log designed for high-throughput stream processing and event replayability, whereas RabbitMQ is a message broker designed for task queuing. Kafka enables multiple independent microservices (`booking-service`, `notification-service`, and our Python `energy-optimization-service`) to consume the same event at their own pace without competing for messages.

### Q2: Why did you choose Redis Distributed Locking for booking slots?
> **Answer**: EV slot reservation has a high probability of race conditions during peak hours when two drivers attempt to book the exact same connector at overlapping times. In a distributed microservices environment with multiple instances of `booking-service`, standard Java `synchronized` or thread locks only work on a single JVM. We use Redis `SET connectorId token NX EX 10` with unique UUID ownership tokens to ensure atomic, cluster-wide mutual exclusion across all nodes.

### Q3: How do you handle database consistency across services without 2PC?
> **Answer**: We avoid heavy, blocking Two-Phase Commit (2PC) distributed transactions, which create tight coupling and poor fault tolerance. Instead, we use the **Saga Pattern via Asynchronous Event Choreography** backed by Kafka. When a session finishes, `charging-session-service` emits `SESSION_COMPLETED`. Downstream consumers (`booking-service`, `payment-service`) process their local transactions independently and commit to their own databases. If payment fails, a compensating event is emitted.

### Q4: Why is PostGIS used in the Station Service?
> **Answer**: EV drivers need to find chargers within a specific radius (e.g. 5 km or 15 km) from their current GPS coordinates. PostGIS provides specialized spatial indexing (`GIST`) and spherical trigonometric functions (Haversine formula), allowing the database to filter and sort thousands of charging stations in sub-milliseconds based on latitude and longitude coordinates.
