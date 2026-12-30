# Suraksha Shield — Insurance Policy Selection Optimizer (MERN)

**Suraksha Shield** is a full-stack, production-oriented insurance discovery, comparison, and recommendation platform built on the **MERN stack** (MongoDB, Express.js, React.js, Node.js). Its core recommendation engine uses a modular, Express-independent **Backtracking Algorithm** to filter, validate, explore, rank, and explain suitable **Health**, **Life**, and **Car** insurance policies.

> **Important Disclaimer:** Sample policy pricing, benefits, exclusions, and claim-settlement figures included in the demonstration dataset are **indicative only**. Recommendations do **not** represent guaranteed insurer quotations, underwriting acceptance, or policy issuance. Suraksha Shield is a discovery and advisory platform, not an issuing insurer.

---

## Table of Contents

1. [What We Used (Technology Stack)](#what-we-used-technology-stack)
2. [Project Architecture](#project-architecture)
3. [All Functionalities](#all-functionalities)
4. [How the Backtracking Engine Works](#how-the-backtracking-engine-works)
5. [Database Design (13 MongoDB Collections)](#database-design-13-mongodb-collections)
6. [REST API Reference (`/api/v1`)](#rest-api-reference-apiv1)
7. [Security Features](#security-features)
8. [How to Run Locally (Step-by-Step)](#how-to-run-locally-step-by-step)
9. [How to Use the Application](#how-to-use-the-application)
10. [Testing & Production Build](#testing--production-build)
11. [Free Deployment Guide (MongoDB Atlas + Render)](#free-deployment-guide-mongodb-atlas--render)
12. [MCP Server Integration](#mcp-server-integration)
13. [Environment Variables & Limitations](#environment-variables--limitations)

---

## What We Used (Technology Stack)

| Layer | Technologies Used | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 6, Bootstrap 5.3, React Router 7, Axios, Context API, Recharts | Responsive Customer & Admin portals, token refresh interceptor, comparison drawer, interactive analytics charts |
| **Backend** | Node.js (>=20), Express 5, Modular MVC + Service Architecture | RESTful `/api/v1` API, thin controllers, MCP-ready service boundaries |
| **Database** | MongoDB, Mongoose 9 | 13 indexed collections with schema validation, soft-archiving, and historical snapshots |
| **Auth & Security** | JWT (Access + Refresh Rotation), `bcryptjs`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, custom Express 5 `mongoSanitize` | Secure RBAC (`customer` / `admin`), reuse detection, NoSQL/XSS protection, audit logging |
| **Validation** | Zod | Strict request-body/param/query validation & mass-assignment prevention |
| **Core Algorithm** | Pure JavaScript Backtracking Module (`backend/src/algorithms/`) | Constraint validation, recursive backtracking (single & portfolio), separate scoring & explanations |
| **Files & Reports** | Multer, Pluggable Storage Adapter, PDFKit, custom RFC-4180 CSV parser/exporter | Secure policy document uploads, PDF reports, CSV bulk import & export |
| **Notifications** | In-app DB Notifications + Nodemailer (optional SMTP) | Policy/enquiry alerts respecting user preferences |
| **API Docs** | Swagger UI (`swagger-ui-express`) / OpenAPI 3.0.3 | Interactive API documentation at `/api/v1/docs` |
| **Testing** | Jest, Supertest | 6 test suites, **45 passing tests** (models, auth, RBAC, backtracking edge cases, PDF/CSV, chatbot) |
| **Deployment** | Render (`render.yaml` Blueprint), MongoDB Atlas (M0 free tier), GitHub | Free cloud hosting with SPA rewrites, reverse-proxy trust, and health checks |

---

## Project Architecture

```text
InsurancePolicyOptimzer/
├── backend/                     # Node.js + Express 5 REST API (/api/v1)
│   ├── src/
│   │   ├── algorithms/          # Pure, Express-independent recommendation engine
│   │   │   ├── backtracking.js          # Single-policy & portfolio backtracking + pruning
│   │   │   ├── constraintValidator.js   # Mandatory constraint checks & rejection reasons
│   │   │   ├── scoring.js               # Separate configurable weighted ranking (0–100)
│   │   │   └── recommendationExplainer.js
│   │   ├── config/              # env.js, db.js, constants.js, storage.js, openapi.js
│   │   ├── models/              # 13 Mongoose schemas with indexes & timestamps
│   │   ├── validators/          # Zod schemas for auth, policies, providers, admin, features
│   │   ├── services/            # Business logic (reusable by REST & MCP)
│   │   ├── controllers/         # Thin HTTP handlers
│   │   ├── routes/              # Modular /api/v1/* Express routers
│   │   ├── middleware/          # auth/RBAC, rateLimit, sanitize, validate, upload, errorHandler
│   │   └── utils/               # tokens, audit, logger, pdfGenerator, csvExport, mailer, regexEscape
│   ├── scripts/                 # Dry-run-first, non-destructive migration & seeding scripts
│   ├── tests/                   # Jest + Supertest suites (45 tests)
│   ├── server.js                # Entry point with graceful shutdown
│   ├── .env.example
│   └── package.json
├── frontend/                    # React 18 + Vite + Bootstrap 5 SPA
│   ├── public/_redirects        # Static-host SPA fallback rewrite
│   ├── src/
│   │   ├── components/          # CustomerLayout, AdminLayout, UiFeedback
│   │   ├── context/             # AuthContext, CompareContext
│   │   ├── routes/              # ProtectedRoute (role-based)
│   │   ├── services/            # Axios client (auto refresh-token retry) & API modules
│   │   ├── pages/
│   │   │   ├── auth/            # Login, Register
│   │   │   ├── customer/        # Home, Dashboard, Profile, Optimizer, Recommendations,
│   │   │   │                    # Policies, PolicyDetails, Compare, Favorites, History,
│   │   │   │                    # Notifications, Documents, Assistant, Enquiries
│   │   │   └── admin/           # AdminLogin, Dashboard, Analytics, Policies, PolicyForm,
│   │   │                        # Providers, Users, Enquiries, Reports, AuditLogs
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── mcp-server/                  # Phase 13 MCP tool registry calling authorized /api/v1 APIs
│   └── index.js
├── legacy/                      # Original EJS monolith safely archived for reference
├── render.yaml                  # Free-tier Render Blueprint (Backend + Frontend)
└── README.md
```

---

## All Functionalities

### Customer Portal
- **Authentication & Sessions:** Register (with privacy consent), login, JWT access tokens + rotating refresh tokens, logout, logout all devices, forgot/reset password, change password, view active sessions.
- **Customer Dashboard (`/dashboard`):** Summary cards for recommendation runs, saved policies, and saved comparisons with quick links to recent activity.
- **Profile & Consent (`/profile`):** Update contact details, notification preferences (in-app / email), sensitive-data consent, and password.
- **Dynamic Requirement Assessment (`/optimizer`):** Shows category-specific fields only for the selected insurance type:
  - **Health:** Age, family members, individual/family floater, optional consented pre-existing condition flag, desired benefits.
  - **Life:** Age, annual income, dependants, preferred duration, required cover.
  - **Car:** Vehicle make, model, manufacturing year, third-party/comprehensive cover preference, desired add-ons.
  - Toggle between **Single Best Policy** (default) and **Compatible Policy Combination (Portfolio)** backtracking modes.
- **Policy Discovery (`/policies`):** Browse active policies with search (name/provider), category filter, risk level filter, sorting (premium/coverage/name), and pagination.
- **Policy Details (`/policies/:id`):** Indicative premium, coverage, age bounds, duration, waiting period, deductible, benefits, exclusions, uploaded official documents, external insurer link, save to favourites, add to compare, and enquiry submission form.
- **Backtracking Recommendations (`/recommendations/:id`):** Ranked eligible matches with score breakdown, constraint check badges, algorithm execution telemetry (scanned, candidates, branches explored/pruned, ms), **exact rejection reasons** for disqualified policies, and **PDF report download**.
- **Side-by-Side Comparison (`/compare`):** Persistent floating drawer to select **2–4 policies**, difference highlighting toggle, benefits/exclusions/claim-settlement comparison, saved comparison history, and **PDF export**.
- **Saved Favourites (`/favorites`):** Bookmark policies, detect version/premium updates since saving, compare saved items, and export PDF.
- **History (`/history`):** Immutable snapshots of past recommendation runs and policy comparisons.
- **Documents (`/documents`):** Browse and download admin-uploaded brochures, terms, product info, and policy wordings.
- **Notifications (`/notifications`):** View in-app alerts, unread counter, mark single/all as read.
- **Grounded Assistant Chatbot (`/assistant`):** Answers strictly from verified stored policy records, benefits, exclusions, recommendation rejections, and standard glossary definitions (never invents terms or coverage guarantees).
- **Enquiries (`/enquiries`):** Submit policy interest with explicit follow-up consent and track status updates.

### Admin Governance Console (`/admin/*`)
- **Admin Login (`/admin/login`):** Dedicated role-verified login portal.
- **Overview Dashboard (`/admin/dashboard`):** Live counts for customers, active/inactive/archived policies, providers, recommendation searches (explicitly distinguished from purchases), saved policies, and category breakdown.
- **Analytics (`/admin/analytics`):** Interactive **Recharts** visualizations for premium distribution, searches by category, monthly user registrations, and common rejection reasons.
- **Policy Management (`/admin/policies`):** Create, edit, activate/deactivate, safely **archive** (soft-delete preserving historical references), manage versioning, pricing basis/quote source, and **bulk CSV import** (RFC-4180 parser with row-level Zod validation).
- **Benefits, Exclusions & Eligibility Rules:** Dedicated REST endpoints for policy sub-resources.
- **Provider Management (`/admin/providers`):** Create, verify, deactivate/reactivate insurers with active policy counts.
- **Customer & User Management (`/admin/users`):** List/search users, suspend or reactivate accounts (immediately revokes refresh tokens on suspension; blocks self-deactivation).
- **Enquiries Management (`/admin/enquiries`):** Review customer enquiries and update workflow status (triggers in-app notification to customer).
- **Reports & Broadcasts (`/admin/reports`):** Export Policy Catalogue (CSV/PDF), Providers (CSV), Customers (CSV), and Enquiries (CSV), plus broadcast in-app announcements.
- **Audit Logs (`/admin/audit-logs`):** Immutable log of auth events, policy/provider changes, document uploads, suspensions, and enquiry updates.

---

## How the Backtracking Engine Works

The engine lives in `backend/src/algorithms/` with **zero Express or MongoDB dependencies** so it is easy to test and reuse:

1. **Validate Requirements** (`constraintValidator.js`): Ensures budget, coverage, and age bounds are valid.
2. **Deduplicate & Pre-Filter** (`backtracking.js`): Removes duplicate policies and checks mandatory constraints (*status = active, within validity dates, matching category, budget, minimum/maximum coverage, age eligibility*). Rejected policies are stored with exact reasons.
3. **Recursive Backtracking Search**:
   - **Single Mode (default):** Recursively explores eligible candidates to build the complete matching set.
   - **Portfolio Mode:** Recursively searches compatible policy combinations up to aggregate budget and maximum portfolio size using **suffix-coverage branch-and-bound pruning**.
   - **Safety Guards:** Candidate count cap, recursion depth cap, deterministic sorting, and `250ms` execution-time safeguard.
4. **Separate Scoring Stage** (`scoring.js`): Ranks valid results on a `0–100` scale using configurable illustrative weights (not actuarial standards):
   - Coverage suitability: **35%**
   - Premium affordability: **30%**
   - Benefits suitability: **20%**
   - Customer preferences (provider & risk): **15%**
5. **Explainability** (`recommendationExplainer.js`): Attaches per-constraint pass/fail checks, summary text, and exact rejection explanations.

---

## Database Design (13 MongoDB Collections)

| Collection | Purpose |
| :--- | :--- |
| `users` | Customers & admins, bcrypt hashes, rotating `refreshTokens`, reset tokens, notification prefs, consent flags |
| `providers` | Insurance companies, verification badge, website, contact info, claim-settlement metadata |
| `policies` | Plans with premium, coverage, risk level, age bounds, duration, waiting period, deductible, validity dates, `status`, `pricingBasis`, `quoteSource`, `documents`, `version` |
| `policyBenefits` | Structured benefits linked to `policyId` |
| `policyExclusions` | Structured exclusions & severity linked to `policyId` |
| `eligibilityRules` | Configurable age/income/vehicle/pre-existing rules per policy |
| `userRequirements` | Saved customer requirement assessment snapshots |
| `recommendations` | Historical backtracking outputs, score breakdowns, rejection reasons, algorithm telemetry |
| `savedPolicies` | User favourites with saved price/version snapshot for change alerts |
| `comparisons` | Saved 2–4 policy comparison snapshots |
| `notifications` | In-app/email alert records with read status |
| `auditLogs` | Immutable actor/action/entity audit trail |
| `enquiries` | Customer follow-up enquiries, consent timestamps, supporting documents, status history |

Key indexes exist on `users.email`, `policies.{type, status, premium, coverage, providerId, riskLevel, validityEnd}`, `savedPolicies.{userId, policyId}`, `recommendations.{userId, createdAt}`, and `auditLogs.createdAt`.

---

## REST API Reference (`/api/v1`)

Interactive Swagger UI is served at **`http://localhost:5000/api/v1/docs`** (raw JSON at `/api/v1/docs.json`).

| Module | Endpoints |
| :--- | :--- |
| **System** | `GET /`, `GET /api/v1/health`, `GET /api/v1/docs` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/admin/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/logout-all`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`, `GET /auth/sessions` |
| **Users** | `GET /users/profile`, `PUT /users/profile`, `PATCH /users/password`, `GET /users/history` |
| **Providers** | `GET /providers`, `GET /providers/:id`, `POST /providers`, `PUT /providers/:id`, `DELETE /providers/:id` |
| **Policies** | `GET /policies`, `GET /policies/search`, `GET /policies/filters`, `GET /policies/:id`, `POST /policies`, `PUT /policies/:id`, `PATCH /policies/:id/status`, `DELETE /policies/:id`, `POST /policies/import-csv`, plus `/:id/benefits`, `/:id/exclusions`, `/:id/eligibility` |
| **Recommendations** | `POST /recommendations`, `GET /recommendations/history`, `GET /recommendations/:id`, `GET /recommendations/:id/pdf`, `DELETE /recommendations/:id` |
| **Comparisons** | `POST /comparisons`, `GET /comparisons/history`, `GET /comparisons/:id`, `GET /comparisons/:id/pdf` |
| **Saved Policies** | `GET /saved-policies`, `POST /saved-policies`, `DELETE /saved-policies/:id`, `GET /saved-policies/pdf` |
| **Documents** | `GET /documents`, `POST /documents/policies/:id`, `GET /documents/policies/:id/:itemId/download` |
| **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| **Enquiries** | `GET /enquiries`, `POST /enquiries`, `POST /enquiries/:id/documents`, `PATCH /enquiries/:id/status` |
| **Chatbot** | `POST /chatbot/ask` |
| **Admin** | `GET /admin/dashboard`, `GET /admin/analytics`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/reports?type=...&format=...`, `POST /admin/notifications/broadcast`, `GET /admin/audit-logs` |

---

## Security Features

- **JWT + Rotating Refresh Tokens** with SHA-256 hashed storage and **reuse detection** (compromised token reuse revokes all active sessions).
- **Password Hashing:** `bcryptjs` with 12 salt rounds; password/token fields excluded by default (`select: false` & `toJSON` transform).
- **Backend RBAC:** Every protected & admin route enforces `authenticate` + `authorize('admin')`.
- **Input & Injection Protection:** Zod validation strips unknown fields (no mass assignment), recursive Express 5-safe `mongoSanitize`, escaped `$regex` queries, and strict ObjectId validation.
- **HTTP & Upload Hardening:** `helmet`, strict normalized `CORS`, `trust proxy` support, API & auth rate limiting, Multer MIME-type & 10 MB size allowlist, path-traversal guards in `storage.js`, and immutable `auditLogs`.

---

## How to Run Locally (Step-by-Step)

### Prerequisites
- **Node.js** `v20+` (developed & tested on `v22.17.0`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/policiesDB`) or a MongoDB Atlas URI

### 1. Install Dependencies
```powershell
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and set strong random secrets (32+ chars each, different values):
```powershell
# Generate random secrets in PowerShell:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Optionally set `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api/v1`).

### 3. Safe Database Migration & Reference Seeding (Non-Destructive)
```powershell
# Always preview first (read-only):
npm run migrate:dry-run --prefix backend
npm run seed:dry-run --prefix backend

# Apply idempotent updates without deleting existing records:
npm run migrate:apply --prefix backend
npm run seed:apply --prefix backend
```
*(If starting on a fresh empty database and you need an initial admin user, temporarily set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `backend/.env` before running `seed:apply`.)*

### 4. Start Both Servers (Two Terminals)
```powershell
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — React Frontend (http://localhost:5173)
cd frontend
npm run dev
```
- **Web App:** `http://localhost:5173`
- **Health Check:** `http://localhost:5000/api/v1/health`
- **Swagger Docs:** `http://localhost:5000/api/v1/docs`

---

## How to Use the Application

1. **Register / Sign In** at `/register` or `/login` (with privacy notice acceptance).
2. **Browse Policies** at `/policies` — search, filter by category/risk, sort, save favourites, or click **Compare** on 2–4 plans.
3. **Run the Optimizer** at `/optimizer` — choose Health, Life, or Car, fill in budget/coverage/age and category-specific details, pick **Single Best Policy** or **Portfolio Combination**, and click **Generate Recommendations**.
4. **Inspect Explanations** on `/recommendations/:id` — review match scores, constraint badges, algorithm telemetry, and **Rejected Candidates** reasons, then click **Download PDF Report**.
5. **Compare & Export** at `/compare` — toggle **Highlight differences**, save comparison snapshots, and download the comparison PDF.
6. **Ask the Assistant** at `/assistant` — ask about waiting periods, deductibles, cover differences, or rejection reasons.
7. **Submit Enquiries** from any policy detail page (`/policies/:id`) and track updates at `/enquiries` and `/notifications`.
8. **Admin Governance** at `/admin/login` — manage policies/providers/users/enquiries, import CSV policies, view **Recharts** analytics, export CSV/PDF reports, broadcast announcements, and inspect audit logs.

---

## Testing & Production Build

```powershell
# Run all 6 Jest + Supertest suites (45 tests including 15 backtracking edge cases)
npm test --prefix backend

# Build React production bundle
npm run build --prefix frontend
```

---

## Free Deployment Guide (MongoDB Atlas + Render)

This repository includes a ready-to-use **`render.yaml`** Blueprint and **`frontend/public/_redirects`** SPA rewrite rule.

1. **Create a Free MongoDB Atlas M0 Cluster:**
   - Create a DB user, allowlist `0.0.0.0/0` under Network Access, and copy the `mongodb+srv://.../policiesDB` connection string.
   - *(Optional)* Copy local data to Atlas using `mongodump` / `mongorestore`.
2. **Deploy via Render Blueprint:**
   - Open [Render Dashboard](https://dashboard.render.com/) → **New** → **Blueprint** → select `Prathamesh-Ranmale/suraksha-shield`.
   - Render detects `render.yaml` and creates `suraksha-shield-backend` and `suraksha-shield-frontend`.
   - Supply:
     - `MONGO_URI`: your Atlas URI
     - `CLIENT_ORIGIN`: your deployed frontend URL (no trailing `/`)
     - `VITE_API_BASE_URL`: your deployed backend URL + `/api/v1`
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are auto-generated securely.
3. Verify `https://<backend>.onrender.com/api/v1/health` returns `"status": "ok"` and `"database": { "connected": true }`.

---

## MCP Server Integration

`mcp-server/index.js` provides a thin tool registry adapter exposing 12 authorized customer/admin tools (`search_policies`, `get_policy_details`, `compare_policies`, `recommend_policies`, `get_recommendation_history`, `get_saved_policies`, `get_provider_details`, `get_policy_documents`, `create_policy`, `update_policy`, `deactivate_policy`, `get_recommendation_analytics`). Each tool calls `/api/v1` with the caller's JWT token rather than accessing MongoDB directly.

---

## Environment Variables & Limitations

### Key Backend Variables (`backend/.env.example`)
`NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `STORAGE_DRIVER`, `UPLOAD_DIR`, `LOG_LEVEL`, optional `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS`/`EMAIL_FROM`, optional `BOOTSTRAP_ADMIN_EMAIL`/`BOOTSTRAP_ADMIN_PASSWORD`.

### Honest Production Notes
- **Demo Pricing:** Seeded policy premiums and benefits are marked `indicative_sample` and are **not** live insurer quotes.
- **Email Delivery:** `mailer.js` does not fake email sending; emails are skipped cleanly until real SMTP credentials are configured.
- **File Storage on Free Hosting:** Render's free tier uses an ephemeral disk, so local `uploads/` files reset on redeploy. Plug in an S3/R2/Cloudinary adapter in `backend/src/config/storage.js` for persistent production documents.
- **Cold Starts:** Render Free Web Services sleep after ~15 minutes of inactivity (~30–60s first wake-up).
