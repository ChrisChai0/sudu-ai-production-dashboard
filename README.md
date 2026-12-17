# SuDu AI · Production Order Dashboard

A clean, production-grade **Production Order Dashboard** built for **SuDu AI**'s AI-driven ERP & MES platform. It enables manufacturing floor managers to authenticate securely, inspect real-time KPIs, create validated production orders, track shop-floor lifecycle transitions, and triage work orders using a deterministic, explainable **AI Priority Scoring Engine**.

---

## 1. Project Overview & Live Demo

| Resource | Status / Value |
| --- | --- |
| **Live Deployment** | Not yet deployed — full local setup instructions and deployment-ready Vercel configuration (`frontend/vercel.json`) are included below |
| **API Health Check** | `GET /api/health` → `{ "status": "ok" }` |
| **Demo Manager Email** | `manager@sudu.ai` |
| **Demo Manager Password** | `SuDuDemo2026!` |

> **Tip for Reviewers:** The login screen comes pre-populated with the demo floor manager credentials and includes a **One-Click Demo Manager Login** button for immediate evaluation.

### Key Capabilities
- **JWT-Protected REST API**: Bearer-token authentication (`POST /api/auth/login`) guarding all `/api/orders` endpoints.
- **Explainable AI Priority Scoring**: Computes a `0–100` `priorityScore`, categorical `priorityLevel` (`Critical`, `High`, `Medium`, `Low`), and human-readable `priorityReason` from calendar urgency and batch quantity.
- **Full Production Order Lifecycle**: Create orders with strict calendar/quantity validation, filter by status (`All`, `Pending`, `In Progress`, `Completed`), sort by AI Priority or Due Date, and transition statuses (`Pending → In Progress → Completed → Pending`).
- **Accessible & Responsive UI**: Semantic HTML landmarks, explicit `<label>` associations, keyboard-visible focus rings, `aria-live="polite"` status announcements, and responsive layout across desktop and mobile viewports.

---

## 2. Setup & Local Execution Instructions

### Prerequisites
- **Node.js** `>= 20.x` (tested on Node `v24.15.0`)
- **npm** `>= 10.x`

### Step 1: Clone the Repository
```bash
git clone https://github.com/ChrisChai0/sudu-ai-production-dashboard.git
cd sudu-ai-production-dashboard
```

### Step 2: Configure & Start the Backend API
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
The Express API starts on `http://localhost:4000`, automatically creates the SQLite schema and indexes (`backend/data/sudu_orders.db`), and seeds 6 realistic manufacturing orders if the table is empty.

**Backend Environment Variables (`backend/.env`):**
| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4000` | HTTP port for the Express server |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `DB_PATH` | `./data/sudu_orders.db` | SQLite file path (`:memory:` forced in `test`) |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated or `*` |
| `JWT_SECRET` | `sudu-ai-dev-jwt-secret-change-in-production` | Secret key used to sign/verify JWTs |
| `JWT_EXPIRES_IN` | `8h` | JWT token lifetime |
| `DEMO_USER_EMAIL` | `manager@sudu.ai` | Built-in demo floor manager email |
| `DEMO_USER_PASSWORD` | `SuDuDemo2026!` | Built-in demo floor manager password |

### Step 3: Configure & Start the Frontend Dashboard
Open a second terminal from the repository root:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.

**Frontend Environment Variables (`frontend/.env`):**
| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:4000/api` | Base URL for backend API requests |

### Step 4: Run Automated Test Suites
**Backend (Jest + Supertest with in-memory SQLite):**
```bash
cd backend
npm test
```

**Frontend (Vitest + Vue Test Utils + jsdom):**
```bash
cd frontend
npm test
```

### Optional: Cloud Deployment (Render + Vercel)
- **Backend (`backend/`) on Render**: Create a Web Service pointing to `backend/`, set Build Command `npm install`, Start Command `npm start`, and configure `NODE_ENV=production`, `JWT_SECRET`, and `CORS_ORIGIN` (your Vercel URL).
- **Frontend (`frontend/`) on Vercel**: Import the repo with Root Directory `frontend/`, set Framework Preset to `Vite`, and configure `VITE_API_BASE_URL` to point at your Render API URL (`https://.../api`). `frontend/vercel.json` is pre-configured for SPA routing.

