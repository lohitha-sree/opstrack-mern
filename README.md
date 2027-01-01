# OpsTrack — Cloud Incident & Service Health Tracker

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built by **LohithaSree M** (`lohithamangati@gmail.com`) for the **Frigga Cloud Labs** Software Developer Intern technical challenge.

## Problem Statement

DevOps and SRE teams frequently correlate production incidents, deployment references, service health states, and resolution timelines across scattered chat threads and spreadsheets. **OpsTrack** centralizes this workflow into a clean, fast incident console backed by MongoDB.

## Key Features

- **Incident Lifecycle Management (CRUD):** Log, inspect, edit, filter, resolve, reopen, and delete incidents with sequential human-readable IDs (`INC-1001`, `INC-1002`, …).
- **Timeline Updates & Status Transitions:** Post timestamped investigation/mitigation notes inside a slide-over drawer and transition statuses (`investigating` → `identified` → `monitoring` → `resolved`) with automatic `resolvedAt` tracking.
- **Monitored Cloud Services Registry:** Manage services across `production`, `staging`, and `development` environments with live open-incident counts and safe delete protection (blocks deletion when incidents are linked).
- **Automatic Health Impact:** Creating a **critical** open incident against an `operational` service automatically marks that service as `degraded`.
- **Search, Multi-Facet Filtering & CSV Export:** Filter incidents by search query (code, title, description, assignee, deployment ref), status, severity, or service, and export the active view as CSV.
- **Operational Summary Metrics:** Real-time MongoDB aggregation endpoint powering Open Incidents, Critical Active, Average Resolution Time, and Operational Services counts.
- **Robust Validation & Error Handling:** Client- and server-side field validation (`400`), malformed ObjectId checks (`400`), duplicate slug/code conflicts (`409`), missing resources (`404`), and global Express error middleware.

## Technologies Used

- **Database:** MongoDB 7 + Mongoose 8 (indexes, schema validation, aggregations, embedded timeline subdocuments)
- **Backend:** Node.js 22, Express.js 4, CORS, dotenv, ES modules
- **Frontend:** React 19, Vite 8, Vanilla CSS design system (`Inter` + `JetBrains Mono`)
- **Testing:** Node.js built-in test runner (`node --test`) with real MongoDB integration tests
- **Infrastructure:** Docker Compose for one-command local MongoDB

## Application Architecture

```text
opstrack-mern/
├── backend/
│   ├── src/
│   │   ├── config/db.js               # Mongoose connection lifecycle
│   │   ├── models/
│   │   │   ├── Service.js             # Monitored service schema & indexes
│   │   │   └── Incident.js            # Incident + embedded timeline schema
│   │   ├── controllers/
│   │   │   ├── serviceController.js   # Service CRUD & open-incident aggregation
│   │   │   └── incidentController.js  # Stats, search/filter, CRUD & notes
│   │   ├── middleware/
│   │   │   ├── validate.js            # Field-level request validators
│   │   │   └── errorHandler.js        # 404, CastError, ValidationError, 11000
│   │   ├── routes/
│   │   │   ├── healthRoutes.js        # GET /api/health
│   │   │   ├── serviceRoutes.js       # /api/services
│   │   │   └── incidentRoutes.js      # /api/incidents
│   │   ├── seed/seedData.js           # Idempotent sample DevOps data
│   │   ├── app.js                     # Testable Express app factory
│   │   └── server.js                  # Entrypoint with graceful shutdown
│   ├── tests/api.test.js              # API + MongoDB integration suite
│   └── .env.example
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api/client.js              # Fetch wrapper & structured ApiError
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── StatsStrip.jsx
│   │   │   ├── IncidentList.jsx
│   │   │   ├── IncidentDetail.jsx
│   │   │   ├── IncidentModal.jsx
│   │   │   ├── ServicesView.jsx
│   │   │   └── Toast.jsx
│   │   ├── styles/index.css           # Light-mode technical design tokens
│   │   ├── utils/format.js            # Time formatting & CSV export
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js                 # Dev proxy (/api -> localhost:5000)
└── docker-compose.yml                 # Local MongoDB 7 container
```

