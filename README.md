# ELVYN (IntentFlow) — AI-Powered Workflow Management

ELVYN is a full-stack AI workflow management application built with **React + TypeScript + Tailwind CSS**, **Node.js + Express + TypeScript**, **PostgreSQL + Prisma**, and the **Google Gemini API**.

Users can sign up/sign in, create and manage multi-step workflows, generate structured workflows from a plain-English goal using Gemini, execute workflows against real input text, and inspect persisted run history.

---

## Tech Stack

- **Frontend (`client/`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router, Lucide Icons
- **Backend (`server/`):** Node.js, Express 5, TypeScript, Zod validation, JWT + bcrypt authentication, Helmet, CORS
- **Database:** PostgreSQL with Prisma ORM
- **AI:** Google Gemini API (`@google/genai`, default model `gemini-3.5-flash-lite`)

---

## Folder Structure

```text
Project-Elvyn/
├── client/                    # React + TypeScript frontend
│   ├── src/
│   │   ├── api/client.ts      # Fetch wrapper with auth token & error handling
│   │   ├── context/           # AuthContext (session, login, register, logout)
│   │   ├── components/        # Reusable UI (Navbar, WorkflowCard, Modals, Badges)
│   │   ├── pages/             # Login, Register, Dashboard, WorkflowDetail
│   │   └── types/workflow.ts  # Shared TypeScript interfaces
│   ├── vite.config.ts         # Dev proxy (/api → http://localhost:5000)
│   └── .env.example
├── server/                    # Node.js + Express + Prisma backend
│   ├── prisma/
│   │   ├── schema.prisma      # User, Workflow, WorkflowStep, WorkflowRun models
│   │   └── seed.ts            # Optional demo account & sample workflows
│   ├── src/
│   │   ├── config/env.ts      # Environment variable loading & checks
│   │   ├── lib/               # Prisma singleton & Gemini API service
│   │   ├── middleware/        # JWT auth middleware & global error handler
│   │   ├── validators/        # Zod schemas for auth, workflows, and AI
│   │   ├── controllers/       # Route business logic
│   │   ├── routes/            # Express route definitions
│   │   ├── app.ts             # Express app configuration
│   │   └── index.ts           # Server entrypoint
│   └── .env.example
└── README.md
```

---

## Database Schema

Defined in `server/prisma/schema.prisma`:

- **`User`** — `id`, `name`, `email` (unique), `passwordHash`, timestamps
- **`Workflow`** — `id`, `title`, `description`, `category`, `status` (`DRAFT` | `ACTIVE` | `PAUSED`), `userId` → `User`
- **`WorkflowStep`** — `id`, `order`, `title`, `instruction`, `workflowId` → `Workflow`
- **`WorkflowRun`** — `id`, `input`, `output`, `status` (`COMPLETED` | `FAILED`), `errorMessage`, `durationMs`, `workflowId` → `Workflow`

Cascade deletes ensure removing a workflow removes its steps and run history.

---

## Setup Instructions

### 1. Prerequisites

- Node.js `v20+` (developed on `v22.14.0`)
- A **PostgreSQL** database (local PostgreSQL, [Neon](https://neon.tech), or [Supabase](https://supabase.com))
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 2. Configure Backend Environment

```powershell
cd server
Copy-Item .env.example .env
```

Edit `server/.env` and set your values:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Express API port | `5000` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/elvyn?schema=public` |
| `JWT_SECRET` | Secret string for signing JWT tokens | `replace-with-a-long-random-secret` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `GEMINI_API_KEY` | Your Google Gemini API key | `AIza...` |
| `GEMINI_MODEL` | Gemini model name | `gemini-3.5-flash-lite` |

### 3. Install Dependencies & Sync Database

**Backend:**
```powershell
cd server
npm install
npx prisma generate
npx prisma db push
```

*(Optional — load demo account & 2 sample workflows:)*
```powershell
npm run prisma:seed
```
Demo login: `demo@elvyn.app` / `DemoPass123!`

**Frontend:**
```powershell
cd ../client
npm install
```

*(Optional — create `client/.env` only if your backend runs on a different URL than the Vite dev proxy.)*

### 4. Run Both Servers

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```powershell
cd server
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```powershell
cd client
npm run dev
```

Open `http://localhost:5173` in your browser. The navbar displays live **DB** and **AI** status indicators pulled from `GET /api/health`.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Server, PostgreSQL, and Gemini config status |
| `POST` | `/api/auth/register` | No | Create account and return JWT |
| `POST` | `/api/auth/login` | No | Sign in and return JWT |
| `GET` | `/api/auth/me` | Yes | Return current authenticated user |
| `GET` | `/api/workflows?status=&search=` | Yes | List user workflows with counts & filter/search |
| `POST` | `/api/workflows` | Yes | Create workflow with optional initial steps |
| `GET` | `/api/workflows/:id` | Yes | Fetch workflow with steps and run history |
| `PUT` | `/api/workflows/:id` | Yes | Update title, description, category, status |
| `DELETE` | `/api/workflows/:id` | Yes | Delete workflow (cascades steps & runs) |
| `POST` | `/api/workflows/:id/steps` | Yes | Add a step to a workflow |
| `PUT` | `/api/workflows/:id/steps/:stepId` | Yes | Edit a step |
| `DELETE` | `/api/workflows/:id/steps/:stepId` | Yes | Delete a step and re-index orders |
| `PUT` | `/api/workflows/:id/steps/reorder` | Yes | Persist reordered step sequence |
| `POST` | `/api/ai/generate-workflow` | Yes | Generate structured workflow draft via Gemini |
| `POST` | `/api/workflows/:id/run` | Yes | Execute workflow via Gemini & save run history |

---

## Production Build & Checks

```powershell
# Backend
cd server
npm run build
npm run prisma:validate

# Frontend
cd ../client
npm run build
npm run lint
```

---

## Security Notes

- Never commit `server/.env` or expose `GEMINI_API_KEY` to the frontend.
- All Gemini API calls happen strictly on the backend.
- Passwords are hashed with `bcryptjs`; protected routes require a valid JWT `Bearer` token and verify workflow ownership (`userId`).
- All request bodies are validated with Zod before hitting Prisma or Gemini.

