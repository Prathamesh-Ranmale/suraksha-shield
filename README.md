# Suraksha Shield — Insurance Policy Selection Optimizer (MERN)

A production-oriented insurance discovery, comparison, and recommendation platform built on the **MERN stack** with a modular **Backtracking Algorithm** as its core recommendation engine.

> **Important Disclaimer:** Sample policy pricing, benefits, and claim-settlement records in this demonstration dataset are **indicative only**. Recommendations do not constitute real-time insurer quotations, underwriting approval, or policy issuance.

## Architecture

```text
InsurancePolicyOptimzer/
├── backend/          # Node.js, Express 5, Mongoose 9, JWT+RBAC, Zod, PDFKit, Multer, Nodemailer, Swagger
│   ├── src/
│   │   ├── algorithms/   # Express-independent backtracking, constraintValidator, scoring, explainer
│   │   ├── config/       # env, db, constants, pluggable storage adapter, OpenAPI 3.0 spec
│   │   ├── models/       # All 13 Mongoose collections with indexes & validation
│   │   ├── validators/   # Zod request validation schemas
│   │   ├── services/     # Business logic (MCP-ready boundaries)
│   │   ├── controllers/  # Thin HTTP handlers
│   │   ├── routes/       # /api/v1/* modular routers
│   │   ├── middleware/   # auth/RBAC, rate limiting, NoSQL sanitizer, validate, upload, errorHandler
│   │   └── utils/        # tokens, audit, logger, PDF/CSV exporters, SMTP mailer, regexEscape
│   ├── scripts/          # Safe, idempotent, dry-run-first migration & seeding scripts
│   └── tests/            # Jest + Supertest unit, algorithm (14 cases), security & API tests
├── frontend/         # React 18, Vite, Bootstrap 5, React Router, Axios (refresh interceptor), Recharts
├── mcp-server/       # Phase 13 MCP tool registry adapter calling authorized /api/v1 services
└── legacy/           # Original EJS monolith preserved safely for reference
```

## Quick Start (Local Development)

### 1. Backend API
```powershell
cd backend
npm install
# backend/.env is generated locally (see .env.example)
npm run dev
```
- Health Check: `http://localhost:5000/api/v1/health`
- Swagger UI: `http://localhost:5000/api/v1/docs`

### 2. Frontend SPA
```powershell
cd frontend
npm install
npm run dev
```
- Open `http://localhost:5173`

### 3. Safe Database Migration & Seeding (Non-Destructive)
```powershell
# Always preview with dry-run first:
npm run migrate:dry-run --prefix backend
npm run seed:dry-run --prefix backend

# Apply idempotent updates without deleting existing records:
npm run migrate:apply --prefix backend
npm run seed:apply --prefix backend
```

## Running Tests & Build
```powershell
npm test --prefix backend       # Jest + Supertest suite
npm run build --prefix frontend # Vite production build
```

## Backtracking Recommendation Engine
Located in `backend/src/algorithms/` with zero Express/MongoDB coupling:
- `constraintValidator.js`: validates status, validity dates, category, budget, coverage, age eligibility, risk preference, provider preference, and desired benefits.
- `backtracking.js`: recursive backtracking supporting **single-policy** (default) and **compatible portfolio combination** modes with suffix-coverage pruning, candidate limits, deduplication, and time budget safeguards.
- `scoring.js`: strictly separate configurable multi-factor ranking (default illustrative weights: Coverage 35%, Affordability 30%, Benefits 20%, Preferences 15%).
- `recommendationExplainer.js`: generates selection summaries and exact rejection reasons directly from validation checks.

## Deployment Checklist
- **Frontend:** Vercel (`VITE_API_BASE_URL` pointing to deployed backend `/api/v1`).
- **Backend:** Render / AWS (`NODE_ENV=production`, strong `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`, `CLIENT_ORIGIN`, `MONGO_URI`, optional SMTP & object storage adapter).
- **Database:** MongoDB Atlas with automated backups and IP allowlisting.
- **Security:** `helmet`, CORS, `mongoSanitize`, Zod validation, bcrypt (12 rounds), refresh-token rotation with reuse detection, auth rate limiting, and immutable audit logs.
