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
- **Node.js** `>= 22.x` (required by `better-sqlite3@^13.2.0`; tested on Node `v24.15.0`)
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
- **Backend (`backend/`) on Render**: Create a Web Service pointing to `backend/`, ensure the runtime uses Node `>= 22` (respecting `engines.node` in `backend/package.json` or `NODE_VERSION=22`), set Build Command `npm install`, Start Command `npm start`, and configure `NODE_ENV=production`, `JWT_SECRET`, and `CORS_ORIGIN` (your Vercel URL).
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
    UI -->|"HTTPS + JSON / Bearer JWT"| Router["Express Router &<br/>CORS / JSON Middleware"]
    Router -->|"POST /api/auth/login"| AuthCtrl["AuthController"]
    Router -->|"/api/orders/*"| AuthGuard["JWT Auth Middleware<br/>(verifyToken)"]
    AuthGuard --> Validator["Validation Middleware<br/>(Product, Qty, ISO Calendar Date)"]
    Validator --> OrderCtrl["OrderController"]
    OrderCtrl --> OrderSvc["OrderService"]
    AuthCtrl --> AuthSvc["AuthService"]
    OrderSvc --> PriorityAI["AI Priority Scoring Engine<br/>(calculatePriority)"]
    OrderSvc --> Repo["OrderRepository<br/>(Prepared SQL Statements)"]
    Repo --> DB[("SQLite 3<br/>orders + idx_orders_status + idx_orders_due_date")]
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

<details>
<summary>View full exact prompt</summary>

````markdown
# Role & Objective
Act as a Senior Full-Stack Software Architect. Build a complete, clean, production-grade **Production Order Dashboard** for **SuDu AI** (an AI-driven ERP & MES platform for manufacturing operations), strictly fulfilling every functional, testing, scalability, bonus, and documentation requirement in the pre-task specification.

Prioritize **DRY**, **SOLID**, modular separation of concerns, strict input validation, accessible UI, automated tests, and thorough stakeholder-ready documentation.

---

## 1. Monorepo Directory Structure
Create the project using this exact structure:
```text
sudu-ai-production-dashboard/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment variables & constants
│   │   ├── db/              # SQLite connection, schema creation, indexes & seed data
│   │   ├── middleware/      # JWT auth guard, input validation, centralized error handler
│   │   ├── repositories/    # Data access layer (SQLite queries)
│   │   ├── services/        # Business logic (OrderService, PriorityScoringService, AuthService)
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── routes/          # Express route definitions (/api/auth, /api/orders, /api/health)
│   │   └── app.js           # Express app configuration (exported separately for Supertest)
│   ├── tests/
│   │   ├── orders.test.js   # Jest + Supertest API & validation tests
│   │   └── priority.test.js # Jest unit tests for AI Priority Scoring engine
│   ├── .env.example
│   ├── server.js            # Entry point listening on PORT
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoginPanel.vue      # Lightweight JWT login with 1-click Demo Manager fill
│   │   │   ├── OrderForm.vue       # Accessible form to create production orders
│   │   │   ├── OrderTable.vue      # Responsive, accessible table with status toggle & AI priority badge
│   │   │   └── PriorityBadge.vue   # Visual priority indicator + tooltip/reason
│   │   ├── services/
│   │   │   └── api.js              # Fetch/Axios client injecting Bearer JWT & handling errors
│   │   ├── stores/
│   │   │   ├── authStore.js        # Pinia store for JWT session state
│   │   │   └── orderStore.js       # Pinia store for orders, filters, pagination, loading & error states
│   │   ├── App.vue
│   │   └── main.js
│   ├── tests/
│   │   └── OrderTable.spec.js      # Vitest + @vue/test-utils component test
│   ├── .env.example
│   ├── vercel.json                 # SPA rewrite rule for Vercel deployment
│   └── package.json
└── README.md
```

---

