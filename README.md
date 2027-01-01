# RoleReady

**RoleReady** is a full-stack Agentic AI technical interview preparation platform built with the **MERN stack**, **LangGraph.js**, and **Google Gemini API**. It replaces generic question banks with a coordinated 4-agent workflow that analyzes your resume against a target job description, generates calibrated role-adaptive interviews, coaches you interactively with live execution tracing, remembers weak topics across sessions, and produces an executive scorecard with a 7-day study plan.

---

## Key Differentiators

- **4-Agent LangGraph Orchestration:** Dedicated agents for Skill-Gap Analysis, ReAct Question Strategy, Socratic Coaching (`StateGraph` + conditional edges), and LLM-as-a-Judge Evaluation.
- **Role-Adaptive 10-Question Calibration:** Automatically detects `roleTrack` (Frontend, Backend, Full-Stack, Quant, Product Management, Data Science/ML, etc.), `experienceLevel`, and 3–4 authentic core pillars — enforcing strict progression (`Q1–Q3 Easy`, `Q4–Q7 Medium`, `Q8–Q10 Hard`) via Zod `.superRefine()`.
- **Anti Big-Brand Bias:** Calibrates question depth and final scoring strictly to the candidate's experience tier (`Fresher / Intern`, `0–2 yrs`, `2+ yrs`) instead of unfairly grading freshers against senior benchmarks for big-brand companies.
- **Dynamic Bounded Loops & Guardrails:** Easy questions cap follow-ups at `1`, Medium/Hard at `2`, backed by LangGraph `recursionLimit: 10`, `%PDF-` magic-byte checks, 15-page cap, token-budget trimming, transient `503` backoff retries, rate limiting, and server-bound `userId` isolation (IDOR prevention).
- **Real-Time SSE Trace Panel:** Streams LangGraph node execution (`coach` → `log_memory` → `advance_question`) live over HTTP `POST` Server-Sent Events using `fetch()` + `ReadableStream`.
- **Cross-Session MongoDB Memory Bank:** Persists weak, improving, and strong sub-topics in MongoDB so future mock sessions automatically revisit recurring gaps.
- **Executive Scorecard & Print/PDF Export:** Animated circular score ring, Technical Depth / Communication bars, Easy/Medium/Hard breakdown, Strengths & Areas to Improve, interactive 7-day checklist, and crisp `@media print` styling.

---

## Multi-Agent Architecture

```mermaid
flowchart TD
    UI["React + Vite + Tailwind Frontend"]
    API["Express 5 API (Rate Limits + Validation)"]
    PDF["PDF Ingestion (Multer RAM + %PDF- + Max 15 Pages)"]
    TG["Token Guardrail (estimateTokens + Trim/Slack Recycling)"]
    A1["Agent 1: Gap Analyst (Gemini, temp=0, Zod)"]
    A2["Agent 2: Question Strategist (ReAct Loop + Tavily + Memory Tool)"]
    LG["Agent 3: LangGraph StateGraph (Socratic Coach)"]
    MEM["logMemoryNode (MongoDB UserMemory Upsert)"]
    ADV["advanceQuestionNode (Bounded Loop Cap)"]
    A4["Agent 4: Evaluator (LLM-as-a-Judge + Transcript Guardrail)"]
    DB["MongoDB Atlas (Users, Sessions, Memory, SupportTickets)"]

    UI -->|"POST /api/sessions/upload"| API
    API --> PDF --> TG --> A1 --> DB
    UI -->|"POST /api/sessions/:id/generate-questions"| A2 --> DB
    UI <-->|"POST /api/sessions/:id/chat-stream (SSE)"| LG
    LG -->|"stuck or weakTopic"| MEM --> DB
    LG -->|"followUpCount >= cap or next_question"| ADV
    MEM -->|"stuck / next_question / cap"| ADV
    UI -->|"POST /api/sessions/:id/end"| A4 --> DB
    A4 -->|"Update mastery status"| DB
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons |
| **Backend** | Node.js (ESM), Express 5, Multer, `pdf-parse` v2, `express-rate-limit` |
| **Database** | MongoDB Atlas, Mongoose |
| **Agentic AI** | LangGraph.js (`StateGraph`), `@langchain/google-genai`, `@langchain/core`, Zod v4 |
| **Search Tool** | Tavily Search REST API (with automatic mock fallback) |
| **Streaming** | Server-Sent Events (SSE) via `streamMode: 'updates'` |

---

## Local Development Setup

### Prerequisites
- Node.js `>= 20.16` (tested on Node `24.15`)
- MongoDB Atlas connection string
- Google Gemini API key
- Optional: Tavily API key (falls back to mock interview trends if omitted)

### 1. Backend (`backend/`)

```bash
cd backend
npm install
```

Create `backend/.env` (never commit this file — it is ignored by `.gitignore`):

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/roleready?retryWrites=true&w=majority
GEMINI_API_KEY=your_gemini_api_key
TAVILY_API_KEY=your_tavily_api_key

# Optional overrides
GEMINI_MODEL=gemini-2.5-flash
CORS_ORIGIN=http://localhost:5173
MAX_INPUT_TOKENS=12000
MAX_TRANSCRIPT_TOKENS=14000
MAX_PDF_PAGES=15
LLM_TIMEOUT_MS=30000
```