```text
React (Vite :5173)  ──/api──▶  Express.js (:5000)  ──Mongoose──▶  MongoDB (:27017)
```

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Express + MongoDB connection readiness |
| `GET` | `/api/services` | List services with aggregated `openIncidents` count |
| `GET` | `/api/services/:id` | Get a single service |
| `POST` | `/api/services` | Register a new service (`201`) |
| `PATCH` | `/api/services/:id` | Update service fields or health state |
| `DELETE` | `/api/services/:id` | Delete service (`409` if incidents are linked) |
| `GET` | `/api/incidents/stats/summary` | Aggregated KPI metrics & average resolution time |
| `GET` | `/api/incidents` | List incidents (supports `status`, `severity`, `service`, `search`) |
| `GET` | `/api/incidents/:id` | Get incident details with populated service & timeline |
| `POST` | `/api/incidents` | Create incident (`201`, auto-generates `INC-xxxx` code) |
| `PATCH` | `/api/incidents/:id` | Update incident details or transition status |
| `POST` | `/api/incidents/:id/notes` | Append a timeline update (and optionally change status) |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

## Setup & Installation

### Prerequisites
- **Node.js** 18+ (tested on Node 22)
- **MongoDB** 6/7 (local service, MongoDB Atlas URI, or Docker)

### 1. Start MongoDB
```bash
docker compose up -d
```
*(Or point `MONGODB_URI` in `backend/.env` to your local `mongod` or MongoDB Atlas cluster.)*

### 2. Configure Environment
```bash
cp backend/.env.example backend/.env
```
Default values in `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/opstrack
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Seed Sample Data (optional, idempotent)
```bash
npm run seed
```

### 5. Run the Application
In two terminals:
```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — React Frontend (http://localhost:5173)
npm run dev:frontend
```
Open **http://localhost:5173** in your browser.

## Testing & Verification

Run the automated backend integration test suite against MongoDB (uses an isolated `opstrack_test` database and drops it after completion):
```bash
npm run test:backend
```

Build verification for the frontend:
```bash
npm run build:frontend
```

### Verified Test Coverage (9/9 passing)
- MongoDB readiness probe (`GET /api/health`)
- Service payload validation (`400`) & duplicate slug handling (`409`)
- Incident creation (`201`), code generation, and automatic service health degradation on critical severity
- Safe service deletion protection (`409` while incidents are linked)
- Timeline note creation and automatic `resolvedAt` assignment on resolution
- Summary stats aggregation accuracy
- Malformed ObjectId (`400`) and unknown route (`404`) handling
- Clean incident deletion followed by service removal

## Known Limitations

- **No authentication/RBAC yet:** Designed as a single-team internal console without user login or JWT sessions.
- **Polling/manual refresh instead of WebSockets:** Data refreshes after every action and on filter changes; live multi-user updates via Socket.IO/SSE are a planned enhancement.
- **Incident code generation:** Sequential `INC-xxxx` generation reads the latest record; under very high concurrent writes, a dedicated MongoDB atomic counter collection would prevent rare `409` collisions.
- **Screenshot/demo link:** Add your own screenshots or Loom demo link inside `docs/screenshots/` after recording locally.

## AI Development Experience (Code0 VS Code Extension)

Below are the documented development tasks performed using the [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) against the `lohitha-sree/opstrack-mern` checkout.

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| :- | :--- | :--- | :--- | :--- |
| 1 | Backend code walkthrough & concurrency review (`backend/src/controllers/incidentController.js`) | Traced `updateIncident`, `addIncidentNote`, `createIncident`, `getSummaryStats`, and `generateIncidentCode` using local file reads (`Get-Content`) and line-range checks. Identified that `updateIncident` only updates `resolvedAt` and appends a timeline transition entry when `status` changes (lines 174–183), that there is no strict transition matrix beyond `validateIncidentPayload`, and flagged that `generateIncidentCode` (lines 10–22) uses a read-then-write pattern that could collide under concurrent incident creation. | Cross-checked line numbers and `git diff` against `backend/src/controllers/incidentController.js` (no uncommitted local drift) and verified `resolvedAt` handling on create, status update, note snapshot, and MTTR aggregation (lines 31–50, 124–136, 204–213). | Confirmed the controller logic is accurate for single-team workflows and documented the high-concurrency `generateIncidentCode` atomic-counter improvement under **Known Limitations**. |
| 2 | Middleware validation & error handling review (`validate.js`, `errorHandler.js`) | *Queued in Code0 — awaiting run notes.* | *Pending manual verification.* | *In progress.* |
| 3 | Test coverage suggestion (`backend/tests/api.test.js`) | *Queued in Code0 — awaiting run notes.* | *Pending manual verification.* | *In progress.* |

## Author

**LohithaSree M** — `lohithamangati@gmail.com`