## 2. Database Design (SQLite)
Use `better-sqlite3` (or `sqlite3` with Promise wrapper) for zero-configuration local execution and testing.
- **Table `orders`**:
  - `id` INTEGER PRIMARY KEY AUTOINCREMENT
  - `order_code` TEXT UNIQUE NOT NULL (formatted display ID such as `ORD-1001`, `ORD-1002` derived from `id` or generated cleanly)
  - `product_name` TEXT NOT NULL
  - `quantity` INTEGER NOT NULL CHECK(quantity > 0)
  - `status` TEXT NOT NULL DEFAULT `'Pending'` CHECK(status IN (`'Pending'`, `'In Progress'`, `'Completed'`))
  - `due_date` TEXT NOT NULL (ISO format `YYYY-MM-DD`)
  - `created_at` TEXT NOT NULL (ISO timestamp)
  - `updated_at` TEXT NOT NULL (ISO timestamp)
- **Scalability Indexes**:
  - Create indexes `idx_orders_status` on `orders(status)` and `idx_orders_due_date` on `orders(due_date)` to optimize high-volume filtering and sorting.
- **Seed Data**:
  - Automatically seed 6 realistic manufacturing production orders (spanning `'Pending'`, `'In Progress'`, and `'Completed'`, with varying quantities and due dates) if the table is empty on startup.
  - Also provide a standalone `backend/src/db/schema.sql` file documenting the DDL schema and seed statements for reviewers.

---

## 3. Backend Requirements (Node.js + Express)

