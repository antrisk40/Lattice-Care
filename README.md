# Lattice-Care Backend

**Lattice-Care** is a secure, real-time, and scalable hospital management and telemetry backend designed for modern clinical environments. 

## 🏥 What is this project for?
In high-stakes clinical settings (like ICUs and Emergency Rooms), healthcare professionals need immediate, secure, and reliable access to patient vitals. Lattice-Care serves as the foundational architecture to support these critical workflows. It provides a robust GraphQL API to manage staff roles, hospital wards, and patient admissions, alongside a high-performance, real-time Socket.io layer that broadcasts critical physiological alerts to the right medical staff instantly.

The system is built from the ground up with a "Zero-Trust" security model, ensuring that nurses only see data for their specific wards, and doctors are only alerted for their assigned patients, all while maintaining rigorous compliance through immutable audit logging.

## ✨ Key Features
- **🏥 Ward-Based Data Isolation:** Enforces strict boundaries so that specialized staff (like Nurses) only interact with patients currently admitted to their specific ward (e.g., `ICU_A`, `ER`).
- **🔐 Enterprise-Grade Security:** Implements a dual-token authentication flow (in-memory JWT Access Tokens + HttpOnly Refresh Cookies) with instantaneous token revocation and blacklisting via Redis.
- **⚡ Real-Time Telemetry & Alerts:** Uses Socket.io to stream vitals and instantly broadcast `critical_vitals_alert` events to relevant doctors or super-admins.
- **📈 Horizontal Scalability:** Integrates a Redis Pub/Sub adapter, allowing the real-time alert system to maintain synchronization and broadcast events across multiple load-balanced deployment containers.
- **🛡️ Granular Role-Based Access Control (RBAC):** Distinct permissions and capabilities for `NURSE`, `DOCTOR`, and `SUPER_ADMIN` roles securely enforced at the API context level.
- **📜 Immutable Audit Logging:** Automatically captures a tamper-proof JSON delta of every critical action (admissions, discharges, unauthorized access attempts) protecting data integrity.
- **📦 Modern Developer Experience:** Seamlessly combines the type-safety of Prisma ORM, the query flexibility of Apollo GraphQL, and the robust relational structure of PostgreSQL within an Express environment.

## Tech Stack
- **Runtime**: Node.js (ESM), Express
- **API**: GraphQL (Apollo)
- **ORM**: Prisma
- **DB**: PostgreSQL
- **Cache/PubSub**: Redis
- **Real-time**: Socket.io
- **Security**: Helmet, bcrypt, JWT, cookie-parser

## Project Structure
- `src/server.js`: bootstrap + HTTP listen
- `src/app.js`: Express middleware + REST routes
- `src/graphql/`: Apollo attach, schema registry, auth context
- `src/graphql/modules/*`: feature modules (typedefs/resolvers/service)
- `src/realtime/socket.js`: Socket.io auth, rooms, Redis adapter
- `src/routes/auth.routes.js`: REST `refresh` + `logout`
- `src/utils/auditLogger.js`: centralized audit writer
- `prisma/schema.prisma`: database models
- `prisma/seed.js`: seed staff accounts

## Environment Variables
Create a `.env` with (example values):

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5433/latticecare?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="change-me"          # or set JWT_ACCESS_SECRET + JWT_REFRESH_SECRET
PORT=5000
CLIENT_URL="http://localhost:3000"
```

Recommended for production:
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (distinct)
- `NODE_ENV=production` (enables secure cookies)

## Running Locally
### Docker (DB + Redis)
```bash
docker compose up -d
```

### Install + migrate + seed + start
```bash
npm install
npx prisma migrate dev
npm run seed
npm run dev
```

### React portal (local, not in Docker Compose)
```bash
cd frontend
npm install
# Point at your API (Docker maps API to localhost:4000 by default)
set VITE_API_URL=http://localhost:4000   # Windows PowerShell: $env:VITE_API_URL="http://localhost:4000"
npm run dev
```

- **Nurse**: `getPatients` loads only their ward; patient picker is a dropdown before `addVitals`.
- **Doctor**: `myPatients` + admit with `AdmitPatientInput` including optional `ward`.
- **Super Admin** (`admin@lattice.care`): master panel — all patients with ward filter, optional admit with doctor UUID, architecture overview, live alerts.

## Authentication Flows
### Login (GraphQL)
Call `Mutation.login(email, password)` on `/graphql`.
- Returns: `accessToken`
- Sets cookie: `refreshToken` (HttpOnly)

### Refresh access token (REST)
`POST /api/auth/refresh`
- Uses: `refreshToken` cookie
- Returns: `{ accessToken }`

### Logout (REST)
`POST /api/auth/logout`
- Clears: `refreshToken` cookie
- Blacklists: refresh token in Redis (`blacklist_<refreshToken>`)
- If you include header `Authorization: Bearer <accessToken>`, it also blacklists the access token:
  - Redis key: `blacklist_access_<accessToken>`

### Silent refresh (React / SPA)
After a full page reload, the access token in memory is gone, but the **HttpOnly** refresh cookie remains.

1. On startup, the frontend calls `POST /api/auth/refresh` with `credentials: 'include'` (no refresh token in JS).
2. The browser attaches the cookie; the API verifies it (Redis blacklist + JWT), loads the staff row, and returns:
   - `{ accessToken, user: { id, email, role, ward, isActive } }`
3. The app stores the new access token in memory and renders the dashboard without showing the login screen.

`CLIENT_URL` must match your frontend origin (e.g. `http://localhost:3000`) so CORS allows cookies.

