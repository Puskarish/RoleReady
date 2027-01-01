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

### High-Level Overview

> Click any stage below to expand its internal architecture diagram and guardrails.

```mermaid
flowchart LR
    UI["1. Client Layer (React + SSE)"]
    GW["2. API Gateway & Guardrails (Express 5)"]
    S1["3. Stage 1: Gap Analyst Agent"]
    S2["4. Stage 2: Question Strategist (ReAct)"]
    S3["5. Stage 3: Socratic Coach (LangGraph)"]
    S4["6. Stage 4: Evaluator (LLM-as-a-Judge)"]
    DB[("7. MongoDB Atlas")]

    UI --> GW
    GW --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S1 --> DB
    S2 --> DB
    S3 --> DB
    S4 --> DB
    DB -.->|"Weak-Topic Memory Feedback"| S2
```

<details>
<summary><strong>1. Client Layer — React 19, Router, SSE Reader &amp; Print UI</strong></summary>

```mermaid
flowchart TD
    ROUTER["BrowserRouter + ScrollToTop"]
    LAND["Landing (/) + About / Contact / Privacy / Terms"]
    DASH["Dashboard (/dashboard)"]
    SETUP["New Interview Setup (/interview/new)"]
    LIVE["Live Interview Room (/interview/:id)"]
    MEM["Memory Bank (/memory)"]
    REP["Scorecard (/interview/:id/report)"]
    SUP["Help & Support (/support)"]
    API_JS["lib/api.js (VITE_API_URL + fetch)"]
    SSE_R["streamInterviewChat (POST ReadableStream + TextDecoder)"]
    PRINT["@media print PDF Export"]

    ROUTER --> LAND
    ROUTER --> DASH
    ROUTER --> SETUP
    ROUTER --> LIVE
    ROUTER --> MEM
    ROUTER --> REP
    ROUTER --> SUP
    SETUP --> API_JS
    DASH --> API_JS
    MEM --> API_JS
    SUP --> API_JS
    LIVE --> SSE_R
    REP --> PRINT
```

- Theme system: `light`, `dark`, and `system` default with pre-paint anti-flash script.
- Collapsible `Coach Steps` panel keeps the chat room distraction-free by default while letting live SSE updates be inspected on demand.
- `frontend/vercel.json` handles SPA rewrites so refreshing nested routes never returns 404.

</details>

<details>
<summary><strong>2. API Gateway &amp; Cross-Cutting Guardrails — Express 5</strong></summary>

```mermaid
flowchart TD
    REQ["Incoming HTTP Request"]
    CORS["CORS Allow-List (CORS_ORIGIN)"]
    JSON["JSON Body Parser (2MB Limit)"]
    RL_UP["uploadRateLimiter (20 / 15m)"]
    RL_AI["aiActionRateLimiter (30 / 15m)"]
    RL_SUP["supportRateLimiter (10 / 15m)"]
    DB_CHK["DB Fail-Fast Check (readyState === 1)"]
    USER["Workspace User Resolver (defaultUser.js)"]
    RES["llmResilience (Timeout + 503/429 Backoff + Safe Errors)"]
    ERR["Global Error Handler (Stack Logs >= 500 Only)"]

    REQ --> CORS --> JSON
    JSON --> RL_UP --> DB_CHK
    JSON --> RL_AI --> DB_CHK
    JSON --> RL_SUP --> DB_CHK
    DB_CHK --> USER
    USER -.-> RES
    DB_CHK -.-> ERR
```

- Raw Gemini URLs, model names, and stack traces stay strictly in server logs; clients receive clean user-friendly error messages.
- `defaultUser.js` auto-attaches a single workspace user so `UserMemory` works cleanly today and swaps to `req.user.id` once JWT auth is added.

</details>

<details>
<summary><strong>3. Stage 1: Ingestion &amp; Agent 1 — Gap Analyst (temp=0, Zod)</strong></summary>

```mermaid
flowchart LR
    PDF["Resume PDF Upload"]
    MUL["Multer memoryStorage (Max 5 MB, PDF MIME)"]
    SIG["%PDF- Magic-Byte Signature Check"]
    PAGES["pdf-parse v2 getInfo() (Max 15 Pages)"]
    NORM["Whitespace Normalization + parser.destroy()"]
    TG["tokenGuard (estimateTokens + 60/40 + Slack Recycling)"]
    LLM["ChatGoogleGenerativeAI (temp=0, maxRetries=0)"]
    ZOD["Zod Schema Validation (+1 Corrective Retry)"]
    OUT["roleTrack, experienceLevel, corePillars, skillGap"]

    PDF --> MUL --> SIG --> PAGES --> NORM --> TG --> LLM --> ZOD --> OUT
```

- Treats Resume &amp; JD strictly as untrusted data with delimiter markers (`=== START/END ===`) and explicit anti-hallucination rules.
- Automatically infers `Fresher / Intern`, `0–2 yrs`, or `2+ yrs` and picks 3–4 domain-authentic pillars (DSA only for coding-heavy roles).

</details>

<details>
<summary><strong>4. Stage 2: Agent 2 — Question Strategist (2-Phase ReAct Loop)</strong></summary>