### A. Authentication (Bonus Feature — JWT-Based)
- Implement `POST /api/auth/login`:
  - Accepts `{ email, password }`.
  - Support a built-in demo manufacturing manager account (`manager@sudu.ai` / `SuDuDemo2026!`) configurable via environment variables (`DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `JWT_SECRET`).
  - Returns HTTP `200` with `{ token, user: { email, name: "Floor Manager", role: "production_manager" } }`, or HTTP `401` on invalid credentials.
- Protect all `/api/orders` endpoints with a `verifyToken` JWT middleware (`Authorization: Bearer <token>`), returning HTTP `401` if missing or invalid.
- Provide a public `GET /api/health` endpoint returning `{ status: "ok" }` for deployment health checks.

### B. AI-Driven Priority Scoring Engine (Bonus Feature)
In `backend/src/services/priorityService.js`, implement a deterministic, explainable scoring engine (`calculatePriority(quantity, dueDate)`) that computes:
- `priorityScore` (integer `0–100`):
  - **Urgency component (up to 60 pts)**: Based on calendar days remaining from today until `dueDate` (overdue or due within 2 days = 55–60 pts; 3–7 days = 35–50 pts; 8–14 days = 20–34 pts; >14 days = 5–19 pts).
  - **Batch volume component (up to 40 pts)**: Scaled logarithmically/linearly from `quantity` (e.g., >=1000 units = 40 pts, 500–999 = 30 pts, 100–499 = 20 pts, <100 = 10 pts).
- `priorityLevel`: `'Critical'` (`>= 80`), `'High'` (`60–79`), `'Medium'` (`35–59`), `'Low'` (`< 35`).
- `priorityReason`: Concise human-readable explanation (e.g., `"Due in 2 days · High batch size (800 units)"`).
Attach `priorityScore`, `priorityLevel`, and `priorityReason` to every order object returned by the API.

### C. Required RESTful Endpoints
1. **`GET /api/orders`**
   - Supports optional query parameters `?status=Pending|In Progress|Completed`, `?page=1&limit=20` (defaulting to returning all or paginated list cleanly so both simple clients and large-dataset clients work seamlessly).
   - Returns HTTP `200` with `{ data: [...orders], meta: { total, page, limit } }`.
2. **`POST /api/orders`**
   - Request body: `{ productName, quantity, dueDate }`.
   - Validation rules:
     - `productName`: required non-empty trimmed string (max 120 chars).
     - `quantity`: required positive integer (`Number.isInteger(Number(quantity)) && Number(quantity) > 0`).
     - `dueDate`: required valid calendar date string in `YYYY-MM-DD` format (reject invalid dates like `2026-02-30`).
   - Returns HTTP `400` with `{ error: "Validation Error", details: [...] }` if validation fails.
   - Inserts record into SQLite and returns HTTP `201` with `{ data: createdOrder }`.
3. **`PATCH /api/orders/:id`**
   - Request body: `{ status }` (optional: if `status` is omitted, cycle `'Pending' -> 'In Progress' -> 'Completed' -> 'Pending'`).
   - Validation: `id` must be a valid positive integer; if provided, `status` must be one of `'Pending'`, `'In Progress'`, `'Completed'`. Return HTTP `400` if invalid.
   - Return HTTP `404` with `{ error: "Order not found" }` if `id` does not exist in DB.
   - Updates `status` and `updated_at`, returns HTTP `200` with `{ data: updatedOrder }`.

### D. Error Handling & Security Best Practices
- Configure `cors` via `CORS_ORIGIN` env var (allowing `*` or `http://localhost:5173` in dev).
- Centralized Express error middleware returning consistent JSON `{ error, message }` with proper HTTP status codes (`400`, `401`, `404`, `500`) without leaking stack traces in production.

---

## 4. Frontend Requirements (Vue 3 + Pinia)

### A. State Management (`Pinia`)
- **`authStore.js`**: Manages `token` (persisted in `localStorage`), `user`, `login()`, `loginAsDemo()`, and `logout()`.
- **`orderStore.js`**: Manages `orders`, `statusFilter`, `loading`, `submitting`, `error`, `fetchOrders()`, `createOrder(payload)`, and `advanceOrderStatus(order)`.

### B. Views & Components
1. **Authentication Flow (`LoginPanel.vue`)**:
   - When unauthenticated, show a clean, minimal login card with pre-populated demo credentials (`manager@sudu.ai` / `SuDuDemo2026!`) and a prominent **"One-Click Demo Manager Login"** button so evaluators can enter the dashboard immediately without friction.
   - When authenticated, display a top header bar with the SuDu AI Production Order Dashboard title, user badge, and Logout button.
2. **Summary KPI Strip**:
   - Compact cards showing Total Orders, Pending, In Progress, Completed, and High/Critical Priority count.
3. **Create Production Order Form (`OrderForm.vue`)**:
   - Fields:
     - `Product Name` (`<input type="text" required>`)
     - `Quantity` (`<input type="number" min="1" step="1" required>`)
     - `Due Date` (`<input type="date" required>`)
   - Client-side validation + clear inline error/success banner displaying backend validation messages.
   - Resets form upon successful creation.
4. **Production Orders List / Table (`OrderTable.vue`)**:
   - Status filter tabs/dropdown (`All`, `Pending`, `In Progress`, `Completed`) and sort toggle (by AI Priority Score vs. Due Date).
   - Required columns:
     1. **Order ID** (`order_code`, e.g., `ORD-1001`)
     2. **Product Name**
     3. **Quantity**
     4. **AI Priority** (`PriorityBadge.vue` showing `priorityScore` + `priorityLevel` + `priorityReason`)
     5. **Status** (color-coded accessible badge: Pending, In Progress, Completed)
     6. **Due Date**
     7. **Actions**: Clear button to update status (e.g., `"Start Production"` when `Pending`, `"Mark Completed"` when `In Progress`, `"Reopen"` when `Completed`) with loading state and optimistic/confirmed UI update.
5. **Responsiveness & Accessibility (A11y)**:
   - Responsive layout: clean table on desktop and horizontally scrollable / stacked card-friendly layout on mobile screens (`< 768px`).
   - Proper `<label for="...">` associations on every input, semantic landmarks (`<header>`, `<main>`, `<section>`, `<table>`, `<thead>`, `<tbody>`), visible `:focus-visible` outlines, `aria-live="polite"` region for status/error announcements, and descriptive `aria-label` attributes on every action button (e.g., `aria-label="Advance status for order ORD-1001"`).

---

## 5. Automated Testing Requirements
1. **Backend Tests (`Jest` + `Supertest`)**:
   - Configure `NODE_ENV=test` using an in-memory SQLite database (`:memory:`) so tests run fast, deterministically, and without polluting local files.
   - Write at least **5 comprehensive tests**:
     1. `POST /api/auth/login` returns a valid JWT for valid credentials and `401` for invalid credentials.
     2. Protected `/api/orders` endpoints reject unauthenticated requests with `401`.
     3. `POST /api/orders` creates a valid production order (`201`) and returns computed `priorityScore`.
     4. `POST /api/orders` rejects negative/zero quantity, missing product name, and invalid due dates with `400`.
     5. `PATCH /api/orders/:id` updates order status (`200`), rejects invalid status (`400`), and returns `404` for non-existent IDs.
2. **Frontend Test (`Vitest` + `@vue/test-utils`)**:
   - Write a component test (`OrderTable.spec.js`) verifying that `OrderTable` renders the required columns (`Order ID`, `Product Name`, `Quantity`, `Status`, `Due Date`), displays AI priority badges, and emits the status-update event when the action button is clicked.

---

## 6. Documentation Requirements (`README.md`)
Generate a comprehensive, executive-ready `README.md` containing ALL of the following sections in exact order:
1. **Project Overview & Live Demo** (with clear placeholders for Live Frontend URL, Live Backend API URL, and Demo Login Credentials `manager@sudu.ai` / `SuDuDemo2026!`).
2. **Setup & Local Execution Instructions** (step-by-step commands for cloning, backend setup, frontend setup, environment variables, and running backend + frontend test suites).
3. **Technical Choices & Open-Source Library Justifications** (explicitly justifying every major library/tool chosen: Vue 3 Composition API, Pinia, Node.js/Express, `better-sqlite3`, `jsonwebtoken`, Jest/Supertest, Vitest/Vue Test Utils, and trade-offs made for a 4–6 hour prototype).
4. **High-Level System Architecture** (include a clean **Mermaid** diagram illustrating Client -> JWT Auth & REST API -> Controller/Service/AI Priority Engine -> Repository -> SQLite, plus layered design rationale).
5. **Testing Strategy** (explaining unit tests, API integration tests, in-memory DB isolation, component tests, and future E2E/load testing plans).
6. **Scalability & Distributed Systems Roadmap** (detailed architectural plan for handling thousands/millions of orders in production: cursor/offset pagination, composite DB indexing, Redis read-through caching, stateless horizontal scaling behind a load balancer, migrating SQLite to PostgreSQL with read replicas, and decomposing Order Management, Inventory/WMS, and AI Scheduling into event-driven microservices using Kafka/RabbitMQ).
7. **Assumptions Made** (e.g., single-tenant factory floor model, ISO `YYYY-MM-DD` date handling, status lifecycle state machine, deterministic AI priority heuristic vs. LLM inference latency, and ephemeral disk re-seeding behavior on free-tier PaaS hosts like Render).
8. **Business Alignment: Automating 80% of Routine Operations (For Non-Technical Stakeholders)** (write **exactly ONE cohesive, jargon-free paragraph** tailored for executives and factory managers explaining how centralizing order creation, real-time status tracking, and automated AI priority triage replaces manual spreadsheets/verbal follow-ups and directly drives SuDu AI's goal of automating 80% of routine manufacturing operations).
9. **AI Usage Log** (create a clean, structured Markdown section titled `## AI Usage Log` with pre-formatted entries ready to record: **Tool Used**, **Exact Prompt Provided**, **Key AI Output Summary**, and **How Output Was Reviewed, Modified & Integrated**).

---

## Execution Instructions
Generate all files completely without truncation or placeholder `// TODO` comments. After creating the files, run both `backend` and `frontend` test suites to verify that all tests pass.
````

</details>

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

<details>
<summary>View full exact prompt</summary>

````markdown
# Task: Final PDF Compliance Audit, Complete Documentation, Smoke Test & Push to Public GitHub

Work inside `sudu-ai-production-dashboard/` and complete every remaining step required before final submission of the SuDu AI Full Stack Developer Pre-Task.

## Step 1 — Strict Compliance Audit (Read & Fix Any Gaps)
Inspect the codebase and `README.md` against these exact requirements; fix anything missing or containing template placeholders (`[TBD]`, `<...>`, `TODO`, etc.):
1. **Frontend (`frontend/`)**:
   - Confirm Vue 3 + Pinia (`authStore.js`, `orderStore.js`) are wired properly.
   - Confirm `OrderTable.vue` displays all 5 required columns (`Order ID`, `Product Name`, `Quantity`, `Status`, `Due Date`) plus the AI Priority badge and status-update button.
   - Confirm `OrderForm.vue` has `Product Name`, numeric `Quantity` (`min="1"`), and `<input type="date">` for `Due Date`, with inline validation error feedback.
   - Confirm responsive layout (mobile + desktop), `<label for="...">`, keyboard navigation / visible `:focus-visible`, and descriptive `aria-label` attributes on action buttons.
2. **Backend (`backend/`)**:
   - Confirm `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id` work properly, with positive integer `quantity`, valid calendar `YYYY-MM-DD` `dueDate`, proper HTTP status codes (`200`, `201`, `400`, `401`, `404`, `500`), and error JSON responses.
   - Confirm `backend/src/db/schema.sql` matches the actual SQLite schema and indexes created by `database.js`.
3. **Documentation (`README.md`)**:
   - Check every major dependency in `backend/package.json` and `frontend/package.json` is briefly justified in the Technical Choices / Open-Source Libraries section.
   - Confirm clear local setup/run/test instructions, Mermaid architecture diagram, testing strategy, assumptions (data format, user roles, status lifecycle, ephemeral disk note), and scalability/microservices roadmap (pagination, indexing, Redis caching, load balancing, separating Order Management into its own microservice, message queue).
   - Confirm the stakeholder alignment section targeting non-technical stakeholders is **exactly ONE cohesive, jargon-free paragraph** explaining how this feature supports SuDu AI's goal of automating **80% of routine operations**.
   - **Live Demo URL section**: Since the app has not been deployed yet, replace any empty URL placeholders with a clean, honest status line (e.g., `Live Deployment: Not yet deployed — full local setup instructions and deployment-ready Vercel configuration are included below`), and include brief optional steps for deploying `frontend/` to Vercel and `backend/` to Render.
4. **AI Usage Log (`## AI Usage Log` in `README.md`)**:
   - Replace ALL empty template placeholders with an accurate, honest log covering:
     - **Entry 1**: The initial full-stack scaffolding session — include the **exact prompt** used in this session (from our conversation context, with no fabricated text and no local machine paths/secrets), a thorough summary of the **relevant AI output** (exact files/modules created, architecture decisions, test suites), and a concise note on **how the output was reviewed/verified and any fixes made**.
     - **Entry 2**: This final audit, documentation cleanup, smoke test, and GitHub push session — record the exact prompt, relevant actions/output, and fixes applied.
   - Do not fabricate human manual edits that were not actually made; clearly state automated verification performed and leave a brief note if any manual browser review is pending.

## Step 2 — Repository Hygiene & Runtime Smoke Test
1. Create or update root `.gitignore` so it strictly ignores:
   - `node_modules/`, `dist/`, `coverage/`, `.env`, `.env.local`, `.env.*.local`
   - `*.db`, `*.sqlite`, `*.sqlite3`, `*.sqlite-shm`, `*.sqlite-wal`, `*.log`, `.DS_Store`, `Thumbs.db`
   - Keep `backend/.env.example` and `frontend/.env.example` tracked (ensure they contain NO real secrets, only example defaults).
2. Double-check no real credentials, API keys, or hardcoded absolute local paths exist in tracked files (the documented demo login `manager@sudu.ai` / `SuDuDemo2026!` is fine as a configurable env default).
3. Run a real **runtime smoke test** on the backend using a temporary test DB file (or delete any generated runtime DB file afterward):
   - Start the server briefly, verify `GET /api/health` returns `200`, `GET /api/orders` without JWT returns `401`, `POST /api/auth/login` returns a JWT, `GET /api/orders` with Bearer token returns seeded orders with `priorityScore`, `POST /api/orders` creates a record (`201`), and `PATCH /api/orders/:id` updates status (`200`).
   - Stop the background server cleanly and remove any temporary DB file generated during the smoke test.
4. Run final automated verification:
   - `backend/`: `npm test`
   - `frontend/`: `npm test` and `npm run build`
   - Ensure all tests and the production build pass with zero errors.

## Step 3 — Commit & Push to a Public GitHub Repository
1. Inside `sudu-ai-production-dashboard/`, inspect `git status`, `git remote -v`, and check whether `git` and GitHub CLI (`gh`) are installed and authenticated (`gh auth status`).
2. Initialize git with default branch `main` if not already initialized.
3. Stage all clean project files (`git add .`) and **inspect `git status` + `git diff --cached --stat`** to confirm ZERO `node_modules/`, `.env`, `dist/`, or `.sqlite`/`.db` files are staged.
4. Commit with message: `feat: complete SuDu AI Production Order Dashboard pre-task`.
5. Push to GitHub:
   - **If a remote `origin` already exists**: push `main` (`git push -u origin main`).
   - **Else if `gh` is authenticated**: create a **public** repository and push automatically:
     `gh repo create sudu-ai-production-dashboard --public --source=. --remote=origin --push`
   - **Else (`gh` is unavailable or not logged in)**: do NOT fail silently—stop cleanly after committing locally and print the exact commands I need to run after creating a blank public GitHub repo (or logging in via `gh auth login`).

## Step 4 — Final Output Report
Report clearly:
1. Summary of every gap found and fixed during Step 1.
2. Smoke test, backend test, frontend test, and build results.
3. Git status & tracked top-level files pushed (confirming no ignored files were committed).
4. The exact public GitHub repository URL (or the exact remaining push command if auth is needed).
5. Any single remaining action I need to do manually before submitting to `https://hr.sudu.ai/pretask-submission`.
````

</details>

- **Key AI Output Summary**:
  - Audited all frontend components (`OrderTable.vue`, `OrderForm.vue`, `LoginPanel.vue`, `PriorityBadge.vue`), Pinia stores, backend routes/validators, and `schema.sql` against `database.js`.
  - Updated `.gitignore` to strictly ignore `*.sqlite`, `*.sqlite3`, `*.sqlite-shm`, `*.sqlite-wal`, `.env.local`, `.env.*.local`, `*.log`, and `Thumbs.db`.
  - Updated `README.md` to remove placeholder live deployment URLs (replacing them with an accurate status note plus optional Render/Vercel deployment instructions), document `vite` and `@vitejs/plugin-vue` in the Technical Choices table, and record complete, factual AI Usage Log entries.
  - Executed a live HTTP smoke test against the Express server using a temporary SQLite database file (testing `/api/health`, unauthenticated `401`, `/api/auth/login`, `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id`), cleaned up the temporary DB file, re-ran Jest/Vitest/Vite build, and committed to `main`.
  - Aligned `backend/package.json` (`engines.node >= 22`) and `README.md` (Node `>= 22.x` prerequisites, Render Node `>= 22` note, and `idx_orders_status` / `idx_orders_due_date` Mermaid index names).
- **How Output Was Reviewed, Modified & Integrated**:
  - Verified zero hardcoded local machine paths or secrets in tracked files via repository-wide regex scan.
  - Confirmed all automated checks (backend Jest suite, frontend Vitest suite, Vite production build, and live backend HTTP smoke test) passed after edits, and verified `backend/package.json` syntax and `git diff` prior to pushing to `origin main`.
  - Conducted a read-only live QA audit across `localhost:4000` and `localhost:5173` (desktop `1440×900` and mobile `390×844` browser walkthrough verifying login, KPIs, sorting, filters, order lifecycle, reload persistence, accessibility, and zero console/CORS errors), then hardened `isPositiveInteger()` in `validationMiddleware.js`, added a production `JWT_SECRET` startup guard in `env.js`, and refined the Section 4 Mermaid auth route flow.