## GraphQL API
### Auth
- `Mutation.login(email, password): AuthPayload`

## Example GraphQL Queries
For protected operations, send:
`Authorization: Bearer <accessToken>`

### 1) Login (get accessToken)
```graphql
mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    accessToken
    user { id email role }
  }
}
```
Variables:
```json
{ "email": "nurse1@lattice.care", "password": "Admin@123" }
```

### 2) Nurse logs vitals (triggers real-time alert)
```graphql
mutation AddVitals(
  $patientId: ID!
  $heartRate: Int!
  $systolicBP: Int!
  $diastolicBP: Int!
  $oxygenSpO2: Int!
) {
  addVitals(
    patientId: $patientId
    heartRate: $heartRate
    systolicBP: $systolicBP
    diastolicBP: $diastolicBP
    oxygenSpO2: $oxygenSpO2
  ) {
    id
    patientId
    heartRate
    systolicBP
    diastolicBP
    oxygenSpO2
    recordedAt
  }
}
```
Variables:
```json
{
  "patientId": "PUT_PATIENT_ID_HERE",
  "heartRate": 92,
  "systolicBP": 118,
  "diastolicBP": 76,
  "oxygenSpO2": 89
}
```

### 3) Doctor admits a patient (RBAC: DOCTOR/SUPER_ADMIN)
```graphql
mutation AdmitPatient($input: AdmitPatientInput!) {
  admitPatient(input: $input) {
    id
    mrn
    firstName
    lastName
    status
    assignedDoctorId
  }
}
```
Variables:
```json
{
  "input": {
    "mrn": "MRN-10001",
    "firstName": "Ava",
    "lastName": "Khan",
    "assignedDoctorId": "PUT_DOCTOR_ID_HERE"
  }
}
```

### 4) Doctor discharges a patient (RBAC: DOCTOR/SUPER_ADMIN)
```graphql
mutation DischargePatient($patientId: ID!) {
  dischargePatient(patientId: $patientId) {
    id
    mrn
    firstName
    lastName
    status
    assignedDoctorId
  }
}
```
Variables:
```json
{ "patientId": "PUT_PATIENT_ID_HERE" }
```

### 5) Doctor fetches assigned patients
```graphql
query MyPatients {
  myPatients {
    id
    mrn
    firstName
    lastName
    status
    assignedDoctorId
    updatedAt
  }
}
```

### 6) Ward-filtered patient list
```graphql
query GetPatients($wardName: String) {
  getPatients(wardName: $wardName) {
    id
    mrn
    firstName
    lastName
    ward
    status
  }
}
```
Variables:
```json
{ "wardName": "ICU_A" }
```

### Patient
- `Mutation.admitPatient(input): Patient` (**DOCTOR/SUPER_ADMIN only**)
- `Mutation.dischargePatient(patientId): Patient` (**DOCTOR/SUPER_ADMIN only**)
- `Query.myPatients: [Patient!]!`
- `Query.getPatients(wardName: String): [Patient!]!`
  - DOCTOR: assigned patients
  - SUPER_ADMIN: all patients
  - NURSE: only their own ward (cross-ward blocked)

### Vitals
- `Mutation.addVitals(...): VitalsRecord` (authenticated staff)

## RBAC Rules
- **NURSE**: can `addVitals`, cannot discharge/admit patients
- **DOCTOR**: can admit/discharge patients; sees assigned patients via `myPatients`
- **SUPER_ADMIN**: can do doctor actions; receives all critical alerts

Unauthorized attempts are logged as `UNAUTHORIZED_ACCESS` in `AuditLog`.

### Ward-level enforcement
- `getPatients`: nurses are hard-limited to their own ward (server-side).
- `addVitals`: nurses can write only for patients in the same ward; doctors need assigned-patient or same-ward access.
- `dischargePatient`: doctors need assigned-patient or same-ward access.

## Real-Time (Socket.io)
Connect with an access token:

```js
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: accessToken } // or `Bearer ${accessToken}`
});

socket.on("critical_vitals_alert", (data) => console.log(data));
```

### Broadcast rules
- `addVitals` emits `critical_vitals_alert` to:
  - ward room: `ward:<patientWard>`
  - assigned doctor room: `staff:<assignedDoctorId>` (if assigned)
  - otherwise doctor role room: `role:DOCTOR`
  - always super admin room: `role:SUPER_ADMIN`

### Multi-instance scaling
Socket.io uses a Redis adapter (via `REDIS_URL`) so events broadcast across multiple API containers.

## Socket.io Demo
Use two browser windows side-by-side:

1. **Window A (Nurse)**: open Apollo Sandbox (your `/graphql` UI), login as a nurse, then run the `addVitals` mutation.
2. **Window B (Doctor)**: open `realtime-demo/doctor.html` and click **Login & Connect**.

To avoid Socket.io CORS issues, serve `realtime-demo/` over HTTP on the same origin as `CLIENT_URL` (default `http://localhost:3000`):

```bash
npx http-server realtime-demo -p 3000
```

Then open:
- `http://localhost:3000/doctor.html`

## Audit Logging
All audit logs are written via `src/utils/auditLogger.js` to `AuditLog`.
Examples:
- `SYSTEM_LOGIN`, `SYSTEM_LOGOUT`
- `PATIENT_ADMITTED`, `PATIENT_DISCHARGED`, `VITALS_UPDATED`
- `UNAUTHORIZED_ACCESS` (forbidden actions / failed logins / blacklisted tokens)

