# RoleReady

**RoleReady** is a full-stack Agentic AI technical interview preparation platform built with the **MERN stack**, **LangGraph.js**, and **Google Gemini API**. It replaces generic question banks with a coordinated 4-agent workflow that analyzes your resume against a target job description, generates calibrated role-adaptive interviews, coaches you interactively with live execution tracing, remembers weak topics across sessions, and produces an executive scorecard with a 7-day study plan.

---

## Key Differentiators

- **4-Agent LangGraph Orchestration:** Dedicated agents for Skill-Gap Analysis, ReAct Question Strategy, Socratic Coaching (`StateGraph` + conditional edges), and LLM-as-a-Judge Evaluation.
- **Role-Adaptive 10-Question Calibration:** Automatically detects `roleTrack` (Frontend, Backend, Full-Stack, Quant, Product Management, Data Science/ML, etc.), `experienceLevel`, and 3–4 authentic core pillars — enforcing strict progression (`Q1–Q3 Easy`, `Q4–Q7 Medium`, `Q8–Q10 Hard`) via Zod `.superRefine()`.
- **Anti Big-Brand Bias:** Calibrates question depth and final scoring strictly to the candidate's experience tier (`Fresher / Intern`, `0–2 yrs`, `2+ yrs`) instead of unfairly grading freshers against senior benchmarks for big-brand companies.
- **Dynamic Bounded Loops & Guardrails:** Easy questions allow `1` follow-up, Medium `2`, and Hard `3` (with mandatory Turn-1 follow-up and per-question scoped history), backed by explicit `shouldAdvance` routing, LangGraph `recursionLimit: 10`, `%PDF-` magic-byte checks, 15-page cap, token-budget trimming, transient `503` backoff retries, rate limiting, and server-bound `userId` isolation (IDOR prevention).
- **Real-Time SSE Trace Panel:** Streams LangGraph node execution (`coach` → `log_memory` → `advance_question`) live over HTTP `POST` Server-Sent Events using `fetch()` + `ReadableStream`.
- **Cross-Session MongoDB Memory Bank:** Persists weak, improving, and strong sub-topics in MongoDB so future mock sessions automatically revisit recurring gaps.
- **Executive Scorecard & Print/PDF Export:** Animated circular score ring, Technical Depth / Communication bars, Easy/Medium/Hard breakdown, Strengths & Areas to Improve, interactive 7-day checklist, and crisp `@media print` styling.

---

## Multi-Agent Architecture