---

## 3. Technical Choices & Open-Source Library Justifications

| Layer | Choice | Justification & Trade-Offs |
| --- | --- | --- |
| **Frontend Framework** | **Vue 3 (Composition API + `<script setup>`)** | Matches SuDu AI's frontend stack while offering cleaner ergonomics, better tree-shaking, and cohesive reactive logic compared to Vue 2 Options API. |
| **Frontend Build Tool** | **Vite + `@vitejs/plugin-vue`** | Provides sub-second HMR in development and optimized Rollup production bundling with zero extra config, plus seamless integration with Vitest. |
| **State Management** | **Pinia (`authStore`, `orderStore`)** | Official Vue 3 store replacing Vuex; eliminates boilerplate mutations, supports modular store composition, and cleanly separates auth persistence from order CRUD/filter/pagination state. |
| **HTTP Client** | **Native `fetch` wrapper (`api.js`)** | Avoids extra bundle dependencies (Axios) while providing centralized `Authorization: Bearer` header injection, `401` session expiration handling, and normalized error parsing. |
| **Backend Framework** | **Node.js + Express 4** | Lightweight, battle-tested, and ideal for a clean layered REST API (`Routes → Middleware → Controllers → Services → Repositories`) within a 4–6 hour prototype scope. |
| **Database** | **SQLite via `better-sqlite3`** | Zero-configuration embedded ACID database requiring no external daemon to evaluate locally; synchronous C++ bindings are faster than async `sqlite3` callbacks and support `:memory:` mode for instant deterministic tests. Trade-off: single-writer lock makes it suitable for prototype/single-node, with a clear migration path to PostgreSQL (Section 6). |
| **Authentication & Config** | **`jsonwebtoken` + `cors` + `dotenv`** | Stateless JWT bearer authentication allows horizontal backend scaling without shared session storage, `cors` governs cross-origin browser access, and `dotenv` externalizes environment configuration cleanly. |
| **Backend Testing** | **Jest + Supertest + `cross-env`** | Supertest tests the exported Express `app` directly in-process without binding TCP ports, while `cross-env NODE_ENV=test` isolates each test run cross-platform against an in-memory SQLite database. |
| **Frontend Testing** | **Vitest + `@vue/test-utils` + `jsdom`** | Native Vite integration avoids duplicate bundler configs and runs SFC component DOM tests in milliseconds. |

---

## 4. High-Level System Architecture

```mermaid
flowchart LR
    User["Manufacturing Manager<br/>(Browser / Mobile)"] --> UI["Vue 3 SPA + Pinia<br/>(LoginPanel, OrderForm, OrderTable)"]
    UI -->|"HTTPS + Bearer JWT<br/>(/api/auth, /api/orders)"| Router["Express Router &<br/>CORS / JSON Middleware"]
    Router --> AuthGuard["JWT Auth Middleware<br/>(verifyToken)"]
    AuthGuard --> Validator["Validation Middleware<br/>(Product, Qty, ISO Calendar Date)"]
    Validator --> Controller["Controllers<br/>(AuthController, OrderController)"]
    Controller --> OrderSvc["OrderService"]
    Controller --> AuthSvc["AuthService"]
    OrderSvc --> PriorityAI["AI Priority Scoring Engine<br/>(calculatePriority)"]
    OrderSvc --> Repo["OrderRepository<br/>(Prepared SQL Statements)"]
    Repo --> DB[("SQLite 3<br/>orders + idx_status + idx_due_date")]
```

### Layered Design Rationale (SOLID & DRY)
- **Routes (`src/routes/`)**: Pure declarative endpoint mapping with middleware composition (`verifyToken`, validators).
- **Middleware (`src/middleware/`)**: Isolates cross-cutting concerns—JWT verification, strict schema/calendar validation, and centralized JSON error serialization without leaking stack traces in production.
- **Controllers (`src/controllers/`)**: Thin HTTP adapters translating `req` inputs into service calls and HTTP status codes (`200`, `201`, `400`, `401`, `404`).
- **Services (`src/services/`)**: Encapsulates domain logic—`OrderService` orchestrates status lifecycle transitions and enriches every DTO with `priorityService.calculatePriority(quantity, dueDate)`, while `AuthService` issues signed JWTs.
- **Repositories (`src/repositories/`)**: Isolates all SQLite queries behind prepared statements and atomic transactions (generating `ORD-1001`-style codes deterministically), enabling a seamless future swap from SQLite to PostgreSQL without touching business logic.