Start the backend:

```bash
npm run dev
```

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. In local dev, Vite proxies `/api` requests automatically to `http://localhost:5000`.

---

## Key API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Live server, database, AI config, and agent status |
| `GET` | `/api/sessions` | Lightweight list of recent sessions (projected counts) |
| `GET` | `/api/sessions/:sessionId` | Full session details, questions, transcript, and report |
| `POST` | `/api/sessions/upload` | Upload PDF resume + JD + role → Gap Analysis |
| `POST` | `/api/sessions/:sessionId/generate-questions` | Run ReAct agent → 10 calibrated questions + rubrics |
| `POST` | `/api/sessions/:sessionId/chat` | Non-streaming LangGraph turn |
| `POST` | `/api/sessions/:sessionId/chat-stream` | Live SSE streaming turn (`status`, `final`, `error` events) |
| `POST` | `/api/sessions/:sessionId/end` | Evaluate transcript → save cached scorecard & update memory |
| `GET` | `/api/memory` | Filterable Memory Bank (`?status=weak\|improving\|strong`) |
| `POST` | `/api/support` | Save bug report / feedback ticket and return `ticketId` |

---

## Coach Evaluation Suite (`backend/evals/runEval.js`)

Run the standalone golden-dataset evaluation against `coachNode`:

```bash
cd backend
node evals/runEval.js
```

### Sample Baseline Output (`gemini-3.5-flash-lite`)

```text
+------+------------+---------+---------------+---------------+--------+----------+
| ID   | Difficulty | Type    | Expected      | Actual        | Status | Latency  |
+------+------------+---------+---------------+---------------+--------+----------+
| TC1  | easy       | strong  | next_question | next_question | PASS   | 1432ms   |
| TC2  | medium     | partial | follow_up     | follow_up     | PASS   | 1217ms   |
| TC3  | hard       | partial | follow_up     | follow_up     | PASS   | 4187ms   |
| TC4  | easy       | wrong   | stuck         | stuck         | PASS   | 4480ms   |
| TC5  | medium     | wrong   | stuck         | follow_up     | FAIL   | 1091ms   |
+------+------------+---------+---------------+---------------+--------+----------+

Decision Accuracy: 4/5 (80.0%)
```

> `TC5` intentionally surfaced a real prompt-calibration insight: on a Turn-1 JWT encryption misconception, the coach preferred giving a Socratic nudge (`follow_up`) before marking the candidate `stuck`.

---

## Deployment Checklist

### Frontend — Vercel
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Included in [`frontend/vercel.json`](frontend/vercel.json) so refreshing nested React Router URLs (`/dashboard`, `/interview/:id`, `/memory`, `/support`) never returns 404.
- **Environment Variable:**
  - `VITE_API_URL=https://<your-render-backend-service>.onrender.com`

### Backend — Render
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `MONGO_URI` (ensure MongoDB Atlas allows Render outbound IPs)
  - `GEMINI_API_KEY`
  - `GEMINI_MODEL` (recommended: `gemini-2.5-flash`)
  - `TAVILY_API_KEY` (optional)
  - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
