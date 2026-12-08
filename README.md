# Qubenix AI — Intern Management System (IMS)

> **Automate. Integrate. Elevate.**  
> A production-ready full-stack Intern Management System built for **Qubenix AI Pvt. Ltd.**, enabling administrators to manage intern cohorts, assign prioritized deliverables, monitor task pipelines, and conduct async or live-meeting submission reviews.

---

## Live Deployment

- **Frontend (Vercel):** https://qubenixai-client.vercel.app
- **Backend API Health (Render):** https://qubenix-ims-api.onrender.com/api/health
- **GitHub Repository:** https://github.com/SaviturChauhan/QubenixAi
- **Demo Video Walkthrough:** *(add Loom/YouTube link before final submission)*

---

## Demo Credentials

After configuring `SEED_ADMIN_PASSWORD` and `SEED_INTERN_PASSWORD` in `server/.env` and running `npm run seed` in `server/`, evaluate both portals on `/login` (configure matching `VITE_DEMO_*` variables in `client/.env` or Vercel environment settings to enable 1-click quick-fill):

| Role | Default Email | Password Source | Portal Route |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@qubenixai.com` | `SEED_ADMIN_PASSWORD` in `.env` | `/admin/dashboard` |
| **Intern** | `intern@qubenixai.com` | `SEED_INTERN_PASSWORD` in `.env` | `/intern/dashboard` |

---

## Tech Stack

- **Frontend (`client/`):** React 18 (Vite), Tailwind CSS v3, React Router DOM v7, Axios (JWT request & 401 auto-logout interceptors), `lucide-react`, `recharts`, `react-hot-toast`.
- **Backend (`server/`):** Node.js, Express.js, MongoDB + Mongoose ODM, JWT (`jsonwebtoken`), `bcryptjs` (10 salt rounds), `zod` request validation, `helmet`, `cors`, `morgan`, `dotenv`.

---

## Folder Structure

```text
internsubmission/
├── client/                         # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/client.js           # Axios instance, JWT & 401 interceptors, cold-start errors
│   │   ├── components/
│   │   │   ├── layout/             # AppShell (Cmd+K trigger, sidebar, drawer), ProtectedRoute
│   │   │   ├── modals/             # CommandPalette, TaskDetailDrawer, MeetingReviewModal, SubmissionReviewModal
│   │   │   └── ui/                 # Button, Badge, StatCard, Select, DeliverableLinkChip, Modal, Drawer, Skeleton
│   │   ├── context/AuthContext.jsx # Session hydration, profile sync & auth actions
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx       # Restrained minimal light-mode sign-in + evaluator quick fill
│   │   │   ├── admin/              # AdminDashboard, InternsPage, TasksPage (Table + DnD Kanban), SubmissionsPage
│   │   │   └── intern/             # InternDashboard, InternSubmissionsPage, InternProfilePage
│   │   └── utils/formatters.js     # Local calendar deadline math, CSV exporter, relative time
│   ├── vercel.json                 # SPA rewrite rule for Vercel
│   └── .env.example
├── server/                         # Node.js + Express + MongoDB REST API
│   ├── src/
│   │   ├── config/db.js            # Mongoose connection helper
│   │   ├── controllers/            # auth, dashboard, intern, task controllers
│   │   ├── middleware/             # JWT protect/authorize, Zod validate, errorHandler
│   │   ├── models/                 # User, Intern, Task (submissionHistory + activityLog)
│   │   ├── routes/                 # /api/v1/{auth,dashboard,interns,tasks}
│   │   ├── validators/schemas.js   # Zod validation schemas
│   │   ├── app.js                  # Express middleware, CORS, /api/health, routes
│   │   ├── index.js                # Server entry point
│   │   └── seed.js                 # Idempotent database seeder with relative dates
│   └── .env.example
└── README.md
```

---

## Architecture & Key Design Decisions

1. **Role-Based Access Control (RBAC) & Scoped Queries:**
   - Every protected route validates JWT signatures via `protect`, while administrative endpoints enforce `authorize("admin")`.
   - `GET /api/v1/tasks` automatically scopes records to `req.user.internProfile` when requested by an intern, and interns cannot directly set a task to `Completed` without admin review or meeting sign-off.
2. **Decoupled Task Lifecycle vs. Submission Review State:**
   - Task execution status (`Pending`, `In Progress`, `Completed`) is tracked independently from submission review status (`Not Submitted`, `Pending Review`, `Approved`, `Changes Requested`).
   - Requesting changes requires fresh, non-empty feedback and moves the task back to `In Progress`; approving (async or in-meeting) promotes the task to `Completed`.
3. **Submission Versioning & Activity Timeline:**
   - Resubmitting work archives the previous deliverable into `Task.submissionHistory` (`v1`, `v2`, ...) so prior feedback and links are preserved.
   - Every task maintains a chronological `Task.activityLog` recording creation, status transitions, submissions, and review decisions.
4. **Live Meeting Review Mode:**
   - Dedicated 2-column screen-share mode (`MeetingReviewModal`) with deliverable chips, interactive live verification checklist, and one-click `Sign Off & Mark Completed (In Meeting)` or `Log Action Items`.
5. **Productivity & Ergonomics:**
   - Global `Cmd+K` / `Ctrl+K` Command Palette for instant view jumps, quick creation, and live task/intern lookup.
   - True HTML5 Drag-and-Drop Kanban board with optimistic updates and rollback on error, RFC-4180 CSV export for Interns and Tasks, and a 3-view Intern Portal (`My Tasks`, `My Submissions`, `Profile & Security`).

---

## REST API Reference (`/api/v1`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check returning `{ status: "ok", db, uptime }` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate Admin or Intern and issue JWT |
| `GET` | `/api/v1/auth/me` | Protected | Fetch authenticated user & linked intern profile |
| `PATCH` | `/api/v1/auth/profile` | Protected | Update intern phone, GitHub username, skills, and bio |
| `PATCH` | `/api/v1/auth/password` | Protected | Verify current password and update passphrase |
| `POST` | `/api/v1/auth/logout` | Protected | Cleanly terminate client session |
| `GET` | `/api/v1/dashboard/stats` | Admin | KPI totals, chart aggregations, pending reviews, upcoming deadlines |
| `GET` | `/api/v1/interns` | Admin | List/filter interns with assigned & completed task counts |
| `GET` | `/api/v1/interns/:id` | Admin | Fetch single intern profile and assigned tasks |
| `POST` | `/api/v1/interns` | Admin | Onboard intern & provision login credentials |
| `PUT` | `/api/v1/interns/:id` | Admin | Update intern details & sync linked User |
| `DELETE` | `/api/v1/interns/:id` | Admin | Delete intern, linked User, and assigned tasks |
| `GET` | `/api/v1/tasks` | Protected | List/filter all tasks (Admin) or own tasks (Intern) |
| `GET` | `/api/v1/tasks/:id` | Protected | Fetch single task with activity log & version history |
| `POST` | `/api/v1/tasks` | Admin | Create & assign a new task |
| `PUT` | `/api/v1/tasks/:id` | Admin | Update task or mark reviewed in meeting |
| `DELETE` | `/api/v1/tasks/:id` | Admin | Delete a task |
| `PATCH` | `/api/v1/tasks/:id/status` | Protected | Move task status (Intern: Pending/In Progress; Admin: any) |
| `POST` | `/api/v1/tasks/:id/submit` | Intern | Submit/resubmit work (archives prior version into `submissionHistory`) |
| `PATCH` | `/api/v1/tasks/:id/review` | Admin | Approve, request changes (requires updated feedback), or sign off in meeting |

---

## Local Setup & Running

### Prerequisites
- Node.js v20+ and npm
- MongoDB (local `mongod` or MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd server
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, SEED_ADMIN_PASSWORD, and SEED_INTERN_PASSWORD
# Note: Wrap values containing `#` in double quotes so dotenv does not treat `#` as a comment
npm install
npm run seed
npm run dev
```
The API server starts at `http://localhost:5001` (health check: `http://localhost:5001/api/health`).

### 2. Frontend Setup
```bash
cd client
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5001/api/v1
npm install
npm run dev
```
The Vite dev server starts at `http://localhost:5173`.

---

## Deployment Guide (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas:** Create a cluster, allow network access, and copy your `mongodb+srv://...` connection string.
2. **Backend on Render:**
   - Blueprint ready via `render.yaml` (or Web Service with Root Directory `server`, Build `npm install`, Start `npm start`, Health Check `/api/health`).
   - Env Vars: `MONGO_URI` (include `/qubenix_ims` before `?`), `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://qubenixai-client.vercel.app`, `NODE_ENV=production`.
   - Run `npm run seed` once against your Atlas URI to populate demo data.
3. **Frontend on Vercel:**
   - Root Directory: `client`
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Env Var: `VITE_API_URL=https://qubenix-ims-api.onrender.com/api/v1` (plus optional `VITE_DEMO_*` vars as `Config` type for 1-click evaluator quick-fill).
   - SPA routing is configured via `client/vercel.json`.