---

## 5. Testing Strategy

1. **Unit Tests (`backend/tests/priority.test.js`)**:
   - Directly exercises the AI Priority Scoring Engine (`calculatePriority`) across all urgency windows (overdue, due within 2 days, 3–7 days, 8–14 days, >14 days) and batch size tiers (`<100`, `100–499`, `500–999`, `>=1000`), verifying exact scores, `priorityLevel` boundaries (`Critical`, `High`, `Medium`, `Low`), and `priorityReason` strings.
2. **API Integration & Validation Tests (`backend/tests/orders.test.js`)**:
   - Exercises the full HTTP stack via Supertest against an isolated `:memory:` SQLite database (`NODE_ENV=test`) reset before each test case:
     - `GET /api/health` availability check.
     - `POST /api/auth/login` token issuance (`200`) and bad-credential rejection (`401`).
     - Auth guard enforcement (`401`) on `GET`, `POST`, and `PATCH /api/orders`.
     - `GET /api/orders` status filtering, pagination metadata, and AI priority enrichment.
     - `POST /api/orders` creation (`201`) plus strict rejection (`400`) of zero/negative quantities, blank product names, and non-existent calendar dates like `2026-02-30`.
     - `PATCH /api/orders/:id` explicit status update (`200`), default status cycling, invalid status rejection (`400`), and missing ID handling (`404`).
3. **Frontend Component Tests (`frontend/tests/OrderTable.spec.js`)**:
   - Mounts `OrderTable.vue` in `jsdom` via `@vue/test-utils` to verify all required columns (`Order ID`, `Product Name`, `Quantity`, `AI Priority`, `Status`, `Due Date`, `Actions`), `PriorityBadge` rendering, and `advance-status` event emission on click.
4. **Future Production Testing Roadmap**:
   - Add Pinia store unit tests with mocked `apiClient` responses, Playwright end-to-end tests covering full login-to-order-transition browser flows, and k6 load tests benchmarking p95 latency under concurrent shop-floor writes.

---

## 6. Scalability & Distributed Systems Roadmap

While SQLite and single-instance Express satisfy a lightweight prototype, scaling to **hundreds of thousands of production orders across multiple factories** requires the following evolution:

1. **Database Migration & Indexing**:
   - Replace SQLite with **PostgreSQL** (preserving the `OrderRepository` interface) to unlock concurrent row-level MVCC writes and connection pooling (`pgBouncer`).
   - Add composite indexes such as `(tenant_id, status, due_date)` and switch deep list endpoints from `OFFSET` pagination to **keyset (cursor) pagination** (`WHERE (due_date, id) > (:cursorDate, :cursorId)`) to keep page queries $O(\log N)$.
   - Introduce **read replicas** for analytics/KPI aggregation queries while routing transactional order creation and status mutations to the primary node.
2. **Caching Layer**:
   - Place **Redis** as a read-through cache for hot dashboard queries (`GET /api/orders?status=...`) and KPI summary counters, invalidating or updating keys via write-through/pub-sub whenever an order is created or transitioned.
   - Cache pre-computed priority tiers or recompute asynchronously on a scheduled batch worker when midnight date rollovers change urgency scores.
3. **Stateless Horizontal Scaling & Load Balancing**:
   - Because authentication relies on stateless JWTs, multiple Express API containers can run behind an **NGINX / AWS ALB / Cloudflare load balancer** with zero sticky sessions, autoscaling on CPU and request-queue depth.