```mermaid
flowchart TD
    subgraph CLIENT["Client Layer (React 19 + Vite + Tailwind)"]
        UI_SETUP["Setup UI (/interview/new)"]
        UI_CHAT["Live Interview Room (/interview/:id)"]
        UI_REPORT["Scorecard UI (/interview/:id/report)"]
        UI_DASH["Dashboard & Memory Bank (/dashboard, /memory)"]
        SSE_CLIENT["SSE Stream Reader (fetch POST + ReadableStream)"]
    end

    subgraph GATEWAY["API Gateway & Cross-Cutting Guardrails (Express 5)"]
        RL_UP["uploadRateLimiter (20 / 15m)"]
        RL_AI["aiActionRateLimiter (30 / 15m)"]
        RES["llmResilience (Timeout + 503/429 Backoff + Sanitized Errors)"]
        USER["Workspace User Resolver (defaultUser.js / Future JWT req.user.id)"]
    end

    subgraph S1["Stage 1: Ingestion & Agent 1 (Gap Analyst)"]
        PDF["Multer RAM (5MB) + %PDF- Magic Bytes + pdf-parse v2 (Max 15 Pages)"]
        TG1["tokenGuard (estimateTokens + 60/40 Split + Slack Recycling)"]
        A1["gapAnalysisAgent (Gemini, temp=0, Zod, 1 Retry)"]
        A1_OUT["Output: roleTrack, experienceLevel, corePillars, skillGap"]
    end

    subgraph S2["Stage 2: Agent 2 (Question Strategist - 2-Phase ReAct)"]
        A2_REACT["Phase 1: ReAct Loop (bindTools, temp=0.5, Max 4 Steps)"]
        T_WEB["webSearchTool (Tavily API, 10s Timeout + Mock Fallback)"]
        T_MEM["createUserMemoryTool(userId) (IDOR-Safe Weak-Topic Lookup)"]
        A2_FMT["Phase 2: Formatter (withStructuredOutput, temp=0.3, 1 Retry)"]
        A2_OUT["10 Calibrated Questions (Q1-Q3 Easy, Q4-Q7 Med, Q8-Q10 Hard) + Rubrics"]
    end

    subgraph S3["Stage 3: Agent 3 (LangGraph StateGraph - Live Coach)"]
        SCOPED["Filter transcript by active questionIndex (No Q1->Q2 Leak)"]
        LG_START(("START"))
        COACH["coachNode (temp=0.4, Turn-1 Follow-Up, 1/2/3 Cap, shouldAdvance)"]
        R_COACH{"routeAfterCoach"}
        LOG_MEM["logMemoryNode (Fail-Soft Upsert Weak Topic)"]
        R_MEM{"routeAfterMemory"}
        ADV["advanceQuestionNode (Reset followUpCount=0, Load Next Q)"]
        LG_END(("END"))
        SSE_OUT["SSE Emitter (status / final / error + req.close cleanup)"]
    end

    subgraph S4["Stage 4: Agent 4 (LLM-as-a-Judge Evaluator)"]
        CACHE{"Cached finalReport?"}
        TG2["estimateTokens + applyTranscriptGuardrail (Preserve Latest Turns)"]
        A4["evaluatorAgent (temp=0.2, Anti Big-Brand Bias, Zod, 1 Retry)"]
        A4_OUT["Scores + Difficulty Breakdown + 7-Day Plan + memoryUpdates"]
    end

    subgraph DB["Persistence Layer (MongoDB Atlas + Mongoose)"]
        C_USERS[("Users")]
        C_SESS[("InterviewSessions (questions, questionIndex transcript, finalReport)")]
        C_MEM[("UserMemories (unique userId + topic: weak / improving / strong)")]
        C_TKT[("SupportTickets")]
    end

    %% Stage 1 Flow
    UI_SETUP -->|"POST /api/sessions/upload"| RL_UP --> USER --> PDF --> TG1 --> A1
    A1 -.-> RES
    A1 --> A1_OUT --> C_SESS

    %% Stage 2 Flow
    UI_SETUP -->|"POST /api/sessions/:id/generate-questions"| RL_AI --> A2_REACT
    A2_REACT -->|"Parallel tool_calls (Promise.all)"| T_WEB
    A2_REACT -->|"Parallel tool_calls (Promise.all)"| T_MEM
    T_MEM -.->|"Read weak topics"| C_MEM
    T_WEB -->|"ToolMessage"| A2_REACT
    T_MEM -->|"ToolMessage"| A2_REACT
    A2_REACT -->|"Draft plan / step cap"| A2_FMT --> A2_OUT --> C_SESS
    A2_REACT -.-> RES
    A2_FMT -.-> RES

    %% Stage 3 Flow (LangGraph + SSE)
    UI_CHAT -->|"POST /api/sessions/:id/chat-stream"| RL_AI --> SCOPED --> LG_START
    LG_START --> COACH
    COACH -.-> RES
    COACH --> R_COACH
    R_COACH -->|"stuck or detectedWeakTopic"| LOG_MEM
    R_COACH -->|"shouldAdvance = true"| ADV
    R_COACH -->|"follow_up (within 1/2/3 cap)"| LG_END
    LOG_MEM --> C_MEM
    LOG_MEM --> R_MEM
    R_MEM -->|"shouldAdvance = true"| ADV
    R_MEM -->|"follow_up (within 1/2/3 cap)"| LG_END
    ADV --> LG_END
    COACH -.->|"streamMode: updates"| SSE_OUT
    LOG_MEM -.->|"streamMode: updates"| SSE_OUT
    ADV -.->|"streamMode: updates"| SSE_OUT
    SSE_OUT -->|"status / final / error"| SSE_CLIENT --> UI_CHAT
    LG_END -->|"Save transcript & progress"| C_SESS

    %% Stage 4 Flow (Feedback Loop -> Memory)
    UI_CHAT -->|"POST /api/sessions/:id/end"| RL_AI --> CACHE
    CACHE -->|"Yes (Idempotent 200)"| UI_REPORT
    CACHE -->|"No"| TG2 --> A4
    A4 -.-> RES
    A4 --> A4_OUT
    A4_OUT -->|"Save finalReport, completed"| C_SESS
    A4_OUT -->|"Upsert weak / improving / strong"| C_MEM
    C_SESS --> UI_REPORT

    %% Closed-Loop Read Flows
    C_SESS -->|"GET /api/sessions & /:id"| UI_DASH
    C_MEM -->|"GET /api/memory"| UI_DASH
    USER -.-> C_USERS
    UI_DASH -.->|"POST /api/support"| C_TKT
```

### Agent Summary Matrix

| Agent / Node | Pattern | Temp | Key Guardrails | Primary Output |
|---|---|---|---|---|
| **Gap Analyst** (`gapAnalysisAgent.js`) | Single-shot structured extractor | `0.0` | `%PDF-` + 15-page cap, 60/40 token budget, Zod, 1 retry, untrusted-data rule | `roleTrack`, `experienceLevel`, `corePillars`, `skillGap` |
| **Question Strategist** (`questionGeneratorAgent.js`) | 2-phase ReAct (`bindTools` → `withStructuredOutput`) | `0.5` / `0.3` | `MAX_REACT_STEPS = 4`, parallel `Promise.all`, Tavily 10s timeout + mock fallback, IDOR-safe memory tool, `.superRefine()` | 10 calibrated questions (`Q1–Q3` Easy, `Q4–Q7` Med, `Q8–Q10` Hard) + rubrics |
| **Socratic Coach** (`interviewGraph.js`) | LangGraph `StateGraph` (`coach` → `log_memory` → `advance_question`) | `0.4` | Active `questionIndex` history scoping, `1/2/3` follow-up caps, `shouldAdvance`, `recursionLimit: 10`, empty-answer skip | Live `reply`, `agentDecision`, `detectedWeakTopic`, SSE `traceSteps` |
| **Evaluator** (`evaluatorAgent.js`) | LLM-as-a-Judge + idempotent report cache | `0.2` | Dynamic `estimateTokens` + `applyTranscriptGuardrail`, zero-answer skip, Anti Big-Brand Bias, Zod, 1 retry | Scores, Easy/Med/Hard breakdown, 7-day study plan, `memoryUpdates` |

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
