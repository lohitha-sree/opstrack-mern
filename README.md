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

### Verified Test Coverage (11/11 passing)
- MongoDB readiness probe (`GET /api/health`)
- Service payload validation (`400`) & duplicate slug handling (`409`)
- Incident creation (`201`), code generation, and automatic service health degradation on critical severity
- Safe service deletion protection (`409` while incidents are linked)
- Invalid status transition rejection (`400`) without mutating saved incident state *(added from Code0 suggestion)*
- Malformed JSON body handling (`400 Invalid JSON payload` instead of `500`) *(added from Code0 review)*
- Timeline note creation and automatic `resolvedAt` assignment on resolution
- Summary stats aggregation accuracy
- Malformed ObjectId (`400`) and unknown route (`404`) handling
- Clean incident deletion followed by service removal

## Known Limitations

- **No authentication/RBAC yet:** Designed as a single-team internal console without user login or JWT sessions.
- **Polling/manual refresh instead of WebSockets:** Data refreshes after every action and on filter changes; live multi-user updates via Socket.IO/SSE are a planned enhancement.
- **Incident code generation:** Sequential `INC-xxxx` generation reads the latest max numeric suffix; under very high concurrent writes, a dedicated MongoDB atomic counter collection would prevent rare `409` collisions.
- **Screenshot/demo link:** Add your own screenshots or Loom demo link inside `docs/screenshots/` after recording locally.

## AI Development Experience (Code0 VS Code Extension)

Below are the documented development activities completed with the [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) against `lohitha-sree/opstrack-mern`.

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| :- | :--- | :--- | :--- | :--- |
| 1 | Backend code walkthrough & concurrency review (`backend/src/controllers/incidentController.js`) | Traced `updateIncident`, `addIncidentNote`, `createIncident`, `getSummaryStats`, and `generateIncidentCode`. Confirmed `updateIncident` only updates `resolvedAt` and appends a timeline entry when `status` changes (lines 174–183), noted there is no strict transition matrix beyond `validateIncidentPayload`, and flagged the read-then-write race in `generateIncidentCode` (lines 10–22). | Cross-checked line numbers and `git diff` against `incidentController.js` and verified `resolvedAt` handling on create, status update, note snapshot, and MTTR aggregation (lines 31–50, 124–136, 204–213). | Confirmed correctness for single-team usage and documented the atomic-counter improvement under **Known Limitations**. |
| 2 | Middleware validation & error handling audit (`backend/src/middleware/validate.js`, `errorHandler.js`) | Flagged three real gaps: (1) malformed JSON and oversized payloads from `express.json({ limit: '1mb' })` fell through to `500` instead of `400`/`413`; (2) `description`, `assignee`, `deploymentRef`, and `rootCause` coerced non-strings via `String(value)`; (3) `endpoint` only checked the `http(s)://` prefix instead of parsing the URL. | Reviewed each flagged line in `errorHandler.js` and `validate.js` against Express error properties (`entity.parse.failed`, `entity.too.large`) and Node's `URL` parser. | Applied all three fixes: mapped parser errors to `400`/`413`, required strict strings for text fields, and validated endpoints with `new URL()` requiring `http:`/`https:` and a hostname. |
| 3 | Integration test design (`backend/tests/api.test.js`) | Proposed adding a test ensuring `PATCH /api/incidents/:id` rejects an invalid status (`"closed"`) with `400` and field-level error details without altering the stored incident status (`investigating`). | Reviewed the suggested test against the allowed status enum and existing test ordering (after creation, before resolution). | Added the invalid-status test plus a malformed JSON `400` test in `api.test.js`; re-ran `npm run test:backend` with **11/11 tests passing**. |

## Author

**LohithaSree M** — `lohithamangati@gmail.com`