4. **Event-Driven Microservices Decomposition**:
   - Decouple the monolith into domain-bounded services communicating asynchronously over **Apache Kafka** or **RabbitMQ**:
     - **Order Management Service**: Owns order lifecycle state machine and emits `OrderCreated` and `OrderStatusChanged` domain events.
     - **Inventory & WMS Service**: Consumes `OrderCreated` to reserve raw materials and emits `MaterialsAllocated` or `StockShortageAlert`.
     - **AI Scheduling & Priority Service**: Consumes order, machine-capacity, and supply-chain events to run ML-based lead-time predictions and push live priority updates back to dashboards via **WebSockets / Server-Sent Events (SSE)**.

---

## 7. Assumptions Made

- **Single-Tenant Factory Model**: The prototype models a single manufacturing plant with one floor-manager role (`production_manager`). Multi-tenant `factory_id` isolation and role-based permissions (`operator`, `supervisor`, `admin`) are deferred to production.
- **ISO Calendar Dates (`YYYY-MM-DD`)**: `due_date` is stored and validated as a timezone-agnostic calendar date (`YYYY-MM-DD`) and compared against UTC midnight when calculating urgency days remaining, preventing off-by-one shifts across client timezones.
- **Status Lifecycle State Machine**: Orders start as `'Pending'` and follow a predictable cycle `'Pending' → 'In Progress' → 'Completed' → 'Pending'` (to allow reopening), while the `PATCH /api/orders/:id` endpoint also accepts any valid explicit status in the request body.
- **Deterministic AI Heuristic vs. Live LLM Inference**: Priority scoring uses an explainable deterministic weighted formula (60% calendar urgency + 40% batch volume) rather than an external LLM call so scoring is zero-latency, repeatable in automated tests, and free of API-key dependencies.
- **Ephemeral Disk Behavior on Free-Tier PaaS**: On platforms with ephemeral filesystems (such as Render free tier), the SQLite database re-initializes and re-seeds the 6 baseline manufacturing orders cleanly upon container restart.

---

## 8. Business Alignment: Automating 80% of Routine Operations (For Non-Technical Stakeholders)

By replacing scattered spreadsheets, whiteboard schedules, and manual floor check-ins with a single live Production Order Dashboard, plant managers gain instant visibility into every active job from intake to completion without chasing status updates across teams. New orders are automatically checked for errors before reaching the shop floor and immediately ranked by an intelligent priority score that weighs delivery deadlines against batch sizes, eliminating hours of daily manual triage and guesswork. Supervisors can advance job stages with a single click while leadership monitors bottlenecks at a glance, directly advancing SuDu AI's mission to automate 80% of routine manufacturing coordination and free teams to focus on throughput, quality, and on-time delivery.

---

## AI Usage Log

> **Transparency Note:** Per SuDu AI assessment guidelines, below is the full, factual record of AI assistance used during development, including exact prompts, outputs, and verification steps performed.

### Entry 1 — Initial Full-Stack Architecture & Implementation
- **Tool Used**: Antigravity AI Coding Assistant (Gemini 4 Hydrogen)
- **Exact Prompt Provided** *(with the SuDu AI Full Stack Developer Pre-Task PDF specification attached)*:
  > # Role & Objective
  > Act as a Senior Full-Stack Software Architect. Build a complete, clean, production-grade **Production Order Dashboard** for **SuDu AI** (an AI-driven ERP & MES platform for manufacturing operations), strictly fulfilling every functional, testing, scalability, bonus, and documentation requirement in the pre-task specification.
  >
  > Prioritize **DRY**, **SOLID**, modular separation of concerns, strict input validation, accessible UI, automated tests, and thorough stakeholder-ready documentation.
  >
  > *(Followed by the full specification covering: 1. Monorepo Directory Structure for `sudu-ai-production-dashboard/`; 2. SQLite schema, indexes, and 6 seed orders; 3. Backend JWT auth, AI Priority Scoring engine, REST endpoints `/api/auth`, `/api/orders`, `/api/health`, and centralized error handling; 4. Frontend Vue 3 + Pinia stores, `LoginPanel.vue`, `OrderForm.vue`, `OrderTable.vue`, `PriorityBadge.vue`, KPI strip, and A11y; 5. Jest + Supertest and Vitest + `@vue/test-utils` tests; 6. `README.md` with 9 required sections.)*