```mermaid
flowchart TD
    IN["skillGap + jdText + roleTrack + experienceLevel + corePillars"]
    REACT["Phase 1: ReAct Loop (bindTools, temp=0.5, Max 4 Steps)"]
    WEB["webSearchTool (Tavily API, 10s Timeout + Mock Fallback)"]
    MEM["createUserMemoryTool(userId) (IDOR-Safe Weak Topics)"]
    TM["ToolMessage Observations (Non-Crashing JSON)"]
    FMT["Phase 2: withStructuredOutput (temp=0.3, +1 Retry)"]
    REFINE["Zod .superRefine() (Strict 10 Questions & Order)"]
    OUT["Q1-Q3 Easy, Q4-Q7 Medium, Q8-Q10 Hard + expectedRubric"]

    IN --> REACT
    REACT -->|"Parallel Promise.all"| WEB
    REACT -->|"Parallel Promise.all"| MEM
    WEB --> TM --> REACT
    MEM --> TM --> REACT
    REACT -->|"Draft plan or step cap"| FMT --> REFINE --> OUT
```

- `userId` is bound server-side inside `createUserMemoryTool(userId)` — never exposed in the LLM's Zod tool schema (0% IDOR risk via prompt injection).
- Anti Big-Brand Bias keeps difficulty calibrated to the candidate's experience tier rather than inflating standards for big company names.

</details>

<details>
<summary><strong>5. Stage 3: Agent 3 — Socratic Coach (LangGraph StateGraph + SSE)</strong></summary>

```mermaid
flowchart TD
    IN["POST /api/sessions/:id/chat-stream"]
    PRE["Pre-Header Validations (400 / 404 / 503)"]
    SCOPE["Filter transcript by active questionIndex (No Q1->Q2 Leak)"]
    START(("START"))
    COACH["coachNode (temp=0.4, Mandatory Turn-1 Follow-Up, 1/2/3 Cap)"]
    RC{"routeAfterCoach"}
    LM["logMemoryNode (Fail-Soft Upsert Weak Topic)"]
    RM{"routeAfterMemory"}
    ADV["advanceQuestionNode (Reset followUpCount=0, Load Next Q)"]
    STOP(("END"))
    SSE["SSE Stream (status / final / error + req.close cleanup)"]

    IN --> PRE --> SCOPE --> START --> COACH --> RC
    RC -->|"stuck or detectedWeakTopic"| LM
    RC -->|"shouldAdvance = true"| ADV
    RC -->|"follow_up (within 1/2/3 cap)"| STOP
    LM --> RM
    RM -->|"shouldAdvance = true"| ADV
    RM -->|"follow_up (within 1/2/3 cap)"| STOP
    ADV --> STOP
    COACH -.->|"streamMode: updates"| SSE
    LM -.->|"streamMode: updates"| SSE
    ADV -.->|"streamMode: updates"| SSE
```

- Difficulty follow-up caps: **Easy = `1`**, **Medium = `2`**, **Hard = `3`**, plus LangGraph `recursionLimit: 10` as an infra circuit breaker.
- Explicit `shouldAdvance` boolean eliminates off-by-one premature advancing so every asked follow-up waits for the candidate's reply.

</details>

<details>
<summary><strong>6. Stage 4: Agent 4 — Evaluator (LLM-as-a-Judge &amp; Scorecard)</strong></summary>

```mermaid
flowchart TD
    IN["POST /api/sessions/:id/end"]
    CACHE{"finalReport already cached?"}
    FAST{"0 user answers?"}
    STARTER["Starter 7-Day Plan (Zero LLM Cost)"]
    TG["estimateTokens + applyTranscriptGuardrail (Keep Latest Turns)"]
    EVAL["evaluatorAgent (temp=0.2, Anti Big-Brand Bias, Zod, +1 Retry)"]
    SAVE["Save finalReport & Mark Session Completed"]
    MEM["Upsert UserMemory (weak / improving / strong)"]
    RESP["Return Cached / Fresh Scorecard JSON"]

    IN --> CACHE
    CACHE -->|"Yes"| RESP
    CACHE -->|"No"| FAST
    FAST -->|"Yes"| STARTER --> SAVE
    FAST -->|"No"| TG --> EVAL --> SAVE
    SAVE --> MEM
    SAVE --> RESP
```

- Dynamic transcript budgeting reserves space for the 10-question rubric digest and system prompt before trimming earlier turns.
- Untouched difficulty tiers return `score: null` (`Not Attempted`) when an interview ends early.

</details>

<details>
<summary><strong>7. Persistence Layer — MongoDB Atlas Collections</strong></summary>

```mermaid
flowchart LR
    U[("Users (Workspace / Auth-Ready)")]
    S[("InterviewSessions (skillGap, questions, questionIndex transcript, finalReport)")]
    M[("UserMemories (unique index: userId + topic)")]
    T[("SupportTickets (unique ticketId: RR-YYYY-XXXXXX)")]

    U -->|"1 : N"| S
    U -->|"1 : N"| M
    S -.->|"Weak & mastery updates"| M
```

- Dashboard queries use MongoDB `$project` aggregation so bulky `resumeText`, `jdText`, and `transcript` arrays are excluded from list payloads.
- `UserMemories` compound unique index `{ userId: 1, topic: 1 }` keeps one living mastery record per topic instead of duplicates.

</details>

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