- **Key AI Output Summary**:
  - **Backend (`backend/`)**: Created `server.js`, `src/app.js`, `src/config/env.js`, `src/db/database.js`, `src/db/schema.sql`, `src/middleware/{authMiddleware,validationMiddleware,errorMiddleware}.js`, `src/repositories/orderRepository.js`, `src/services/{authService,orderService,priorityService}.js`, `src/controllers/{authController,orderController,healthController}.js`, `src/routes/{authRoutes,orderRoutes,healthRoutes}.js`, and Jest suites `tests/orders.test.js` & `tests/priority.test.js`.
  - **Frontend (`frontend/`)**: Created `index.html`, `vite.config.js`, `vercel.json`, `src/main.js`, `src/style.css`, `src/App.vue`, `src/services/api.js`, `src/stores/{authStore,orderStore}.js`, `src/components/{LoginPanel,OrderForm,OrderTable,PriorityBadge}.vue`, and Vitest suite `tests/OrderTable.spec.js`.
  - **Documentation**: Created `README.md` and `.gitignore`.
- **How Output Was Reviewed, Modified & Integrated**:
  - Tested `npm install` on Node `v24.15.0` (Windows) and updated `better-sqlite3` in `backend/package.json` from `^11.8.1` to `^13.2.0` so prebuilt native binaries installed cleanly without requiring local Visual Studio C++ build tools.
  - Caught and fixed a SQLite strict-mode error (`no such column: "orders"`) in `backend/src/db/database.js` (`resetDatabase()`) by changing double quotes to single quotes (`name = 'orders'`).
  - Verified all 11 Jest backend tests (`npm test` in `backend/`), all 2 Vitest frontend component tests (`npm test` in `frontend/`), and the Vite production build (`npm run build`).

### Entry 2 — Final PDF Compliance Audit, Documentation Cleanup, Runtime Smoke Test & Git Setup
- **Tool Used**: Antigravity AI Coding Assistant (Gemini 4 Hydrogen)
- **Exact Prompt Provided**:
  > # Task: Final PDF Compliance Audit, Complete Documentation, Smoke Test & Push to Public GitHub
  > Work inside `sudu-ai-production-dashboard/` and complete every remaining step required before final submission of the SuDu AI Full Stack Developer Pre-Task.
  > *(Followed by Steps 1–4 covering: Step 1 strict compliance audit of frontend, backend, `README.md`, and `AI Usage Log`; Step 2 `.gitignore` hygiene, secret/path scan, live backend runtime smoke test, and final `npm test` / `npm run build` verification; Step 3 git initialization, staged-file check, commit, and GitHub push or fallback instructions if `gh` is unavailable; Step 4 final report.)*
- **Key AI Output Summary**:
  - Audited all frontend components (`OrderTable.vue`, `OrderForm.vue`, `LoginPanel.vue`, `PriorityBadge.vue`), Pinia stores, backend routes/validators, and `schema.sql` against `database.js`.
  - Updated `.gitignore` to strictly ignore `*.sqlite`, `*.sqlite3`, `*.sqlite-shm`, `*.sqlite-wal`, `.env.local`, `.env.*.local`, `*.log`, and `Thumbs.db`.
  - Updated `README.md` to remove placeholder live deployment URLs (replacing them with an accurate status note plus optional Render/Vercel deployment instructions), document `vite` and `@vitejs/plugin-vue` in the Technical Choices table, and record complete, factual AI Usage Log entries.
  - Executed a live HTTP smoke test against the Express server using a temporary SQLite database file (testing `/api/health`, unauthenticated `401`, `/api/auth/login`, `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id`), cleaned up the temporary DB file, re-ran Jest/Vitest/Vite build, and prepared the Git commit on `main`.
- **How Output Was Reviewed, Modified & Integrated**:
  - Verified zero hardcoded local machine paths or secrets in tracked files via repository-wide regex scan.
  - Confirmed all automated checks (backend Jest suite, frontend Vitest suite, Vite production build, and live backend HTTP smoke test) passed after final edits.
  - *Pending manual check*: Interactive browser UI walkthrough against the live local dev servers (`npm run dev` on backend + frontend) and GitHub remote creation/push (if `gh` CLI is not authenticated locally) remain for final human review prior to submitting at `https://hr.sudu.ai/pretask-submission`.
